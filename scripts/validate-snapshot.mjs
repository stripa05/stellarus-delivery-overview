import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const required = ['issues', 'previous_issues', 'dependencies', 'project_context', 'initiatives', 'teams', 'categories', 'periods', 'workflow_mapping'];
const stages = new Set(['Backlog', 'Ready to start', 'Triage', 'In progress', 'Review / testing / staged', 'Blocked', 'Waiting for requester', 'Completed', 'Canceled']);
const types = new Set(['backlog', 'unstarted', 'triage', 'started', 'completed', 'canceled', 'duplicate']);
const date = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
const day = value => value === null || (/^\d{4}-\d{2}-\d{2}$/.test(value) && date(value) && new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value);
const nonempty = value => typeof value === 'string' && value.length > 0;
function unique(rows, field, query) {
  assert(rows.every(row => nonempty(row[field])), `${query}.${field} must be a nonempty string`);
  assert.equal(new Set(rows.map(row => row[field])).size, rows.length, `${query}.${field} must be unique`);
}

export function validateSnapshot(snapshot) {
  assert.equal(snapshot.surface, 'dashboard', 'surface must be dashboard');
  assert(nonempty(snapshot.id) && nonempty(snapshot.title), 'id and title are required');
  assert(date(snapshot.generatedAt), 'generatedAt must be an ISO-compatible timestamp');
  assert.equal(snapshot.buildStatus, 'complete', 'buildStatus must be complete before building a deliverable');
  assert(Array.isArray(snapshot.filters), 'filters must be an array');
  for (const key of required) {
    const query = snapshot.queries?.[key];
    assert(Array.isArray(query?.rows), `queries.${key}.rows must be an array`);
    assert(nonempty(query.source?.label) && nonempty(query.source?.provider), `${key}: source label and provider are required`);
    assert(date(query.source.executedAt) && date(query.source.updatedAt), `${key}: source timestamps are required`);
    assert(Date.parse(query.source.executedAt) <= Date.parse(snapshot.generatedAt), `${key}: source execution cannot be later than the snapshot`);
  }
  for (const filter of snapshot.filters) {
    assert(nonempty(filter.id) && Array.isArray(filter.queryIds), 'Each filter needs an id and queryIds');
    assert(filter.queryIds.every(id => required.includes(id)), `Unknown query referenced by ${filter.id}`);
  }
  const q = snapshot.queries;
  unique(q.teams.rows, 'id', 'teams'); unique(q.teams.rows, 'team', 'teams');
  unique(q.initiatives.rows, 'id', 'initiatives'); unique(q.project_context.rows, 'id', 'project_context');
  const teams = new Map(q.teams.rows.map(row => [row.id, row]));
  const initiatives = new Set(q.initiatives.rows.map(row => row.id));
  const projects = new Map(q.project_context.rows.map(row => [row.id, row]));
  for (const project of projects.values()) {
    assert(Array.isArray(project.initiatives), `${project.id}: initiatives must be an array`);
    assert(project.initiatives.every(item => initiatives.has(item.id)), `${project.id}: unknown initiative`);
  }
  for (const key of ['issues', 'previous_issues']) {
    unique(q[key].rows, 'id', key);
    for (const issue of q[key].rows) {
      assert(teams.get(issue.teamId)?.team === issue.team, `${issue.id}: unknown or inconsistent team`);
      // Archived/inaccessible project metadata can be absent from an authorized export.
      // Preserve that card and its ID rather than fabricating context or dropping work.
      assert(issue.projectId === null || nonempty(issue.projectId), `${issue.id}: projectId must be a string or null`);
      for (const field of ['title', 'team', 'division', 'project', 'assignee', 'status']) assert(nonempty(issue[field]), `${issue.id}: ${field} is required`);
      assert(types.has(issue.statusType) && stages.has(issue.stage), `${issue.id}: unsupported workflow mapping`);
      assert.equal(issue.active, !['completed', 'canceled', 'duplicate'].includes(issue.statusType), `${issue.id}: active disagrees with workflow type`);
      assert(Array.isArray(issue.labels) && Array.isArray(issue.categoryLabels), `${issue.id}: label arrays are required`);
      assert(day(issue.dueDate), `${issue.id}: dueDate must be YYYY-MM-DD or null`);
      for (const field of ['createdAt', 'updatedAt']) assert(date(issue[field]), `${issue.id}: ${field} must be a timestamp`);
      for (const field of ['startedAt', 'completedAt', 'stateSince', 'blockedSince']) assert(issue[field] === null || date(issue[field]), `${issue.id}: invalid ${field}`);
      assert(issue.stateDays === null || (Number.isInteger(issue.stateDays) && issue.stateDays >= 0), `${issue.id}: stateDays must be a nonnegative integer or null`);
      if (issue.statusType === 'completed') assert(date(issue.completedAt), `${issue.id}: completed work needs completedAt`);
      if (issue.startedAt && issue.completedAt) assert(Date.parse(issue.startedAt) <= Date.parse(issue.completedAt), `${issue.id}: completion precedes start`);
    }
  }
  const issues = new Map(q.issues.rows.map(row => [row.id, row]));
  const links = new Set();
  for (const edge of q.dependencies.rows) {
    const consumer = issues.get(edge.consumer), upstream = issues.get(edge.upstream);
    assert(consumer && upstream, 'Dependency endpoint missing from issues');
    assert.notEqual(consumer.id, upstream.id, 'Self dependencies are invalid');
    const identity = `${consumer.id}:${upstream.id}`;
    assert(!links.has(identity), 'Duplicate dependency'); links.add(identity);
    assert.equal(edge.upstreamOpen, upstream.active, 'Dependency open state disagrees with upstream');
    assert.equal(edge.team, consumer.team); assert.equal(edge.upstreamTeam, upstream.team);
    assert.deepEqual(edge.consumerRecord, consumer, 'Embedded consumer must match issues');
    assert.deepEqual(edge.upstreamRecord, upstream, 'Embedded upstream must match issues');
  }
  assert(q.periods.rows.length && q.periods.rows.every(row => nonempty(row.period) && Number.isInteger(row.days) && row.days > 0 && row.days % 7 === 0), 'Completion periods must be positive complete weeks');
  for (const row of q.workflow_mapping.rows) assert(stages.has(row.stage) && types.has(row.statusType), 'Invalid workflow mapping');
  return snapshot;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const path = resolve(process.argv[2] || resolve(root, 'src/data.json'));
  try {
    validateSnapshot(JSON.parse(await readFile(path, 'utf8')));
    console.log('Snapshot contract and cross-query relationships verified.');
  } catch (error) {
    console.error(`Snapshot validation failed: ${error.code === 'ENOENT' ? 'src/data.json is missing. Run npm run data:sample, or supply an authorized snapshot.' : error.message}`);
    process.exitCode = 1;
  }
}
