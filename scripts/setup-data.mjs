import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateSnapshot } from './validate-snapshot.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const destination = resolve(root, 'src/data.json');
const samplePath = resolve(root, 'fixtures/sample-snapshot.json');
const sample = JSON.parse(await readFile(samplePath, 'utf8'));
validateSnapshot(sample);
await mkdir(dirname(destination), { recursive: true });
try {
  await copyFile(samplePath, destination, constants.COPYFILE_EXCL);
  console.log('Created src/data.json from the synthetic demo fixture. No Linear connection is used.');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  const existing = JSON.parse(await readFile(destination, 'utf8'));
  validateSnapshot(existing);
  if (existing.id !== sample.id || existing.dataClassification !== 'synthetic') {
    throw new Error('Existing src/data.json is not the demo snapshot. It was preserved. Use npm run dev or npm run build for authorized data.');
  }
  console.log('Existing synthetic demo data preserved.');
}
