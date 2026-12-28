# TOONIVERSE v1.1 verification

## Automated and integration checks

- React full-stack production build and GitHub Pages static build passed.
- ESLint, Prettier, **30 deterministic JavaScript tests** and **8 FastAPI tests** passed.
- The catalogue test verifies all six game IDs, three levels per title, control descriptions and the score limits exported by each game.
- Live PostgreSQL test: created one synthetic player, bookmarked every title, saved each game's completed record, verified out-of-range scores are rejected, logged out and in, and confirmed all six independent saves. Removed only the synthetic account.
- All six mobile layouts checked at 390px with no horizontal overflow, and each game received actual touch input in an isolated browser.
- GitHub Pages build checked at a repository-style subpath: all six original cover images loaded, all six hash play routes initialized, and guest account limitations were accurately disclosed.

## Full gameplay verification

| Game | Result |
| --- | --- |
| Skybound Islands | All 3 islands completed via its actual Phaser movement inputs in v1.0, 21/21 shards, 2,100 points; v1.1 browser regression verified movement, jump and shard collection. |
| Knightfall | All 3 arenas completed through browser keyboard slash and dodge, 1,800 points; all defeated enemies counted and guest completion saved. |
| Abyss Quest | All 3 underwater maps completed via real arrow-key inputs with oxygen budgets, 1,447 points; guest completion saved. |
| Starforge Racer | All 3 tracks completed via keyboard throttle and steering; 4,207 points; guest completion saved. |
| Shadow Logic | All 3 puzzles solved by clicking mirrors in the browser, 3,000 points; guest completion saved. |
| Tide Town | All 3 village scenarios completed through real tile, build, harvest, upgrade and end-day controls, 2,491 points; guest completion saved. |

No uncaught browser exceptions in the final playthroughs and touch/static verification. Original game art is drawn from code and included in the release. No public hosting or GitHub operation was performed; the included workflow is manual. Production load testing, multiplayer, anti-cheat, payments, and 3D games are not part of this version.
