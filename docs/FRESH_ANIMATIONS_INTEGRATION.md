# Fresh Animations integration status

## Safe expression parser

This stage adds `src/render/cem_expression.js`, a small parser/evaluator for a
limited arithmetic and conditional subset used by OptiFine Custom Entity Models
(CEM) animation expressions. It does not use `eval` or `Function`. Unknown
identifiers and functions resolve to zero by default; strict mode throws when
an unsupported identifier or function is evaluated.

## Important compatibility boundary

The parser is a standalone foundation only. It is **not wired into the mob
renderer**, does not execute the supplied `.jem`/`.jpm` animation programs,
and does not by itself enable Fresh Animations in-game. Full CEM support still
requires a per-entity animation runtime, persistent expression variables,
entity-state predicates, bone transform mapping, and renderer integration.

The converted Fresh Animations geometry and animation files from the staging
archive are not included in this repository update. Existing mob rendering
therefore remains unchanged by this commit.
