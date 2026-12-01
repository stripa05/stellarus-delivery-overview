# Sharing and deployment

## Available now

`npm ci`, `npm test` and `npm run build:sample` produce a React demo without the Data plugin. Preview with `npm run preview`. The four existing views, filters, initiative drill-downs, source inspection and dependency mapping are retained.

CI builds the synthetic fixture and stores a demo artifact for seven days. It has no deployment credentials, operational data, Linear token or publishing permissions. A build artifact is not a hosted dashboard URL.

## First team review: controlled snapshot

1. Choose a Stellarus-approved static host with team authentication. Confirm viewers and permissions before uploading operational data. Repository privacy alone does not configure website access.
2. Deploy the fictional demo first and verify the host's access controls. Test all four tabs, filters, initiative expansion, source inspection and dependency direction/status.
3. Obtain an authorized reviewed snapshot using the existing refresh workflow. Keep its real identity, source requests, query names, definitions and timestamps. Place it at ignored `src/data.json` locally, or hydrate it through the host's protected build process.
4. Run `npm run data:validate`, `npm test` and `npm run build`. Review the displayed timestamp, date windows, team scope and known metrics.
5. Deploy the whole `dist/` directory using the approved host workflow. Test access with an authorized viewer and an account outside the permitted group. Retain the last approved build for rollback.
6. For feedback, branch, change source, review a pull request, merge approved work and redeploy the same authenticated dashboard URL.

The build contains its snapshot. Team filters do not enforce row-level security. Separate authorization boundaries need separate authorized snapshots or a designed server-side access layer. Do not upload real-data builds to public locations.

Static hosting stores presentation changes per browser. Shared editable presentation requires the existing authenticated Sites backend or another explicitly designed persistence service. The non-secret `.openai` runtime binding does not provision that backend on another host. The shared refresh/export buttons retain their Data/ChatGPT handoffs.

## Later: automated Linear refresh

After the host and source scope are agreed, add a server-side job using an approved read-only Linear identity and secret store. Retrieve the datasets with complete pagination, retain exact non-secret request provenance, normalize workflows, preserve the prior snapshot, validate relationships and metrics, then rebuild/redeploy the same authenticated app. Preserve the previous good deployment and report the failure if extraction or validation fails. Update source freshness only after successful source reads.

No browser-side API token, public operational snapshot, invented source request or fresh-looking timestamp without a successful refresh is part of this design. No recurring job or production deployment is created by the portable-build change. The original authoring dashboard remains available for operational refreshes during migration.
