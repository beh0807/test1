# Working Agreement (Token & Maintainability First)

## Core priorities (in order)
1) Minimize tokens and context.
2) Keep changes minimal and localized.
3) Improve maintainability/extendability without new dependencies.

## Hard rules
- NEVER read entire files by default. Use targeted reads (offset/limit) to fetch only relevant functions/sections.
- NEVER rewrite whole files. Edit only the smallest required region with unique anchors.
- Do not duplicate logic across entry scripts. If the same change would be repeated in 2+ places, extract shared code (but avoid over-abstraction).
- Do not add new dependencies unless explicitly requested. Prefer standard library / existing utilities.
- Any behavior change must include minimal tests (1–3 focused cases).

## Output discipline
- Avoid pasting large diffs/logs.
- Final report must be:
  - changed files list
  - 1-line test command
  - <= 5 bullet summary