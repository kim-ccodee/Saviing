# Repository Guidelines

## Project Structure & Module Organization
The React + Vite front-end lives under `src/`. Use `app/` for bootstrap code (entry `main.tsx`, global providers, router in `app/router/routes.tsx`) and layout scaffolding. Domain logic belongs in `features/` (co-locate state, API, and UI per feature) while route-level shells reside in `pages/` with PascalCase filenames (e.g., `SavingsPage.tsx`). Share cross-cutting utilities through `shared/` (`components/ui` for design system widgets, `services/api` for clients, `constants/path` for routing). Static assets managed by Vite stay in `src/assets/`; long-lived public files go in `public/`. Architecture notes or UX specs belong in `docs/`.

## Build, Test, and Development Commands
Install dependencies with `bun install` (or `npm install` when Bun is unavailable). Use `bun run dev` for the local dev server, `bun run build` for the type-checked production bundle, and `bun run preview` to smoke-test the built output. Keep lint/format clean with `bun run lint`, `bun run format`, and `bun run format:check`.

## Coding Style & Naming Conventions
TypeScript is the default—use `.tsx` for components and `.ts` otherwise, keeping files PascalCase for components and camelCase for helpers. Follow the ESLint ruleset (`eslint.config.js`) that enforces arrow-function components, absolute imports via the `@/` alias, `interface` over `type` for objects, and `as const` instead of enums. Prefer `string[]` array syntax, avoid `any`, and drop unused variables by prefixing throwaways with `_`. Prettier with the Tailwind plugin governs formatting; run `bun run format` before commits.

## Testing Guidelines
A formal test runner is not yet configured. For now, exercise new features through `bun run dev` and document manual steps in the PR. When adding automated coverage, favor `vitest` with colocated `*.test.ts(x)` files beside the code under test, and mock API clients via `shared/services/api`. Keep fixtures lightweight and prefer React Testing Library for UI validation.

## Commit & Pull Request Guidelines
Mirror the existing Conventional Commit style: `feat(scope): summary` plus an optional ticket tag in parentheses (`feat(fe): adjust layout (S13P21A309-74)`). Write imperative summaries under 60 characters. PRs should link to the related issue, describe the change, list validation steps (`bun run lint`, `bun run build`), and attach before/after screenshots for UI touches. Request review once checks pass and note any follow-up TODOs explicitly.
