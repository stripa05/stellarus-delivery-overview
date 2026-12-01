// Entirely fictional records. This script never reads source systems or local snapshots.
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateSnapshot } from './validate-snapshot.mjs';

const generatedAt = '2026-12-01T17:00:00.000Z';
const previousAt = '2026-11-24T17:00:00.000Z';
const DAY = 86400000;
const at = (value, n) => new Date(Date.parse(value) + n * DAY).toISOString();
const teams = [
  { id: 'demo-atlas', team: 'Atlas Platform', key: 'AT', parentId: null, displayName: 'Atlas Platform', division: 'Platform', isTest: false },
  { id: 'demo-aurora', team: 'Aurora Apps', key: 'AU', parentId: null, displayName: 'Aurora Apps', division: 'Product', isTest: false },
  { id: 'demo-insights', team: 'Insights Demo', key: 'IN', parentId: null, displayName: 'Insights Demo', division: 'Product', isTest: false },
];
const initiatives = [
  { id: 'demo-foundations', name: 'Demo: dependable foundations', url: 'https://example.com/demo/initiatives/foundations', status: 'Active', lead: 'Morgan (demo)', health: null },
  { id: 'demo-experience', name: 'Demo: simpler experiences', url: 'https://example.com/demo/initiatives/experience', status: 'Active', lead: 'Riley (demo)', health: null },
];
const projects = [
  { id: 'demo-services', name: 'Demo shared services', lead: 'Morgan (demo)', status: 'In Progress', statusType: 'started', targetDate: '2026-12-15', targetDateResolution: 'day', initiatives: [initiatives[0]] },
  { id: 'demo-portal', name: 'Demo team portal', lead: 'Riley (demo)', status: 'In Progress', statusType: 'started', targetDate: '2026-12-18', targetDateResolution: 'day', initiatives: [initiatives[1]] },
  { id: 'demo-insights-project', name: 'Demo operational insights', lead: 'Jordan (demo)', status: 'Planned', statusType: 'planned', targetDate: null, targetDateResolution: null, initiatives: [initiatives[0], initiatives[1]] },
].map(project => ({ ...project, url: `https://example.com/demo/projects/${project.id}` }));
const states = {
  'In Progress': ['started', 'In progress'],
  Blocked: ['started', 'Blocked'],
  'In Review': ['started', 'Review / testing / staged'],
  Testing: ['started', 'Review / testing / staged'],
  Staged: ['started', 'Review / testing / staged'],
  Backlog: ['backlog', 'Backlog'],
  'Returned to Requester': ['unstarted', 'Waiting for requester'],
  Done: ['completed', 'Completed'],
  Canceled: ['canceled', 'Canceled'],
};
function issue(team, number, title, status, owner, options = {}) {
  const project = options.project === null ? null : projects[teams.indexOf(team)];
  const [statusType, stage] = states[status];
  const completedAt = statusType === 'completed' ? `${options.completed}T16:00:00.000Z` : null;
  const stateSince = options.stateSince || at(generatedAt, -(options.age ?? 3));
  return {
    id: `${team.key}-${number}`, title: `Demo: ${title}`, team: team.team, teamId: team.id, division: team.division,
    project: project?.name || 'No project', projectId: project?.id || null,
    assignee: owner === 'Unassigned' ? owner : `${owner} (demo)`, status, statusType, stage,
    active: !['completed', 'canceled'].includes(statusType), labels: [],
    categoryLabels: [`category: ${team.division === 'Platform' ? 'Platform' : 'Product'}`],
    dueDate: options.due ?? null, createdAt: '2026-10-01T16:00:00.000Z',
    startedAt: completedAt ? at(completedAt, -3) : statusType === 'started' ? at(stateSince, -2) : null,
    completedAt, updatedAt: stateSince, stateSince,
    stateDays: Math.floor((Date.parse(generatedAt) - Date.parse(stateSince)) / DAY),
    blockedSince: stage === 'Blocked' ? stateSince : null, blockedDays: stage === 'Blocked' ? options.age ?? 3 : null,
    milestone: null, milestoneId: null, parent: null,
    url: `https://example.com/demo/issues/${team.key}-${number}`,
  };
}
const [atlas, aurora, insights] = teams;
const issues = [
  issue(atlas, 101, 'publish the shared service contract', 'In Progress', 'Morgan', { due: '2026-12-04' }),
  issue(atlas, 102, 'agree ownership of a prerequisite', 'Blocked', 'Unassigned', { due: '2026-11-27', age: 8 }),
  issue(atlas, 103, 'review service telemetry', 'Testing', 'Casey', { age: 16 }),
  issue(atlas, 104, 'consider a future service improvement', 'Backlog', 'Unassigned'),
  issue(atlas, 105, 'complete a service walkthrough', 'Done', 'Morgan', { completed: '2026-11-28' }),
  issue(aurora, 201, 'connect the portal to the service', 'In Progress', 'Riley'),
  issue(aurora, 202, 'review portal navigation', 'In Review', 'Unassigned', { age: 18 }),
  issue(aurora, 203, 'resolve a portal dependency', 'Blocked', 'Riley', { due: '2026-12-03' }),
  issue(aurora, 204, 'confirm a requester response', 'Returned to Requester', 'Casey'),
  issue(aurora, 205, 'complete portal copy review', 'Done', 'Casey', { completed: '2026-11-20' }),
  issue(insights, 301, 'prepare a reporting view', 'In Progress', 'Jordan', { due: '2026-11-30' }),
  issue(insights, 302, 'stage a sample report', 'Staged', 'Jordan'),
  issue(insights, 303, 'consider a future data view', 'Backlog', 'Unassigned'),
  issue(insights, 304, 'complete a reporting example', 'Done', 'Jordan', { completed: '2026-11-12' }),
  issue(insights, 305, 'retire a duplicate experiment', 'Canceled', 'Jordan'),
  issue(atlas, 106, 'complete a service spike', 'Done', 'Morgan', { completed: '2026-11-05' }),
  issue(aurora, 206, 'complete a navigation example', 'Done', 'Riley', { completed: '2026-11-15' }),
  issue(insights, 306, 'complete sample field definitions', 'Done', 'Jordan', { completed: '2026-11-27' }),
  issue(atlas, 107, 'triage work outside a project', 'In Progress', 'Unassigned', { project: null }),
  issue(aurora, 207, 'finish a same-day example', 'Done', 'Riley', { completed: '2026-12-01' }),
  issue(atlas, 108, 'finish a Monday example', 'Done', 'Morgan', { completed: '2026-11-30' }),
];
// A separate fictional baseline exercises new blockers, cleared blockers and ownership changes.
const previous = issues.map(current => {
  const row = structuredClone(current);
  if (row.completedAt && row.completedAt > previousAt) {
    Object.assign(row, { active: true, status: 'In Progress', statusType: 'started', stage: 'In progress', completedAt: null, startedAt: at(previousAt, -2) });
  }
  if (row.id === 'AT-102') Object.assign(row, { status: 'In Progress', stage: 'In progress', blockedSince: null, blockedDays: null, assignee: 'Morgan (demo)' });
  if (row.id === 'AU-201') Object.assign(row, { status: 'Blocked', stage: 'Blocked', blockedSince: at(previousAt, -3), blockedDays: 3 });
  if (row.id === 'AU-202') row.assignee = 'Casey (demo)';
  if (row.id === 'IN-301') row.assignee = 'Unassigned';
  row.updatedAt = at(previousAt, -1); row.stateSince = at(previousAt, -3); row.stateDays = 3;
  return row;
});
const byId = new Map(issues.map(row => [row.id, row]));
const dependencies = [['AU-201', 'AT-101'], ['AU-203', 'AT-102'], ['IN-301', 'AU-203'], ['IN-302', 'AT-105']].map(([consumerId, upstreamId]) => {
  const consumer = byId.get(consumerId), upstream = byId.get(upstreamId);
  return {
    consumer: consumer.id, consumerTitle: consumer.title, project: consumer.project, team: consumer.team,
    upstream: upstream.id, upstreamTitle: upstream.title, upstreamStatus: upstream.status, upstreamOpen: upstream.active,
    upstreamAssignee: upstream.assignee, upstreamTeam: upstream.team, consumerDue: consumer.dueDate, upstreamDue: upstream.dueDate,
    consumerUrl: consumer.url, upstreamUrl: upstream.url, consumerRecord: consumer, upstreamRecord: upstream,
  };
});
function query(rows, timestamp = generatedAt) {
  return {
    rows,
    source: {
      label: 'Synthetic demonstration fixture', provider: 'Synthetic fixture', executedAt: timestamp, updatedAt: timestamp,
      evidenceFlow: [{ title: 'Fictional development data', detail: 'Generated by scripts/create-sample-fixture.mjs. No Linear request, company records, or observed delivery results are used.' }],
    },
    methods: [{ language: 'javascript', code: 'scripts/create-sample-fixture.mjs creates deterministic fictional rows and relationships for development.' }],
  };
}
const snapshot = {
  id: 'dashboard:stellarus-delivery-demo', surface: 'dashboard', title: 'Stellarus · Delivery overview — Demo',
  generatedAt, status: 'synthetic', buildStatus: 'complete', dataClassification: 'synthetic',
  exportPreferences: { selected: null, destinations: [] },
  filters: [
    ['division', 'Team group', 'division', ['issues', 'teams']], ['team', 'Team', 'team', ['issues', 'teams']],
    ['initiative', 'Initiative', 'name', ['initiatives']], ['project', 'Project', 'project', ['issues']],
    ['category', 'Category', 'category', ['categories']], ['owner', 'Owner', 'assignee', ['issues']],
    ['period', 'Completion lookback', 'period', ['periods']],
  ].map(([id, label, field, queryIds]) => ({ id, label, field, queryIds, defaultValue: id === 'period' ? '28 days' : 'all' })),
  queries: {
    issues: query(issues), previous_issues: query(previous, previousAt), dependencies: query(dependencies),
    project_context: query(projects), initiatives: query(initiatives), teams: query(teams),
    categories: query([{ category: 'category: Platform' }, { category: 'category: Product' }]),
    periods: query([14, 28, 56].map(days => ({ period: `${days} days`, days }))),
    workflow_mapping: query(teams.flatMap(team => Object.entries(states).map(([status, [statusType, stage]]) => ({ team: team.team, status, statusType, stage })))),
  },
};
validateSnapshot(snapshot);
const path = resolve(dirname(fileURLToPath(import.meta.url)), '../fixtures/sample-snapshot.json');
await mkdir(dirname(path), { recursive: true });
await writeFile(path, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
console.log('Generated the fictional demo fixture: 21 issues, three teams, three projects and two initiatives.');
