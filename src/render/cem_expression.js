/** Safe evaluator for the arithmetic/conditional subset used by OptiFine CEM.
 * It never evaluates source with eval/Function. Unsupported identifiers/functions
 * resolve to zero (or can be made strict with strict:true).
 */
const FUNCTIONS = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos,
  abs: Math.abs, sqrt: Math.sqrt, floor: Math.floor, ceil: Math.ceil, round: Math.round,
  min: Math.min, max: Math.max, pow: Math.pow,
  clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
  torad: v => v * Math.PI / 180, todeg: v => v * 180 / Math.PI,
  between: (v, lo, hi) => v >= lo && v <= hi ? 1 : 0,
  equals: (a, b, e = 0.00001) => Math.abs(a - b) <= e ? 1 : 0,
  if: (condition, yes, no) => condition ? yes : no,
  random: seed => { const x = Math.sin(Number(seed) * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); },
};
const PRECEDENCE = {'||':1,'&&':2,'==':3,'!=':3,'<':4,'<=':4,'>':4,'>=':4,'+':5,'-':5,'*':6,'/':6,'%':6,'^':7};
function tokenize(source) {
  const out=[]; let i=0;
  while(i<source.length){
    const rest=source.slice(i); const ws=rest.match(/^\s+/); if(ws){i+=ws[0].length;continue;}
    const num=rest.match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/); if(num){out.push({t:'number',v:Number(num[0])});i+=num[0].length;continue;}
    const id=rest.match(/^[A-Za-z_][A-Za-z0-9_.]*/); if(id){out.push({t:'id',v:id[0]});i+=id[0].length;continue;}
    const op=rest.match(/^(?:<=|>=|==|!=|&&|\|\||[()+\-*/%^!,<>])/); if(op){out.push({t:op[0],v:op[0]});i+=op[0].length;continue;}
    throw new SyntaxError(`Unsupported CEM token near: ${rest.slice(0,16)}`);
  }
  out.push({t:'eof'}); return out;
}
export function compileCemExpression(source, {strict=false}={}) {
  if(typeof source==='number') return () => source;
  const tokens=tokenize(String(source)); let p=0;
  const peek=()=>tokens[p], take=()=>tokens[p++];
  function primary(){
    const token=take();
    if(token.t==='number') return ()=>token.v;
    if(token.t==='('){const e=expression(0);if(take().t!==')')throw new SyntaxError('Expected )');return e;}
    if(token.t==='-'||token.t==='+'||token.t==='!'){const e=primary();return c=>{const v=e(c);return token.t==='-'?-v:token.t==='!'?(v?0:1):v;};}
    if(token.t!=='id') throw new SyntaxError('Expected value');
    const name=token.v;
    if(peek().t==='('){take();const args=[];if(peek().t!==')'){do{args.push(expression(0));if(peek().t!==',')break;take();}while(true);}if(take().t!==')')throw new SyntaxError('Expected function )');
      return c=>{const fn=FUNCTIONS[name];if(!fn){if(strict)throw new Error(`Unsupported CEM function: ${name}`);return 0;}return Number(fn(...args.map(a=>a(c))))||0;};}
    if(name==='true')return ()=>1;if(name==='false')return ()=>0;if(name==='pi')return ()=>Math.PI;
    return c=>{if(Object.hasOwn(c,name))return Number(c[name])||0;if(strict)throw new Error(`Unknown CEM variable: ${name}`);return 0;};
  }
  function expression(min){let left=primary();while(PRECEDENCE[peek().t]>=min){const op=take().t,prec=PRECEDENCE[op],right=expression(prec+(op==='^'?0:1)),old=left;left=c=>{const a=old(c);if(op==='&&'&&!a)return 0;if(op==='||'&&a)return 1;const b=right(c);switch(op){case '+':return a+b;case '-':return a-b;case '*':return a*b;case '/':return b===0?0:a/b;case '%':return b===0?0:a%b;case '^':return a**b;case '<':return +(a<b);case '<=':return +(a<=b);case '>':return +(a>b);case '>=':return +(a>=b);case '==':return +(a===b);case '!=':return +(a!==b);case '&&':return +(!!b);case '||':return +(!!b);}};}return left;}
  const result=expression(1);if(peek().t!=='eof')throw new SyntaxError(`Unexpected token ${peek().t}`);return context=>{const v=result(context??{});return Number.isFinite(v)?v:0;};
}
export function evaluateCemExpression(source, context, options) { return compileCemExpression(source, options)(context); }
