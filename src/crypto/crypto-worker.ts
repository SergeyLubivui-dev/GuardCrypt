/**
 * GuardCrypt Crypto Worker
 *
 * Runs in a separate Worker Thread to perform CPU-bound cryptographic
 * operations without blocking Electron's main thread.
 *
 * Communication protocol:
 *   Main  -> Worker:  { id, type, data }
 *   Worker -> Main:   { id, result } | { id, error }
 *
 * Buffer serialization:
 *   Buffers are sent as plain number arrays via Buffer.toJSON().data
 *   and reconstructed on the other side with Buffer.from().
 */

import { parentPort } from 'worker_threads';
import * as crypto from 'crypto';

if (!parentPort) throw new Error('Must be run as a worker thread');

parentPort.on('message', async (msg: { id: string; type: string; data: any }) => {
  try {
    let result: any;

    switch (msg.type) {
      // -------------------------------------------------------------------
      // Encrypt a single chunk with AES-256-GCM or ChaCha20-Poly1305
      // -------------------------------------------------------------------
      case 'encrypt-chunk': {
        const { chunk, key, algorithm, iv } = msg.data;
        const chunkBuf = Buffer.from(chunk);
        const keyBuf = Buffer.from(key);
        const ivBuf = Buffer.from(iv);

        if (algorithm === 'aes-256-gcm') {
          const cipher = crypto.createCipheriv('aes-256-gcm', keyBuf, ivBuf, {
            authTagLength: 16,
          });
          const encrypted = Buffer.concat([cipher.update(chunkBuf), cipher.final()]);
          const authTag = cipher.getAuthTag();
          result = {
            encrypted: encrypted.toJSON().data,
            authTag: authTag.toJSON().data,
          };
        } else if (algorithm === 'chacha20-poly1305') {
          const cipher = crypto.createCipheriv('chacha20-poly1305', keyBuf, ivBuf, {
            authTagLength: 16,
          });
          const encrypted = Buffer.concat([cipher.update(chunkBuf), cipher.final()]);
          const authTag = cipher.getAuthTag();
          result = {
            encrypted: encrypted.toJSON().data,
            authTag: authTag.toJSON().data,
          };
        } else {
          throw new Error(`Unsupported encryption algorithm: ${algorithm}`);
        }
        break;
      }

      // -------------------------------------------------------------------
      // Decrypt a single chunk with AES-256-GCM or ChaCha20-Poly1305
      // -------------------------------------------------------------------
      case 'decrypt-chunk': {
        const { chunk, key, algorithm, iv, authTag } = msg.data;
        const chunkBuf = Buffer.from(chunk);
        const keyBuf = Buffer.from(key);
        const ivBuf = Buffer.from(iv);
        const authTagBuf = Buffer.from(authTag);

        if (algorithm === 'aes-256-gcm') {
          const decipher = crypto.createDecipheriv('aes-256-gcm', keyBuf, ivBuf, {
            authTagLength: 16,
          });
          decipher.setAuthTag(authTagBuf);
          const decrypted = Buffer.concat([decipher.update(chunkBuf), decipher.final()]);
          result = { decrypted: decrypted.toJSON().data };
        } else if (algorithm === 'chacha20-poly1305') {
          const decipher = crypto.createDecipheriv('chacha20-poly1305', keyBuf, ivBuf, {
            authTagLength: 16,
          });
          decipher.setAuthTag(authTagBuf);
          const decrypted = Buffer.concat([decipher.update(chunkBuf), decipher.final()]);
          result = { decrypted: decrypted.toJSON().data };
        } else {
          throw new Error(`Unsupported decryption algorithm: ${algorithm}`);
        }
        break;
      }

      // -------------------------------------------------------------------
      // Compute HMAC-SHA256
      // -------------------------------------------------------------------
      case 'compute-hmac': {
        const { data, key } = msg.data;
        const hmac = crypto.createHmac('sha256', Buffer.from(key));
        hmac.update(Buffer.from(data));
        result = { hmac: hmac.digest().toJSON().data };
        break;
      }

      // -------------------------------------------------------------------
      // Derive a key via PBKDF2
      // -------------------------------------------------------------------
      case 'derive-key': {
        const { password, salt, iterations, keylen, digest } = msg.data;
        const derived = crypto.pbkdf2Sync(
          password,
          Buffer.from(salt),
          iterations,
          keylen,
          digest,
        );
        result = { key: derived.toJSON().data };
        break;
      }

      default:
        throw new Error(`Unknown task type: ${msg.type}`);
    }

    parentPort!.postMessage({ id: msg.id, result });
  } catch (err: any) {
    parentPort!.postMessage({ id: msg.id, error: err.message });
  }
});
