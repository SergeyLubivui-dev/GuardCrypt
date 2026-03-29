// ============================================================================
// GuardCrypt — Ed25519 Key Pair Generator
//
// One-time script. Run manually by the developer to produce a signing key pair.
//   Private key  -> .keys/private.pem  (NEVER commit to git)
//   Public  key  -> .keys/public.pem   (also printed as base64 for embedding)
//
// Usage:  npx ts-node scripts/generate-keys.ts
// ============================================================================

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

const keysDir = path.join(__dirname, '..', '.keys');
if (!fs.existsSync(keysDir)) fs.mkdirSync(keysDir, { recursive: true });

fs.writeFileSync(path.join(keysDir, 'private.pem'), privateKey);
fs.writeFileSync(path.join(keysDir, 'public.pem'), publicKey);

// Output the public key as a base64 DER string suitable for embedding
const pubKeyDer = crypto.createPublicKey(publicKey).export({
  type: 'spki',
  format: 'der',
});

console.log('\n=== Public Key (base64, embed in src/security/integrity.ts) ===');
console.log(pubKeyDer.toString('base64'));
console.log('\nKeys saved to .keys/ directory');
console.log('IMPORTANT: Add .keys/ to .gitignore!');
