# HW-038 · Merge Run educational game experiment

- Scope: locally playable Korean branch and merge tutorial, followed by a lane and braking time trial. TRK-062 remains active.
- Entry: games/race/game/index.html. The game uses its own in-memory graph. No CLI, MCP, .track state, repository mutations or npm dependencies.
- Acceptance: after branching both refs point to A. After parallel commits they point to B and C. Switching changes HEAD. M has parents B and C, and feature remains at C.
- Verification: node --test games/merge-run.test.mjs, npm test, Game-Anything 0.1.4 player and assets, desktop and emulated phone browser trials. Portfolio licensing is unresolved. No distribution authorization.
- Recovery: remove the optional games experiment and its documentation links. No migration required.

## Git history course

- Use games/course.mjs to export the selected local Git ref. Keep snapshot play separate from simulated tutorial state.
- Verify each edge against commit parents, both paths through a temporary merge repository, pause/resume, tutorial switching and the 40-gate Track snapshot. Run node --test games/*.test.mjs.
- The initial main snapshot has no merge commits. Never introduce fictional branches into repository mode.

## Personal routes

- A branch selects the first-parent through road. Keep exits available, distinguish unmerged endpoints, and count records only for full through runs.
- Check offline generation, tag and commit signs, branch comparisons, whole-graph position, reconvergence, and return from an unfinished exit. Do not publish generated personal courses.

## Public GitHub URL import

- Load public metadata only on submission. Keep cancellation, failed imports, partial history and offline recovery testable.
- Verify default branch detection, pinned pagination, tag and branch linking, countdown, lane controls and return to the bundled course. No changes to Track CLI or release state.

## Retro sound effects

- Verify that user input unlocks the audio context, that unsupported browsers can still play, and that mute and volume survive a reload.
- Measure browser output during driving, braking, pause and mute. Check countdown, lane, gate, fork, merge and finish cues in the two game modes.
