## Project Overview

- **App name:** ISKOLETA+ mobile client for the ISKOLETA fitness program.
- **Stack:** Expo React Native app written in TypeScript; communicates with an ASP.NET Core backend hosted on Railway.
- **Primary goal:** Integrate Samsung Health (via Android Health Connect) to display and sync user health metrics.

## Environment & Tooling

- Install Node.js ≥ 18 and npm ≥ 9.
- This project uses Expo SDK 54 (`expo` package) and React Native 0.81.
- TypeScript is required; follow `tsconfig.json`.
- Android-only health features rely on Samsung Health + Health Connect:
  - Android 10 (API 29) or newer.
  - Install the Health Connect and Samsung Health apps.
- `.env` must define `API_BASE_URL`; do **not** commit secrets.

## Repository Layout (partial)

```
src/
  api/               # Backend HTTP clients
  services/          # Auth, storage, health, syncing helpers
  screens/           # UI screens (Login, Home, etc.)
  background/        # Background sync tasks
  features/health/   # Health Connect integrations
```

Refer to `IMPLEMENTATION_SUMMARY.md` for detailed implementation notes (read-only).

## Setup

```bash
npm install
npm start            # Launch Expo (press a/ios/web as needed)
```

Optional: backend can run locally from `/home/miguel/Documents/GitHub/iskoletaplus` using `dotnet run`, otherwise default to Railway deployment (see `.env`).

## Common Commands

```bash
npm start            # Expo Metro bundler
npm run android      # Build/run native Android app
npm run ios          # Build/run native iOS app (experimental; health features not supported)
npm run lint         # ESLint project-wide
npm test             # Jest unit tests
```

Clear caches if Metro misbehaves: `npx expo start -c`.

## Coding Conventions

- Use TypeScript throughout; match existing type definitions in `src/types`.
- Follow established component/service patterns; keep React hooks idiomatic.
- Keep comments minimal and only for non-obvious logic.
- Use AsyncStorage wrappers in `storageService.ts` for persistent session state.
- Health data sync flows live in `services/healthService.ts`, `features/sync`, and related background tasks—keep userId handling consistent.

## Testing & QA

- Automated: `npm run lint`, `npm test`.
- Manual mobile tests (Android):
  1. Log in using seeded credentials (see summary doc).
  2. Grant Health Connect permissions.
  3. Verify Home dashboard shows live health metrics.
  4. Trigger manual sync from Home header; confirm success message and timestamp.
  5. Validate data reaches backend (use backend tools if available).
- Background sync and session persistence require device/emulator testing with Health Connect data.

## Security & Privacy

- Never log or commit sensitive health data or credentials.
- Environment secrets belong in `.env` only; do not expose tokens in code or commits.
- Verify diffs for secrets before committing.

## Git Workflow Expectations

- Branch from `main`; keep commits small with imperative messages similar to existing history (`feat:`, `fix:` etc.).
- Run lint + tests before committing; address failures.
- Inspect `git diff` for accidental secret leakage or large data files.

## Troubleshooting

- Health permissions issues: clear app data or re-request permissions via `services/healthService` flows.
- If sessions behave unexpectedly, inspect AsyncStorage keys via `storageService.ts` helpers.
- For Expo bundler problems, restart Metro with cache clear (`npx expo start -c`).
- Backend errors: ensure `API_BASE_URL` points to a reachable endpoint (production Railway by default).
