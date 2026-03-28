// ============================================================================
// GuardCrypt — Preload Script
//
// Exposes a secure, typed API to the renderer process via contextBridge.
// All IPC calls use the invoke/handle pattern for async operations and
// send/on for fire-and-forget window controls.
// ============================================================================

import { contextBridge, ipcRenderer } from 'electron';
import type {
  SealOptions,
  SealResult,
  ExtractOptions,
  ExtractResult,
  QRGenerateOptions,
  QRScanOptions,
  FileAnalysis,
  IntegrityResult,
  OpenDialogOptions,
  SaveDialogOptions,
  ProgressEvent,
  GuardCryptAPI,
} from '../types';

const api: GuardCryptAPI = {
  // ─── Core Steganography Operations ────────────────────────────────

  seal(options: SealOptions): Promise<SealResult> {
    return ipcRenderer.invoke('seal', options);
  },

  extract(options: ExtractOptions): Promise<ExtractResult> {
    return ipcRenderer.invoke('extract', options);
  },

  // ─── QR Code Operations ───────────────────────────────────────────

  qrGenerate(options: QRGenerateOptions): Promise<string> {
    return ipcRenderer.invoke('qr-generate', options);
  },

  qrScan(options: QRScanOptions): Promise<string> {
    return ipcRenderer.invoke('qr-scan', options);
  },

  // ─── CryptoGlyph Operations ──────────────────────────────────────

  glyphEncode(options: {
    text: string;
    password: string;
    fingerprint: string;
    ecLevel?: string;
  }): Promise<{ png: string; svg: string; gridSize: { width: number; height: number } }> {
    return ipcRenderer.invoke('glyph-encode', options);
  },

  glyphDecode(options: {
    imagePath: string;
    password: string;
    fingerprint: string;
  }): Promise<{ text: string; confidence: number }> {
    return ipcRenderer.invoke('glyph-decode', options);
  },

  // ─── Symbol Codec (CryptoGlyph v2) ────────────────────────────────

  symbolEncode(options: { text: string; password: string; fingerprint: string; level?: 'standard' | 'hardened' | 'paranoid' }): Promise<{ symbolText: string }> {
    return ipcRenderer.invoke('symbol-encode', options);
  },

  symbolDecode(options: { symbolText: string; password: string; fingerprint: string }): Promise<{ text: string }> {
    return ipcRenderer.invoke('symbol-decode', options);
  },

  symbolEncodeFile(options: { filePath: string; password: string; fingerprint: string; level?: string }): Promise<{ symbolText: string; fileName: string; fileSize: number }> {
    return ipcRenderer.invoke('symbol-encode-file', options);
  },

  symbolDecodeFile(options: { symbolText: string; password: string; fingerprint: string; outputPath: string }): Promise<{ fileName: string; fileSize: number; savedTo: string }> {
    return ipcRenderer.invoke('symbol-decode-file', options);
  },

  readTextFile(filePath: string): Promise<{ content: string }> {
    return ipcRenderer.invoke('read-text-file', filePath);
  },

  writeTextFile(options: { path: string; content: string }): Promise<{ success: boolean }> {
    return ipcRenderer.invoke('write-text-file', options);
  },

  // ─── File Operations ──────────────────────────────────────────────

  analyzeFile(filePath: string): Promise<FileAnalysis> {
    return ipcRenderer.invoke('file-analyze', filePath);
  },

  openFileDialog(options?: OpenDialogOptions): Promise<string | null> {
    return ipcRenderer.invoke('open-file-dialog', options);
  },

  saveFileDialog(options?: SaveDialogOptions): Promise<string | null> {
    return ipcRenderer.invoke('save-file-dialog', options);
  },

  // ─── Integrity Verification ───────────────────────────────────────

  checkIntegrity(filePath: string): Promise<IntegrityResult> {
    return ipcRenderer.invoke('check-integrity', filePath);
  },

  // ─── Clipboard ────────────────────────────────────────────────────

  clipboardWrite(text: string): Promise<void> {
    return ipcRenderer.invoke('clipboard-write', text);
  },

  clipboardClear(): Promise<void> {
    return ipcRenderer.invoke('clipboard-clear');
  },

  // ─── Window Controls (fire-and-forget) ────────────────────────────

  windowMinimize(): void {
    ipcRenderer.send('window-minimize');
  },

  windowMaximize(): void {
    ipcRenderer.send('window-maximize');
  },

  windowClose(): void {
    ipcRenderer.send('window-close');
  },

  // ─── Progress Events (main → renderer) ────────────────────────────

  onProgress(callback: (progress: ProgressEvent) => void): () => void {
    const handler = (_event: Electron.IpcRendererEvent, progress: ProgressEvent) => {
      callback(progress);
    };
    ipcRenderer.on('progress', handler);

    // Return an unsubscribe function so the caller can clean up
    return () => {
      ipcRenderer.removeListener('progress', handler);
    };
  },
};

// Expose the API on window.guardCrypt — the only bridge between
// the sandboxed renderer and the privileged main process.
contextBridge.exposeInMainWorld('guardCrypt', api);
