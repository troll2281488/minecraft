import { describe, it, assertEqual } from './framework.js';
import { evaluateCemExpression, compileCemExpression } from '../src/render/cem_expression.js';

describe('safe CEM expression subset', () => {
  it('evaluates arithmetic, precedence and variables', () => {
    assertEqual(evaluateCemExpression('limb_swing*1.3 + 2', {limb_swing: 2}), 4.6);
    assertEqual(evaluateCemExpression('2+3*4', {}), 14);
  });
  it('evaluates common math functions and angle conversion', () => {
    assertEqual(evaluateCemExpression('clamp(torad(180),0,pi)', {}), Math.PI);
    assertEqual(evaluateCemExpression('between(3,2,4)', {}), 1);
  });
  it('supports short-circuit boolean expressions and conditionals', () => {
    assertEqual(evaluateCemExpression('is_hurt && limb_speed>0.5', {is_hurt:1,limb_speed:0.8}), 1);
    assertEqual(evaluateCemExpression('if(is_hurt, 2, 5)', {is_hurt:1}), 2);
  });
  it('does not execute unknown functions or source code', () => {
    assertEqual(evaluateCemExpression('dangerous(1)', {}), 0);
    let rejected=false;try{compileCemExpression('dangerous(1)',{strict:true})({});}catch{rejected=true;}assertEqual(rejected,true);
    rejected=false;try{evaluateCemExpression('x;alert(1)',{});}catch{rejected=true;}assertEqual(rejected,true);
  });
});
