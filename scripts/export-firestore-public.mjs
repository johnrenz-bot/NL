import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configPath = process.env.FIREBASE_CONFIG_PATH || path.join(root, 'firebase-applet-config.json');
const outputPath = process.env.FIRESTORE_EXPORT_PATH || path.join(root, 'supabase', 'migration-archive', 'firestore-public-export.json');
const config = JSON.parse(await readFile(configPath, 'utf8'));
if (!config.projectId || !config.firestoreDatabaseId || !config.apiKey) {
  throw new Error('Firebase projectId, firestoreDatabaseId, and apiKey are required in the source config.');
}

const base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(config.projectId)}/databases/${encodeURIComponent(config.firestoreDatabaseId)}/documents`;
async function listCollection(collectionPath) {
  const documents = [];
  let pageToken;
  do {
    const url = new URL(`${base}/${collectionPath}`);
    url.searchParams.set('pageSize', '100');
    url.searchParams.set('key', config.apiKey);
    if (pageToken) url.searchParams.set('pageToken', pageToken);
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) {
      const message = response.status === 403
        ? 'Firestore denied this public read (private/admin data is intentionally not exported).'
        : `Firestore export request failed with HTTP ${response.status}.`;
      throw new Error(`${collectionPath}: ${message}`);
    }
    const page = await response.json();
    documents.push(...(page.documents || []));
    pageToken = page.nextPageToken;
  } while (pageToken);
  return documents;
}

const output = {
  format: 'firestore-rest-document-export-v1',
  exportedAt: new Date().toISOString(),
  source: { projectId: config.projectId, databaseId: config.firestoreDatabaseId },
  collections: {},
};

for (const collection of ['creators', 'creations', 'collections', 'collabPosts', 'cafeNotes']) {
  output.collections[collection] = await listCollection(collection);
}

const creators = output.collections.creators;
for (const creator of creators) {
  const parts = creator.name.split('/documents/')[1]?.split('/') || [];
  const creatorId = parts.at(-1);
  if (!creatorId) continue;
  const accountsPath = `creators/${encodeURIComponent(creatorId)}/socialAccounts`;
  const accounts = await listCollection(accountsPath);
  output.collections[accountsPath] = accounts;
  for (const account of accounts) {
    const accountId = account.name.split('/').at(-1);
    if (!accountId) continue;
    const historyPath = `${accountsPath}/${encodeURIComponent(accountId)}/statsHistory`;
    output.collections[historyPath] = await listCollection(historyPath);
  }
}

await mkdir(path.dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
const counts = Object.fromEntries(Object.entries(output.collections).map(([key, value]) => [key, value.length]));
process.stdout.write(`${JSON.stringify({ outputPath, counts })}\n`);
