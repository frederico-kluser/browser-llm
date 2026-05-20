# Contributing

Thanks for your interest! Browser LLM is built in the open.

## Ground rules

- **No telemetry.** Any PR that adds analytics, crash reporting, or remote
  config will be rejected. On-device privacy is the entire point of the project.
- **No cloud calls.** The assistant must run 100% on the device. PRs adding
  optional cloud fallbacks will be discussed but are not currently on the
  roadmap.
- **Permissive models only.** Only Apache 2.0, MIT, or comparably permissive
  licenses can be added to the default model picker. Llama / Gemma models are
  acceptable but must be clearly attributed.

## Dev setup

```bash
git clone https://github.com/frederico-kluser/browser-llm.git
cd browser-llm
npm install
npx expo prebuild
npm run android         # or: npm run ios
```

Requirements:
- Node 20+
- JDK 17
- Android Studio SDK (API 34+)
- macOS + Xcode 15+ for iOS

## Project layout

```
src/
  app/              entry + navigation
  ui/               screens & components
  browser/          WebView pool + page text extraction
  state/            React Context + useReducer stores
  llm/              llama.rn wrapper, model catalog, downloader
  device/           capability detection
  utils/            memory guard, helpers
```

## Style

- TypeScript strict mode. No `any` unless commented.
- Functional components only.
- Run `npm run lint` and `npm run typecheck` before opening a PR.

## Commit messages

Conventional Commits style: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`.

## License of contributions

By contributing you agree your work is licensed under the Apache License 2.0,
same as the rest of the project.
