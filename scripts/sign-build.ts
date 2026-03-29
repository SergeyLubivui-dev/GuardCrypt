// ============================================================================
// GuardCrypt — Build Signing Script
//
// Walks every file in dist/, computes SHA-256 hashes, builds a manifest,
// signs it with the Ed25519 private key, and writes dist/integrity.json.
//
// Run after the webpack build and before electron-builder packaging:
//   npx ts-node scripts/sign-build.ts
// ============================================================================

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

// ── Types ──────────────────────────────────────────────────────────────────

interface ManifestFile {
  path: string;   // relative path from dist/
  hash: string;   // SHA-256 hex digest
  size: number;   // bytes
}

interface Manifest {
  version: string;
  buildDate: string;
  fileCount: number;
  totalSize: number;
  files: ManifestFile[];
}

// ── Helpers ────────────────────────────────────────────────────────────────

function walkDir(dir: string, base: string): ManifestFile[] {
  const results: ManifestFile[] = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(base, fullPath).replace(/\\/g, '/');

    // Skip the output file itself
    if (entry.name === 'integrity.json') continue;

    if (entry.isDirectory()) {
      results.push(...walkDir(fullPath, base));
    } else {
      const content = fs.readFileSync(fullPath);
      const hash = crypto.createHash('sha256').update(content).digest('hex');
      results.push({ path: relPath, hash, size: content.length });
    }
  }

  return results;
}

// ── Main ───────────────────────────────────────────────────────────────────

const distDir = path.join(__dirname, '..', 'dist');
const privateKeyPath = path.join(__dirname, '..', '.keys', 'private.pem');

if (!fs.existsSync(distDir)) {
  console.error('dist/ directory not found. Run the build first: npm run build');
  process.exit(1);
}

if (!fs.existsSync(privateKeyPath)) {
  console.error('Private key not found. Run: npx ts-node scripts/generate-keys.ts');
  process.exit(1);
}

const privateKey = fs.readFileSync(privateKeyPath, 'utf8');

// Build the manifest
const files = walkDir(distDir, distDir).sort((a, b) =>
  a.path.localeCompare(b.path),
);
const totalSize = files.reduce((sum, f) => sum + f.size, 0);

const pkg = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'),
);

const manifest: Manifest = {
  version: pkg.version,
  buildDate: new Date().toISOString(),
  fileCount: files.length,
  totalSize,
  files,
};

// Sign the canonical JSON representation of the manifest
const manifestJson = JSON.stringify(manifest, null, 2);
const signature = crypto
  .sign(null, Buffer.from(manifestJson), privateKey)
  .toString('base64');

// Write integrity.json
const output = { manifest, signature };
fs.writeFileSync(
  path.join(distDir, 'integrity.json'),
  JSON.stringify(output, null, 2),
);

console.log(
  `Signed ${files.length} files (${(totalSize / 1024).toFixed(1)} KB total)`,
);
console.log(`  Signature: ${signature.substring(0, 40)}...`);
