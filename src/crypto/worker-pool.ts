/**
 * GuardCrypt Crypto Worker Pool
 *
 * A reusable worker thread pool for CPU-bound cryptographic operations.
 * Keeps crypto work off Electron's main thread by distributing tasks
 * across a pool of Node.js Worker Threads.
 */

import { Worker } from 'worker_threads';
import * as path from 'path';
import * as os from 'os';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface WorkerTask {
  id: string;
  type: 'encrypt-chunk' | 'decrypt-chunk' | 'derive-key' | 'compute-hmac';
  data: any;
  resolve: (result: any) => void;
  reject: (error: Error) => void;
}

// ---------------------------------------------------------------------------
// CryptoWorkerPool
// ---------------------------------------------------------------------------

export class CryptoWorkerPool {
  private workers: Worker[] = [];
  private queue: WorkerTask[] = [];
  private activeWorkers: Map<Worker, WorkerTask> = new Map();
  private poolSize: number;

  constructor(poolSize?: number) {
    // Use number of CPU cores minus 1 (leave one for main thread), min 2
    this.poolSize = poolSize || Math.max(2, os.cpus().length - 1);
  }

  async initialize(): Promise<void> {
    // Create workers — they run the compiled crypto-worker.js script
    for (let i = 0; i < this.poolSize; i++) {
      const worker = new Worker(path.join(__dirname, 'crypto-worker.js'));
      worker.on('message', (msg) => this.handleWorkerMessage(worker, msg));
      worker.on('error', (err: Error) => this.handleWorkerError(worker, err));
      this.workers.push(worker);
    }
  }

  private handleWorkerMessage(
    worker: Worker,
    msg: { id: string; result?: any; error?: string },
  ): void {
    const task = this.activeWorkers.get(worker);
    if (!task) return;

    this.activeWorkers.delete(worker);

    if (msg.error) {
      task.reject(new Error(msg.error));
    } else {
      task.resolve(msg.result);
    }

    // Process next task in queue
    this.processQueue(worker);
  }

  private handleWorkerError(worker: Worker, err: Error): void {
    const task = this.activeWorkers.get(worker);
    if (task) {
      this.activeWorkers.delete(worker);
      task.reject(err);
    }
  }

  private processQueue(worker: Worker): void {
    if (this.queue.length === 0) return;
    const task = this.queue.shift()!;
    this.activeWorkers.set(worker, task);
    worker.postMessage({ id: task.id, type: task.type, data: task.data });
  }

  async submitTask(type: WorkerTask['type'], data: any): Promise<any> {
    return new Promise((resolve, reject) => {
      const task: WorkerTask = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        type,
        data,
        resolve,
        reject,
      };

      // Find an idle worker
      const idleWorker = this.workers.find((w) => !this.activeWorkers.has(w));
      if (idleWorker) {
        this.activeWorkers.set(idleWorker, task);
        idleWorker.postMessage({ id: task.id, type: task.type, data: task.data });
      } else {
        this.queue.push(task);
      }
    });
  }

  async terminate(): Promise<void> {
    await Promise.all(this.workers.map((w) => w.terminate()));
    this.workers = [];
    this.queue = [];
    this.activeWorkers.clear();
  }

  get size(): number {
    return this.poolSize;
  }
}

// ---------------------------------------------------------------------------
// Singleton pool management
// ---------------------------------------------------------------------------

let pool: CryptoWorkerPool | null = null;

export async function getWorkerPool(): Promise<CryptoWorkerPool> {
  if (!pool) {
    pool = new CryptoWorkerPool();
    await pool.initialize();
  }
  return pool;
}

export async function shutdownPool(): Promise<void> {
  if (pool) {
    await pool.terminate();
    pool = null;
  }
}
