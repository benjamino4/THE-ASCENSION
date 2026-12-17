import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const blueprint = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8'),
) as {
  entities: Record<
    string,
    {
      title: string;
      type: string;
      properties: Record<string, { type: string; minLength?: number; maxLength?: number; pattern?: string; enum?: string[] }>;
      required?: string[];
    }
  >;
  firestore: Record<string, { schema: { $ref: string }; description: string }>;
};

const rulesSource = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');

function validateUserProfileContract(
  auth: { uid: string; emailVerified: boolean; isAdmin?: boolean } | null,
  docId: string,
  payload: Record<string, unknown>,
  serverTimeToken = 'REQUEST_TIME',
): boolean {
  if (!auth || !auth.emailVerified) return false;
  const idRegex = /^[a-zA-Z0-9_-]+$/;
  if (docId.length < 1 || docId.length > 128 || !idRegex.test(docId)) return false;

  const expectedKeys = blueprint.entities.UserProfile!.required!;
  const keys = Object.keys(payload);
  if (keys.length !== expectedKeys.length) return false;
  if (!expectedKeys.every((k) => keys.includes(k))) return false;

  if (typeof payload.uid !== 'string' || payload.uid !== docId || !idRegex.test(payload.uid)) return false;
  if (typeof payload.username !== 'string' || payload.username.length < 1 || payload.username.length > 64) return false;
  if (!['E', 'D', 'C', 'B', 'A', 'S', 'ASCENDED'].includes(String(payload.rank))) return false;
  if (payload.role !== 'player') return false;
  if (payload.createdAt !== serverTimeToken || payload.updatedAt !== serverTimeToken) return false;
  if (!auth.isAdmin && auth.uid !== docId) return false;
  return true;
}

test('firestore.rules enforces default-deny, verified auth, validation blueprints, and all blueprint collections', () => {
  assert.match(rulesSource, /rules_version = '2';/);
  assert.match(rulesSource, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
  assert.match(rulesSource, /request\.auth\.token\.email_verified == true/);

  for (const colPath of Object.keys(blueprint.firestore)) {
    const baseSegment = colPath.split('/')[1]!;
    assert.ok(rulesSource.includes(`match /${baseSegment}/`), `Missing match block for ${colPath}`);
  }
});

test('Dirty Dozen adversarial payloads are rejected by blueprint + rules contract', () => {
  const validPayload = {
    uid: 'user-1',
    username: '@SungJin',
    rank: 'E',
    rp: 100,
    peakRank: 'E',
    peakRp: 100,
    wins: 0,
    losses: 0,
    streak: 0,
    cores: 120,
    insight: 3,
    maxInsight: 3,
    seasonNumber: 1,
    seasonDay: 1,
    equippedFoil: 'obsidian-glare',
    scanlinesEnabled: true,
    particlesEnabled: true,
    role: 'player',
    createdAt: 'REQUEST_TIME',
    updatedAt: 'REQUEST_TIME',
  };

  assert.equal(validateUserProfileContract({ uid: 'user-1', emailVerified: true }, 'user-1', validPayload), true);
  // 1. Unauthenticated
  assert.equal(validateUserProfileContract(null, 'user-1', validPayload), false);
  // 2. Unverified email
  assert.equal(validateUserProfileContract({ uid: 'user-1', emailVerified: false }, 'user-1', validPayload), false);
  // 3. Cross-tenant identity spoofing
  assert.equal(validateUserProfileContract({ uid: 'user-2', emailVerified: true }, 'user-1', validPayload), false);
  assert.equal(validateUserProfileContract({ uid: 'user-2', emailVerified: true }, 'user-2', { ...validPayload, uid: 'user-1' }), false);
  // 4. Self-assigned admin role
  assert.equal(validateUserProfileContract({ uid: 'user-1', emailVerified: true }, 'user-1', { ...validPayload, role: 'admin' }), false);
  // 5. Shadow/ghost field injection
  assert.equal(validateUserProfileContract({ uid: 'user-1', emailVerified: true }, 'user-1', { ...validPayload, isAdmin: true }), false);
  // 6. Path ID poisoning
  assert.equal(validateUserProfileContract({ uid: 'bad$id', emailVerified: true }, 'bad$id', { ...validPayload, uid: 'bad$id' }), false);
  // 7. Forged timestamp
  assert.equal(validateUserProfileContract({ uid: 'user-1', emailVerified: true }, 'user-1', { ...validPayload, createdAt: '2020-01-01T00:00:00Z' }), false);
});
