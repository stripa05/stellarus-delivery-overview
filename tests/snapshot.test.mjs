import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, mkdir, writeFile, cp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { validateSnapshot } from '../scripts/validate-snapshot.mjs';

const fixture = JSON.parse(await readFile(new URL('../fixtures/sample-snapshot.json', import.meta.url), 'utf8'));
test('synthetic fixture reconciles across teams, dependencies and previous snapshot', () => {
  assert.equal(validateSnapshot(fixture), fixture);
  const rows = fixture.queries.issues.rows;
  assert.equal(rows.length, 21);
  assert.equal(rows.filter(row => row.active).length, 12);
  assert.equal(rows.filter(row => row.stage === 'Blocked').length, 2);
  assert.equal(fixture.queries.dependencies.rows.filter(row => row.upstreamOpen).length, 3);
  assert.equal(fixture.queries.previous_issues.rows.length, rows.length);
});
for (const [name, mutate, expected] of [
  ['missing query', s => { delete s.queries.dependencies; }, /dependencies/],
  ['duplicate issue', s => { s.queries.issues.rows.push(s.queries.issues.rows[0]); }, /unique/],
  ['unknown team', s => { s.queries.issues.rows[0].teamId = 'missing'; }, /team/],
  ['incorrect active flag', s => { s.queries.issues.rows[0].active = false; }, /active/],
  ['broken dependency reference', s => { s.queries.dependencies.rows[0].upstream = 'missing'; }, /endpoint/],
  ['outdated dependency status', s => { s.queries.dependencies.rows[0].upstreamOpen = false; }, /open state/],
  ['outdated embedded record', s => { s.queries.dependencies.rows[0].consumerRecord.title = 'changed'; }, /Embedded consumer/],
  ['reversed cycle dates', s => { s.queries.issues.rows.find(row => row.completedAt).startedAt = '2027-01-01T00:00:00Z'; }, /precedes start/],
  ['future source timestamp', s => { s.queries.issues.source.executedAt = '2030-01-01T00:00:00Z'; }, /later/],
  ['invalid calendar day', s => { s.queries.issues.rows[0].dueDate = '2026-02-31'; }, /dueDate/],
  ['unsupported completion period', s => { s.queries.periods.rows[0].days = 15; }, /complete weeks/],
]) {
  test(`rejects ${name}`, () => {
    const changed = structuredClone(fixture); mutate(changed);
    assert.throws(() => validateSnapshot(changed), expected);
  });
}
test('demo setup is repeatable and preserves an existing authorized snapshot', async () => {
  const root = await mkdtemp(join(tmpdir(), 'stellarus-setup-test-'));
  try {
    await cp(new URL('../scripts', import.meta.url), join(root, 'scripts'), { recursive: true });
    await mkdir(join(root, 'fixtures'));
    await writeFile(join(root, 'fixtures/sample-snapshot.json'), JSON.stringify(fixture));
    const run = () => spawnSync(process.execPath, [join(root, 'scripts/setup-data.mjs')], { encoding: 'utf8' });
    assert.equal(run().status, 0);
    assert.equal(run().status, 0);
    const authorized = structuredClone(fixture); authorized.id = 'dashboard:authorized-test'; delete authorized.dataClassification;
    const bytes = JSON.stringify(authorized);
    await writeFile(join(root, 'src/data.json'), bytes);
    const result = run();
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /preserved/);
    assert.equal(await readFile(join(root, 'src/data.json'), 'utf8'), bytes);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
