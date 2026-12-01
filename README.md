# Stellarus Delivery Overview

React dashboard with company delivery signals, team queues, performance, initiative drill-downs and dependency mapping.

## Run the demo

Install Node.js **24.x** (recorded in `.nvmrc`). Use npm and `package-lock.json` for this portable build. These changes are on the review branch until merged into `main`:

```sh
git clone --branch feature/portable-dashboard https://github.com/stripa05/stellarus-delivery-overview.git
cd stellarus-delivery-overview
npm ci
npm run dev:sample
```

Open the local URL printed by Vite. No Data plugin, Linear account, API key or separate asset directory is required for this React demo. It uses entirely fictional data, a separate app ID and a fixed December 1, 2026 snapshot. The title and page identify it as a demo. Reloading does not fetch Linear data.

```sh
npm test
npm run build:sample
npm run preview
```

Sample setup creates ignored `src/data.json`. It preserves existing data and refuses to replace an operational snapshot. For authorized data use `npm run dev` or `npm run build`; validate with `npm run data:validate`. The CI workflow builds only the synthetic fixture and saves a seven-day demo artifact. It does not publish a website.

Read [the data contract](docs/data-contract.md) and [deployment guide](docs/deployment.md).

## Included

- Authored dashboard components and styles in `src/content` and `src/theme.css`.
- Shared application runtime, build configuration, protected integrity inventory, scripts, and documentation.
- A clean Git history for future code review and changes.

Live Linear records (`src/data.json`), generated dashboards, refresh evidence, dependencies, environment files, and inherited Git histories are excluded. The non-secret `.openai/hosting.json` runtime binding is retained unchanged because it is covered by the protected inventory; it grants no hosting access.

## Build requirements

Real-data builds require an authorized `src/data.json`, intentionally ignored by Git. Obtain it through the original reviewed refresh workflow. Preserve its actual app ID, source requests, timestamps and metric definitions. Do not commit operational data or credentials. The sample fixture is not an operational snapshot.

The portable build uses the included Vite/React source and does not need the Data plugin. Preserve protected runtime files; verify them with `npm run verify:runtime`. Shared Data/ChatGPT refresh and export handoffs remain available, but a standalone Linear integration is not configured.

Keep the original authoring app for operational refreshes during migration. A build includes its snapshot, so real-data builds require an approved authenticated host. Repository privacy does not establish website access controls. This change does not configure production hosting, SSO, shared presentation storage or scheduled refreshes. Static hosting preserves edits per browser; shared editable presentation needs the authenticated Sites backend or another designed persistence service.

## Making changes

1. Branch from `main` using `feature/<description>` or `fix/<description>`.
2. Update authored components and styles; follow `AGENTS.md`.
3. Validate using authorized local data and review the resulting dashboard.
4. Commit source changes, open a pull request, and merge reviewed work.

Example commit: `feat: improve team delivery summary`.

Repository visibility is private. Invite approved collaborators through GitHub repository settings. No license has been assigned; apply the organization-approved policy before broader distribution.
