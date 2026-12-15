## Agent skills

### Formatting

Before staging or committing code changes, run `pnpm format` from the repo root (`prettier --write .`). Include any files Prettier modifies in the same commit as the related work. Do not skip formatting because a diff looks small or formatting-only.

### Package builds

Apps and services load workspace packages from `dist/`, not `src/`. After changing anything under `packages/` (or any other non-`apps/` tree that publishes into those packages), run `pnpm build:packages` from the repo root before verifying the change in an app or against a running API. Done when the command exits 0.

### Shared dependency versions

A dependency that more than one workspace package uses has one version, in the `catalog` of `pnpm-workspace.yaml`. Packages declare it as `"catalog:"`, in `peerDependencies` too. To upgrade it, change the catalog entry. `pnpm deps:check` enforces this in CI. Never add to its `KNOWN_DRIFT` list.

### Database migrations

Do not hand-write Prisma migration files. When schema changes are needed, update the Prisma schema and use `pnpm db:migrate:dev` to generate the migration, or `pnpm db:generate` when only client/codegen output is needed.

### Headset simulator

To check a console feature that talks to a VR headset (program mode, immersive video, downloads), run the Simulated Headset. You don't need a real headset. See `docs/agents/headset-sim.md`.

### Git / PRs

PRs target **`dev`** (staging). Promote to production with `dev` → **`main`** after staging verification. Never open routine work PRs into `main`. See `docs/agents/git-workflow.md`.

### Issue tracker

Issues live on **`Virtality-app/virtality-platform`**, not on a personal fork. Always set `GH_REPO=Virtality-app/virtality-platform` or pass `--repo Virtality-app/virtality-platform` for `gh issue` commands. Linear (team `Core`, ids like `CORE-123`) mirrors them through two-way sync: write with `gh`, and use the Linear MCP to read Linear-only fields and to attach files. See `docs/agents/issue-tracker.md`.

### Demo recordings

Every PR that changes something a user can see or click carries a short recording of the change working, attached to the issue's Linear twin. Read `docs/agents/demo-recordings.md` before opening the PR.

### Product analytics

Any change that adds, renames or removes a PostHog event goes through the typed contract in `@virtality/analytics`. Read `docs/agents/analytics.md` before capturing an event, client or server.

### Triage labels

Five canonical triage roles mapped to GitHub label strings. See `docs/agents/triage-labels.md`.

### Domain docs

Multi-context monorepo — read `CONTEXT-MAP.md` at the repo root, then the relevant per-context `CONTEXT.md`. System-wide ADRs in `docs/adr/`. See `docs/agents/domain.md`.

### Product and design context (PRODUCT.md, DESIGN.md)

Each app has its own `PRODUCT.md` (the Impeccable product record: users, purpose, constraints, brand, evidence) and its own `DESIGN.md` (its visual system: tokens, type, components, do's and don'ts). Before UI or copy work, read both files for the app you are changing. Impeccable loads the nearest file only, so an app file replaces the root file. The two are not merged.

| Scope                                                    | Product record               | Design system               |
| -------------------------------------------------------- | ---------------------------- | --------------------------- |
| `apps/console/`                                          | `apps/console/PRODUCT.md`    | `apps/console/DESIGN.md`    |
| `apps/adminboard/`                                       | `apps/adminboard/PRODUCT.md` | `apps/adminboard/DESIGN.md` |
| `apps/website/`                                          | `apps/website/PRODUCT.md`    | `apps/website/DESIGN.md`    |
| Shared core, `packages/ui/`, other non-app UI workspaces | `PRODUCT.md` (root)          | none                        |

A fact that holds for every app goes in the root file, with a short version repeated in each app file. A fact that holds for one app goes only in that app's file. Never invent evidence (metrics, testimonials, clinics, press). The confirmed list is in `apps/website/PRODUCT.md`.

### Composition

Compose UI from small files: one JSX component per file. Read `docs/agents/ui-composition.md` when creating or editing React components, pages, or feature UI.

### Tailwind class names

Build `className` with the `cn` helper, not template literals or string concatenation. Read `docs/agents/tailwind-classnames.md` when writing or editing a `className`.
