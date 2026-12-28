# TOONIVERSE 🎮

**Your Childhood. Your Games. Your Universe.**

Version 1.1 is an original, full-stack browser gaming platform built with React, Tailwind CSS, React Router, Phaser 3, Canvas, FastAPI and PostgreSQL. All six games in the catalogue are playable, with three stages each (18 stages total). The graphics are original code-native illustrations; no third-party game downloads or paid services are required.

## Game catalogue

| Game             | Genre       | Gameplay                                                                                             |
| ---------------- | ----------- | ---------------------------------------------------------------------------------------------------- |
| Skybound Islands | Adventure   | Jump across floating islands, collect 21 shards and unlock three sky gates.                          |
| Knightfall       | Fighting    | Defeat fantasy guardians with timed slashes, movement and dodges across three arenas.                |
| Abyss Quest      | Exploration | Guide a submarine through three underwater mazes, find pearls, replenish oxygen and reach the exits. |
| Starforge Racer  | Racing      | Race three orbital courses, steer past debris and drones, manage shields and boost.                  |
| Shadow Logic     | Puzzle      | Rotate mirrors, illuminate crystals and complete three light-reflection puzzles.                     |
| Tide Town        | Simulation  | Harvest resources, build and upgrade a peaceful island village across three management scenarios.    |

All games support desktop keyboards and mobile on-screen or touch controls. Each game saves personal level completion and high score, with retry, progression and a clear objective. The platform loads each game independently.

## What works

- Responsive dark-purple homepage, searchable catalogue, platform and genre filters, availability, sorting and game details.
- Guest library and personal progress in browser storage; player accounts with server database saves.
- Secure password hashing, session cookies, user-isolated library and independent game progress with bounded score validation.
- News, FAQ, profile and library pages, route fallback, and original SVG game cover artwork.
- Dedicated local PostgreSQL integration, with SQLite fallback for development.

## Run locally (Windows PowerShell)

From the project root:

```powershell
npm.cmd ci
py -3.11 -m venv backend\.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
npm.cmd run build
.\backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

Open **http://127.0.0.1:8000**. If dependencies are installed, run `start-tooniverse.ps1` (or the build and uvicorn commands above).

For frontend development, run the backend on port 8000 and `npm.cmd run dev` in another terminal. Vite proxies `/api` on port 5173. The production frontend is served by FastAPI at the same origin.

## Database

SQLite is the no-configuration local fallback, stored in ignored backend/data. To configure PostgreSQL on a new local installation, run:

```powershell
.\backend\.venv\Scripts\python.exe backend\scripts\setup_postgres.py
```

Enter your local PostgreSQL administrator password privately. The script creates a dedicated `tooniverse` database and restricted `tooniverse_app` role with a random password stored in ignored `backend/.env`. It never touches unrelated databases. Restart the backend after setup. Do not run setup again if already configured. Alternatively, set `DATABASE_URL` to a trusted PostgreSQL DSN in your deployment environment. SQLite and PostgreSQL data are separate.

## Testing

```powershell
npm.cmd run lint
npm.cmd run format:check
npm.cmd run test
npm.cmd run build
npm.cmd run build:pages
cd backend
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

The 30 deterministic JavaScript tests cover all game rules, solvability, progression and catalogue consistency. Eight API tests run on isolated temporary databases and verify account isolation, game-specific score bounds, authentication and validation. See [verification notes](docs/verification.md) for live browser and database results.

## GitHub and deployment

Use the latest clean source archive, `release/TOONIVERSE-v1.1-source.zip`, for a public GitHub repository. The original coursework frontend and earlier sample artwork remain in local Git history but are absent from the clean release archive. Never upload backend/.env, backend/data, .venv, node_modules, or player data. These are ignored. A private repository can also retain the local Git history.

### GitHub Pages (free static game site)

Run `npm run build:pages` to produce `dist-pages/`. Relative asset paths and hash navigation support a repository subpath. All six games are playable and guest collections and personal progress save in the browser. Server-based player accounts and PostgreSQL are unavailable on GitHub Pages.

A manual workflow is included in `.github/workflows/pages.yml`. Upload the clean source release to your GitHub repository, open Settings > Pages and select GitHub Actions as the source. Then go to Actions, choose **Publish TOONIVERSE guest edition**, and run it manually. Nothing is published automatically on push. See the [official guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

### Full-stack deployment

GitHub Pages is static only. For the full account system, use a Python-capable host with PostgreSQL and HTTPS. Build the frontend with `npm ci && npm run build`, install the backend packages with `pip install -r backend/requirements.txt`, and run `uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port $PORT` (use the host's documented port variable). Configure `DATABASE_URL`, `TOONIVERSE_COOKIE_SECURE=true`, and `TOONIVERSE_ORIGIN=https://your-domain` in the host's secret/environment manager. Keep the UI and API on the same origin. Verify database persistence, HTTPS cookies, rate limits, backups and operational readiness before opening public sign-ups.

## Adding another original game

1. Create a scoped module in `src/games/<game-id>/`. Add its own artwork, rules, levels and deterministic tests. A React game component receives `startLevel`, `onProgress` and `onRestart`.
2. On a successful level, call `onProgress({ highest_level, best_score, completed })` using the cumulative score and true completion only after the final level.
3. Add metadata to `shared/catalog.json` with original art, controls, objective, level count and max score.
4. Register a lazy-loaded component and level names in `src/games/registry.js`. Keep unreleased titles marked coming soon until verified.
5. Update catalogue tests, verify both production and Pages builds, and play-test the game on desktop and mobile.

Competitive leaderboards, multiplayer, moderation, paid purchases, email recovery and 3D games are future work, not part of this release. Client-submitted scores are personal progression only, not competitive achievements. Game audio is intentionally silent; add original or appropriately licensed effects or music only after review. No public hosting or GitHub upload has been performed.
