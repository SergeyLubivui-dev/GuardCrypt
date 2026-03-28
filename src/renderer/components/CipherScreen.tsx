import React, { useState, useCallback } from 'react';
import {
  Fingerprint,
  Hexagon,
  ScanLine,
  Copy,
  Check,
  AlertTriangle,
  Trash2,
  Shield,
  ShieldAlert,
  ShieldOff,
  Shuffle,
  FileText,
  File,
  Download,
  Upload,
  FolderOpen,
  Lock,
  HardDrive,
} from 'lucide-react';
import DropZone from './DropZone';
import ProgressBar from './ProgressBar';
import PasswordInput from './PasswordInput';
import { useClipboard } from '../hooks/useClipboard';
import { useLanguage } from '../i18n/LanguageContext';

type CipherMode = 'encode' | 'decode';
type CipherLevel = 'standard' | 'hardened' | 'paranoid';

interface CipherScreenProps {
  onStatusChange: (message: string, type: 'info' | 'success' | 'error' | 'idle') => void;
}

const CipherScreen: React.FC<CipherScreenProps> = ({ onStatusChange }) => {
  const { t, language } = useLanguage();
  const [mode, setMode] = useState<CipherMode>('encode');

  const labels = language === 'ru' ? {
    title: 'Шифр',
    subtitle: 'Символьное шифрование с отпечатком',
    encode: 'Зашифровать',
    decode: 'Расшифровать',
    message: 'Сообщение',
    messagePlaceholder: 'Введите текст для шифрования...',
    password: 'Пароль',
    passwordPlaceholder: 'Введите пароль...',
    fingerprint: 'Отпечаток',
    fingerprintPlaceholder: 'Введите секретный отпечаток...',
    protection: 'Уровень защиты',
    standard: 'Стандартный',
    hardened: 'Усиленный',
    paranoid: 'Параноидальный',
    standardDesc: 'AES-256 · Быстро',
    hardenedDesc: 'Двойное шифрование · Смешанные символы',
    paranoidDesc: 'Тройное шифрование · Инъекция шума',
    generateBtn: 'Зашифровать',
    generating: 'Шифрую...',
    decryptBtn: 'Расшифровать',
    decrypting: 'Расшифровываю...',
    result: 'Зашифрованная строка',
    decryptedResult: 'Расшифрованное сообщение',
    copyHint: 'Скопируйте строку — она работает через copy-paste, мессенджеры, скриншоты.',
    copied: 'Скопировано!',
    copyBtn: 'Копировать',
    pasteHere: 'Вставьте зашифрованную строку',
    pastePlaceholder: 'ᚠᚱᚢ⠁⠂⠃...ᚢᚱᚠ',
    error: 'Ошибка',
    clear: 'Очистить',
    inputText: 'Текст',
    inputFile: 'Файл',
    dropFile: 'Перетащите файл сюда',
    saveTxt: 'Сохранить .txt',
    savedAs: 'Сохранено',
    fileSelected: 'Файл выбран',
    decodeText: 'Текст',
    decodeFile: 'Файл (из .txt)',
    dropTxt: 'Перетащите .txt файл с шифром',
    saveDecoded: 'Сохранить файл',
    fileSaved: 'Файл сохранён',
    encryptFolder: 'Папка',
    selectFolder: 'Выбрать папку',
    folderSelected: 'Папка выбрана',
    filesCount: 'файлов',
    totalSize: 'общий размер',
    selectOutputDir: 'Выбрать папку для сохранения',
    folderDecrypted: 'Папка расшифрована',
    folderSavedTo: 'Сохранено в',
    folderWarning: 'Папка слишком большая для символьного шифрования',
    gcryptMode: 'Бинарный режим (.gcrypt)',
    gcryptModeDesc: 'Файлы/папки > 5 МБ шифруются в бинарный .gcrypt файл',
    gcryptSaved: 'Сохранено в .gcrypt',
    gcryptOriginalSize: 'Исходный размер',
    gcryptCompressedSize: 'Размер .gcrypt',
    gcryptDecrypted: 'Расшифровано',
    dropGcrypt: 'Перетащите .gcrypt или .txt файл',
    autoModeSymbol: 'Символьный режим (< 5 МБ)',
    autoModeBinary: 'Бинарный режим (.gcrypt)',
  } : {
    title: 'Cipher',
    subtitle: 'Symbol encryption with fingerprint',
    encode: 'Encode',
    decode: 'Decode',
    message: 'Message',
    messagePlaceholder: 'Enter text to encrypt...',
    password: 'Password',
    passwordPlaceholder: 'Enter password...',
    fingerprint: 'Fingerprint',
    fingerprintPlaceholder: 'Enter secret fingerprint...',
    protection: 'Protection Level',
    standard: 'Standard',
    hardened: 'Hardened',
    paranoid: 'Paranoid',
    standardDesc: 'AES-256 · Fast',
    hardenedDesc: 'Double encryption · Mixed symbols',
    paranoidDesc: 'Triple encryption · Noise injection',
    generateBtn: 'Encrypt',
    generating: 'Encrypting...',
    decryptBtn: 'Decrypt',
    decrypting: 'Decrypting...',
    result: 'Encrypted string',
    decryptedResult: 'Decrypted message',
    copyHint: 'Copy this string — it works via copy-paste, messengers, screenshots.',
    copied: 'Copied!',
    copyBtn: 'Copy',
    pasteHere: 'Paste encrypted string',
    pastePlaceholder: 'ᚠᚱᚢ⠁⠂⠃...ᚢᚱᚠ',
    error: 'Error',
    clear: 'Clear',
    inputText: 'Text',
    inputFile: 'File',
    dropFile: 'Drop file here',
    saveTxt: 'Save .txt',
    savedAs: 'Saved',
    fileSelected: 'File selected',
    decodeText: 'Text',
    decodeFile: 'File (from .txt)',
    dropTxt: 'Drop .txt cipher file',
    saveDecoded: 'Save file',
    fileSaved: 'File saved',
    encryptFolder: 'Folder',
    selectFolder: 'Select folder',
    folderSelected: 'Folder selected',
    filesCount: 'files',
    totalSize: 'total size',
    selectOutputDir: 'Select output folder',
    folderDecrypted: 'Folder decrypted',
    folderSavedTo: 'Saved to',
    folderWarning: 'Folder is too large for symbol encryption',
    gcryptMode: 'Binary mode (.gcrypt)',
    gcryptModeDesc: 'Files/folders > 5 MB are encrypted to a binary .gcrypt file',
    gcryptSaved: 'Saved as .gcrypt',
    gcryptOriginalSize: 'Original size',
    gcryptCompressedSize: '.gcrypt size',
    gcryptDecrypted: 'Decrypted',
    dropGcrypt: 'Drop .gcrypt or .txt file',
    autoModeSymbol: 'Symbol mode (< 5 MB)',
    autoModeBinary: 'Binary mode (.gcrypt)',
  };

  return (
    <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 sm:space-y-5">
      <div>
        <h1 className="text-lg sm:text-xl font-semibold text-text-primary flex items-center gap-2">
          <Fingerprint className="w-5 h-5 text-accent-primary" />
          {labels.title}
        </h1>
        <p className="text-sm text-text-secondary mt-1">{labels.subtitle}</p>
      </div>

      {/* Mode toggle */}
      <div className="flex items-center gap-1 bg-bg-card rounded-xl p-1 w-fit">
        <button onClick={() => setMode('encode')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition-colors duration-150
            ${mode === 'encode' ? 'bg-accent-primary/10 text-accent-primary' : 'text-text-secondary hover:text-text-primary'}`}>
          <Hexagon className="w-3.5 h-3.5" />
          {labels.encode}
        </button>
        <button onClick={() => setMode('decode')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition-colors duration-150
            ${mode === 'decode' ? 'bg-accent-primary/10 text-accent-primary' : 'text-text-secondary hover:text-text-primary'}`}>
          <ScanLine className="w-3.5 h-3.5" />
          {labels.decode}
        </button>
      </div>

      {mode === 'encode' ? (
        <EncodePanel labels={labels} onStatusChange={onStatusChange} />
      ) : (
        <DecodePanel labels={labels} onStatusChange={onStatusChange} />
      )}
    </div>
  );
};

/* ---- Encode Panel ---- */

interface PanelProps {
  labels: Record<string, string>;
  onStatusChange: (message: string, type: 'info' | 'success' | 'error' | 'idle') => void;
}

type InputMode = 'text' | 'file' | 'folder';

const SIZE_LIMIT = 5 * 1024 * 1024; // 5 MB threshold for symbol vs gcrypt

const EncodePanel: React.FC<PanelProps> = ({ labels, onStatusChange }) => {
  const [inputMode, setInputMode] = useState<InputMode>('text');
  const [message, setMessage] = useState('');
  const [filePath, setFilePath] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<number>(0);
  const [folderPath, setFolderPath] = useState<string | null>(null);
  const [folderInfo, setFolderInfo] = useState<{ fileCount: number; totalSize: number } | null>(null);
  const [password, setPassword] = useState('');
  const [fingerprint, setFingerprint] = useState('');
  const [level, setLevel] = useState<CipherLevel>('standard');
  const [result, setResult] = useState<string | null>(null);
  const [resultFileName, setResultFileName] = useState<string | null>(null);
  const [gcryptResult, setGcryptResult] = useState<{ outputPath: string; size: number; originalSize: number } | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { copy } = useClipboard(30000);

  const hasInput = inputMode === 'text' ? message.length > 0 : inputMode === 'file' ? !!filePath : !!folderPath;
  const canGo = hasInput && password.length > 0 && fingerprint.length > 0 && !isWorking;

  const handleSelectFolder = useCallback(async () => {
    const selected = await window.guardCrypt.openFolderDialog();
    if (selected) {
      setFolderPath(selected);
      setFolderInfo(null);
      setResult(null);
      setGcryptResult(null);
      setError(null);
    }
  }, []);

  const handleEncode = useCallback(async () => {
    if (!canGo) return;
    setIsWorking(true);
    setError(null);
    setResult(null);
    setResultFileName(null);
    setGcryptResult(null);
    setProgress(0);
    setProgressLabel(labels.generating);
    // Listen for progress from main process
    const unsub = window.guardCrypt.onProgress((p: any) => {
      const pct = typeof p === 'number' ? p : p?.percent ?? 0;
      setProgress(pct);
    });
    try {
      if (inputMode === 'folder' && folderPath) {
        // Try symbol encoding first, fall back to .gcrypt for large folders
        try {
          const res = await window.guardCrypt.symbolEncodeFolder({ folderPath, password, fingerprint, level });
          setResult(res.symbolText);
          setResultFileName(res.folderName);
          setFolderInfo({ fileCount: res.fileCount, totalSize: res.totalSize });
          onStatusChange(labels.result, 'success');
        } catch {
          // Too large for symbol — switch to binary .gcrypt
          const folderName = folderPath.split(/[\\/]/).pop() || 'folder';
          const ts = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 16);
          const defaultName = `${folderName}_${ts}.gcrypt`;
          const savePath = await window.guardCrypt.saveFileDialog({
            defaultPath: defaultName,
            filters: [{ name: 'GCrypt', extensions: ['gcrypt'] }],
          });
          if (!savePath) { setIsWorking(false); return; }
          const res = await window.guardCrypt.gcryptEncryptFolder({ folderPath, password, fingerprint, level, outputPath: savePath });
          setGcryptResult({ outputPath: res.outputPath, size: res.size, originalSize: res.originalSize });
          setResultFileName(res.folderName);
          setFolderInfo({ fileCount: res.fileCount, totalSize: res.originalSize });
          onStatusChange(`${labels.gcryptSaved}\n${res.outputPath}`, 'success');
        }
      } else if (inputMode === 'file' && filePath) {
        // Try symbol first, fall back to .gcrypt for large files
        try {
          const res = await window.guardCrypt.symbolEncodeFile({ filePath, password, fingerprint, level });
          setResult(res.symbolText);
          setResultFileName(res.fileName);
          onStatusChange(labels.result, 'success');
        } catch {
          // Too large — switch to binary .gcrypt
          const fileName = filePath.split(/[\\/]/).pop() || 'file';
          const baseName = fileName.replace(/\.[^.]+$/, '');
          const ts = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 16);
          const defaultName = `${baseName}_${ts}.gcrypt`;
          const savePath = await window.guardCrypt.saveFileDialog({
            defaultPath: defaultName,
            filters: [{ name: 'GCrypt', extensions: ['gcrypt'] }],
          });
          if (!savePath) { setIsWorking(false); return; }
          const res = await window.guardCrypt.gcryptEncryptFile({ filePath, password, fingerprint, level, outputPath: savePath });
          setGcryptResult({ outputPath: res.outputPath, size: res.size, originalSize: res.originalSize });
          setResultFileName(fileName);
          onStatusChange(`${labels.gcryptSaved}\n${res.outputPath}`, 'success');
        }
      } else {
        const res = await window.guardCrypt.symbolEncode({ text: message, password, fingerprint, level });
        setResult(res.symbolText);
        onStatusChange(labels.result, 'success');
      }
    } catch (err: any) {
      setError(err?.message || labels.error);
      onStatusChange(labels.error, 'error');
    } finally {
      if (typeof unsub === 'function') unsub();
      setProgress(100);
      setTimeout(() => setIsWorking(false), 300);
    }
  }, [canGo, inputMode, message, filePath, fileSize, folderPath, folderInfo, password, fingerprint, level, onStatusChange, labels]);

  const handleCopy = useCallback(() => {
    if (result) { copy(result); setCopied(true); setTimeout(() => setCopied(false), 2000); }
  }, [result, copy]);

  const levelData = [
    { id: 'standard' as CipherLevel, label: labels.standard, desc: labels.standardDesc, icon: Shield, color: 'text-green-500', border: 'border-green-500', bg: 'bg-green-500/10' },
    { id: 'hardened' as CipherLevel, label: labels.hardened, desc: labels.hardenedDesc, icon: ShieldAlert, color: 'text-amber-500', border: 'border-amber-500', bg: 'bg-amber-500/10' },
    { id: 'paranoid' as CipherLevel, label: labels.paranoid, desc: labels.paranoidDesc, icon: ShieldOff, color: 'text-red-500', border: 'border-red-500', bg: 'bg-red-500/10' },
  ];

  const handleSaveTxt = useCallback(async () => {
    if (!result) return;
    const now = new Date();
    const ts = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}_${String(now.getHours()).padStart(2,'0')}-${String(now.getMinutes()).padStart(2,'0')}`;
    const defaultName = resultFileName ? `${resultFileName}_${ts}.cipher.txt` : `cipher_${ts}.txt`;
    const savePath = await window.guardCrypt.saveFileDialog({ defaultPath: defaultName, filters: [{ name: 'Text', extensions: ['txt'] }] });
    if (!savePath) return;
    try {
      await (window.guardCrypt as any).writeTextFile({ path: savePath, content: result });
      onStatusChange(labels.savedAs, 'success');
    } catch (err: any) {
      onStatusChange(err?.message || labels.error, 'error');
    }
  }, [result, resultFileName, onStatusChange, labels]);

  return (
    <div className="space-y-5">
      {/* Input mode toggle */}
      <div className="flex items-center gap-1 bg-bg-card rounded-xl p-1 w-fit">
        <button onClick={() => { setInputMode('text'); setResult(null); }}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors duration-150
            ${inputMode === 'text' ? 'bg-accent-primary/10 text-accent-primary' : 'text-text-secondary hover:text-text-primary'}`}>
          <FileText className="w-3.5 h-3.5" />{labels.inputText}
        </button>
        <button onClick={() => { setInputMode('file'); setResult(null); }}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors duration-150
            ${inputMode === 'file' ? 'bg-accent-primary/10 text-accent-primary' : 'text-text-secondary hover:text-text-primary'}`}>
          <File className="w-3.5 h-3.5" />{labels.inputFile}
        </button>
        <button onClick={() => { setInputMode('folder'); setResult(null); }}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors duration-150
            ${inputMode === 'folder' ? 'bg-accent-primary/10 text-accent-primary' : 'text-text-secondary hover:text-text-primary'}`}>
          <FolderOpen className="w-3.5 h-3.5" />{labels.encryptFolder}
        </button>
      </div>

      {/* Input area */}
      {inputMode === 'text' ? (
        <section className="space-y-2">
          <label className="block text-xs text-text-secondary uppercase tracking-wider">{labels.message}</label>
          <textarea value={message} onChange={(e) => { setMessage(e.target.value); setResult(null); }}
            placeholder={labels.messagePlaceholder}
            className="w-full bg-bg-input border-0 rounded-xl px-4 py-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none resize-none h-24"
            spellCheck={false} />
        </section>
      ) : inputMode === 'file' ? (
        <section className="space-y-2">
          <label className="block text-xs text-text-secondary uppercase tracking-wider">{labels.inputFile}</label>
          <DropZone onFileDrop={async (fp) => {
              setFilePath(fp); setResult(null); setGcryptResult(null);
              try { const info = await window.guardCrypt.analyzeFile(fp); setFileSize(info.size); } catch { setFileSize(0); }
            }}
            label={labels.dropFile} filePath={filePath}
            onClear={() => { setFilePath(null); setFileSize(0); setResult(null); setGcryptResult(null); }} />
          {filePath && (
            <div className="flex items-center gap-2 text-xs text-text-secondary">
              <File className="w-3 h-3" />
              <span className="truncate">{filePath.split(/[\\/]/).pop()}</span>
              {fileSize > 0 && (
                <span className={`ml-1 px-2 py-0.5 rounded text-[10px] font-medium ${fileSize >= SIZE_LIMIT ? 'bg-amber-500/10 text-amber-500' : 'bg-green-500/10 text-green-500'}`}>
                  {fileSize >= SIZE_LIMIT ? labels.autoModeBinary : labels.autoModeSymbol}
                </span>
              )}
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-2">
          <label className="block text-xs text-text-secondary uppercase tracking-wider">{labels.encryptFolder}</label>
          <button onClick={handleSelectFolder}
            className={`w-full p-6 rounded-xl border-2 transition-all duration-200 cursor-pointer flex flex-col items-center gap-2
              ${folderPath
                ? 'border-[var(--border-subtle)] border-solid bg-bg-card'
                : 'border-[var(--border-subtle)] border-dashed hover:border-accent-secondary/40'}`}>
            {folderPath ? (
              <div className="flex items-center gap-3 w-full">
                <FolderOpen className="w-5 h-5 text-status-success shrink-0" />
                <div className="min-w-0 flex-1 text-left">
                  <p className="text-sm text-text-primary truncate">{folderPath.split(/[\\/]/).pop()}</p>
                  <p className="text-xs text-text-muted truncate">{folderPath}</p>
                </div>
                <button onClick={(e) => { e.stopPropagation(); setFolderPath(null); setFolderInfo(null); setResult(null); }}
                  className="text-text-muted hover:text-status-error transition-colors duration-200 shrink-0">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-bg-input">
                  <FolderOpen className="w-5 h-5 text-text-muted" />
                </div>
                <span className="text-sm text-text-muted">{labels.selectFolder}</span>
              </>
            )}
          </button>
          {folderInfo && (
            <div className="flex items-center gap-3 text-xs text-text-secondary flex-wrap">
              <span>{folderInfo.fileCount} {labels.filesCount}</span>
              <span className="text-text-muted">|</span>
              <span>{labels.totalSize}: {folderInfo.totalSize < 1024 ? folderInfo.totalSize + ' B' : folderInfo.totalSize < 1024 * 1024 ? (folderInfo.totalSize / 1024).toFixed(1) + ' KB' : (folderInfo.totalSize / (1024 * 1024)).toFixed(1) + ' MB'}</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${folderInfo.totalSize >= SIZE_LIMIT ? 'bg-amber-500/10 text-amber-500' : 'bg-green-500/10 text-green-500'}`}>
                {folderInfo.totalSize >= SIZE_LIMIT ? labels.autoModeBinary : labels.autoModeSymbol}
              </span>
            </div>
          )}
        </section>
      )}

      <section className="space-y-2">
        <label className="block text-xs text-text-secondary uppercase tracking-wider">{labels.password}</label>
        <div onKeyDown={(e) => { if (e.key === 'Enter' && canGo) handleEncode(); }}>
          <PasswordInput value={password} onChange={(v) => { setPassword(v); setResult(null); }} placeholder={labels.passwordPlaceholder} />
        </div>
      </section>

      <section className="space-y-2">
        <label className="block text-xs text-text-secondary uppercase tracking-wider">{labels.fingerprint}</label>
        <div className="relative">
          <input type="text" value={fingerprint} onChange={(e) => { setFingerprint(e.target.value); setResult(null); }}
            placeholder={labels.fingerprintPlaceholder}
            className="w-full bg-bg-input border-0 rounded-xl px-4 py-3 pr-10 text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
            autoComplete="off" spellCheck={false}
            onKeyDown={(e) => { if (e.key === 'Enter' && canGo) handleEncode(); }} />
          <button type="button" tabIndex={-1} title="Generate random"
            onClick={() => { const a = new Uint8Array(16); crypto.getRandomValues(a); setFingerprint(Array.from(a, b => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[b % 62]).join('')); setResult(null); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-accent-primary transition-colors duration-200">
            <Shuffle className="w-4 h-4" />
          </button>
        </div>
      </section>

      <section className="space-y-2">
        <label className="block text-xs text-text-secondary uppercase tracking-wider">{labels.protection}</label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {levelData.map((l) => {
            const active = level === l.id;
            const Icon = l.icon;
            return (
              <button key={l.id} onClick={() => setLevel(l.id)}
                className={`p-3 rounded-xl border text-left transition-all duration-200
                  ${active ? `${l.bg} ${l.border}` : 'bg-bg-card border-[var(--border-subtle)]'}`}>
                <div className="flex items-center gap-2 mb-1">
                  <Icon className={`w-4 h-4 ${active ? l.color : 'text-text-muted'}`} />
                  <span className={`text-xs font-medium ${active ? l.color : 'text-text-secondary'}`}>{l.label}</span>
                </div>
                <p className="text-[11px] text-text-muted">{l.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      <ProgressBar progress={progress} active={isWorking} label={progressLabel} />

      {!isWorking && (
        <button onClick={handleEncode} disabled={!canGo}
          className={`w-full py-3 rounded-xl font-semibold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all duration-200
            ${canGo ? 'bg-accent-primary text-white hover:opacity-90 cursor-pointer' : 'bg-white/5 text-text-muted cursor-not-allowed'}`}>
          <Hexagon className="w-4 h-4" />
          {labels.generateBtn}
        </button>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-status-error/5 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-status-error shrink-0" />
          <span className="text-xs text-status-error">{error}</span>
        </div>
      )}

      {result && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-status-success" />
            <span className="text-sm text-status-success">{labels.result}</span>
          </div>
          <div className="p-4 rounded-xl bg-bg-card max-h-48 overflow-y-auto select-all cursor-text">
            <p className="text-lg text-text-primary break-all leading-relaxed tracking-wider" style={{ userSelect: 'text', lineHeight: '1.8' }}>
              {result}
            </p>
          </div>
          <p className="text-xs text-text-muted">{labels.copyHint}</p>
          <div className="flex items-center gap-2">
            <button onClick={handleCopy}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent-secondary/10 text-accent-secondary text-xs hover:bg-accent-secondary/20 transition-colors duration-200">
              {copied ? <><Check className="w-3 h-3" />{labels.copied}</> : <><Copy className="w-3 h-3" />{labels.copyBtn}</>}
            </button>
            <button onClick={handleSaveTxt}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent-secondary/10 text-accent-secondary text-xs hover:bg-accent-secondary/20 transition-colors duration-200">
              <Download className="w-3 h-3" />{labels.saveTxt}
            </button>
          </div>
        </div>
      )}

      {gcryptResult && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-status-success" />
            <span className="text-sm text-status-success">{labels.gcryptSaved}</span>
          </div>
          <div className="p-4 rounded-xl bg-bg-card space-y-2">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-accent-primary" />
              <span className="text-sm text-text-primary font-medium truncate">{gcryptResult.outputPath.split(/[\\/]/).pop()}</span>
            </div>
            <p className="text-xs text-text-muted truncate">{gcryptResult.outputPath}</p>
            <div className="flex items-center gap-4 text-xs text-text-secondary">
              <span>{labels.gcryptOriginalSize}: {gcryptResult.originalSize < 1024 * 1024 ? (gcryptResult.originalSize / 1024).toFixed(1) + ' KB' : (gcryptResult.originalSize / (1024 * 1024)).toFixed(1) + ' MB'}</span>
              <span>{labels.gcryptCompressedSize}: {gcryptResult.size < 1024 * 1024 ? (gcryptResult.size / 1024).toFixed(1) + ' KB' : (gcryptResult.size / (1024 * 1024)).toFixed(1) + ' MB'}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---- Decode Panel ---- */

type DecodeMode = 'text' | 'file' | 'folder';

const DecodePanel: React.FC<PanelProps> = ({ labels, onStatusChange }) => {
  const [decodeMode, setDecodeMode] = useState<DecodeMode>('text');
  const [symbolInput, setSymbolInput] = useState('');
  const [txtFilePath, setTxtFilePath] = useState<string | null>(null);
  const [folderTxtFilePath, setFolderTxtFilePath] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [fingerprint, setFingerprint] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [isFileResult, setIsFileResult] = useState(false);
  const [folderResult, setFolderResult] = useState<{ folderName: string; fileCount: number; outputPath: string } | null>(null);
  const [gcryptDecryptResult, setGcryptDecryptResult] = useState<{ type: 'file' | 'folder'; name: string; outputPath: string; size?: number; fileCount?: number } | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { copy, timeLeft, clear: clearClipboard } = useClipboard(30000);

  const hasInput = decodeMode === 'text' ? symbolInput.length > 0 : decodeMode === 'file' ? !!txtFilePath : !!folderTxtFilePath;
  const canGo = hasInput && password.length > 0 && fingerprint.length > 0 && !isWorking;

  // Load .txt file content into symbolInput
  const handleTxtDrop = useCallback(async (fp: string) => {
    setTxtFilePath(fp);
    setError(null);
    setResult(null);
    // Read the .txt file via openFileDialog workaround — we need to read it
    // Actually the symbolInput is filled from the file on decode, not here
  }, []);

  const handleFolderTxtDrop = useCallback(async (fp: string) => {
    setFolderTxtFilePath(fp);
    setError(null);
    setResult(null);
    setFolderResult(null);
  }, []);

  // Helper: detect if a file path is a .gcrypt file
  const isGcryptFile = (fp: string) => fp.toLowerCase().endsWith('.gcrypt');

  const handleDecode = useCallback(async () => {
    if (!canGo) return;
    setIsWorking(true);
    setError(null);
    setResult(null);
    setIsFileResult(false);
    setFolderResult(null);
    setGcryptDecryptResult(null);
    setProgress(0);
    setProgressLabel(labels.decrypting);
    const unsub = window.guardCrypt.onProgress((p: any) => {
      const pct = typeof p === 'number' ? p : p?.percent ?? 0;
      setProgress(pct);
    });

    try {
      // Check for .gcrypt file in file or folder decode mode
      const currentFilePath = decodeMode === 'file' ? txtFilePath : decodeMode === 'folder' ? folderTxtFilePath : null;
      if (currentFilePath && isGcryptFile(currentFilePath)) {
        // .gcrypt file decryption path
        if (true) {
          // For file type: ask save location; for folder type: ask output dir
          // We don't know the type yet, so decrypt first with temp handling
          const gcryptRes = await window.guardCrypt.gcryptDecrypt({
            filePath: currentFilePath,
            password,
            fingerprint,
          });

          if (gcryptRes.type === 'file') {
            // Ask where to save
            const ext = gcryptRes.name.includes('.') ? '.' + gcryptRes.name.split('.').pop() : '';
            const savePath = await window.guardCrypt.saveFileDialog({
              defaultPath: gcryptRes.name,
              filters: ext ? [{ name: `${ext.replace('.','').toUpperCase()} files`, extensions: [ext.replace('.', '')] }, { name: 'All files', extensions: ['*'] }] : [{ name: 'All files', extensions: ['*'] }],
            });
            if (savePath) {
              // Re-decrypt to the chosen path
              const finalRes = await window.guardCrypt.gcryptDecrypt({
                filePath: currentFilePath,
                password,
                fingerprint,
                outputPath: savePath,
              });
              setGcryptDecryptResult(finalRes);
              onStatusChange(labels.gcryptDecrypted, 'success');
            }
          } else {
            // Folder: already extracted to a temp location, show the result
            setGcryptDecryptResult(gcryptRes);
            onStatusChange(labels.gcryptDecrypted, 'success');
          }
        }
        setIsWorking(false);
        return;
      }

      // Folder decode mode (symbol encoded)
      if (decodeMode === 'folder' && folderTxtFilePath) {
        const fileContent = await window.guardCrypt.readTextFile(folderTxtFilePath);
        const textToDecode = fileContent.content;

        // Ask for output directory
        const outputDir = await window.guardCrypt.selectOutputFolder();
        if (!outputDir) {
          setIsWorking(false);
          return;
        }

        const res = await window.guardCrypt.symbolDecodeFolder({
          symbolText: textToDecode,
          password,
          fingerprint,
          outputDir,
        });
        setFolderResult(res);
        onStatusChange(labels.folderDecrypted, 'success');
        setIsWorking(false);
        return;
      }

      let textToDecode = symbolInput;

      // If in file mode, read the .txt file first
      if (decodeMode === 'file' && txtFilePath) {
        const fileContent = await window.guardCrypt.readTextFile(txtFilePath);
        textToDecode = fileContent.content;
      }

      const res = await window.guardCrypt.symbolDecode({ symbolText: textToDecode, password, fingerprint });

      // Check if result is a folder
      if (res.text.startsWith('FOLDER:')) {
        // Ask for output directory
        const outputDir = await window.guardCrypt.selectOutputFolder();
        if (!outputDir) {
          setIsWorking(false);
          return;
        }

        const folderRes = await window.guardCrypt.symbolDecodeFolder({
          symbolText: textToDecode,
          password,
          fingerprint,
          outputDir,
        });
        setFolderResult(folderRes);
        onStatusChange(labels.folderDecrypted, 'success');
      } else if (res.text.startsWith('FILE:')) {
        // First pass — get file metadata (name)
        const meta = await window.guardCrypt.symbolDecodeFile({ symbolText: textToDecode, password, fingerprint });
        const now = new Date();
        const ts = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}_${String(now.getHours()).padStart(2,'0')}-${String(now.getMinutes()).padStart(2,'0')}`;
        const ext = meta.fileName.includes('.') ? '.' + meta.fileName.split('.').pop() : '';
        const baseName = meta.fileName.replace(/\.[^.]+$/, '');
        const defaultName = `${baseName}_${ts}${ext}`;

        const savePath = await window.guardCrypt.saveFileDialog({
          defaultPath: defaultName,
          filters: ext ? [{ name: `${ext.replace('.','').toUpperCase()} files`, extensions: [ext.replace('.', '')] }, { name: 'All files', extensions: ['*'] }] : undefined,
        });
        if (savePath) {
          await window.guardCrypt.symbolDecodeFile({ symbolText: textToDecode, password, fingerprint, outputPath: savePath });
          setResult(`${labels.fileSaved}: ${savePath}`);
          setIsFileResult(true);
          onStatusChange(labels.fileSaved, 'success');
        }
      } else {
        setResult(res.text);
        onStatusChange(labels.decryptedResult, 'success');
      }
    } catch (err: any) {
      setError(err?.message || labels.error);
      onStatusChange(labels.error, 'error');
    } finally {
      if (typeof unsub === 'function') unsub();
      setProgress(100);
      setTimeout(() => setIsWorking(false), 300);
    }
  }, [canGo, decodeMode, symbolInput, txtFilePath, folderTxtFilePath, password, fingerprint, onStatusChange, labels]);

  const handleCopy = useCallback(() => {
    if (result) { copy(result); setCopied(true); setTimeout(() => setCopied(false), 2000); }
  }, [result, copy]);

  return (
    <div className="space-y-5">
      {/* Decode mode toggle */}
      <div className="flex items-center gap-1 bg-bg-card rounded-xl p-1 w-fit">
        <button onClick={() => { setDecodeMode('text'); setResult(null); setError(null); setFolderResult(null); }}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors duration-150
            ${decodeMode === 'text' ? 'bg-accent-primary/10 text-accent-primary' : 'text-text-secondary hover:text-text-primary'}`}>
          <FileText className="w-3.5 h-3.5" />{labels.decodeText}
        </button>
        <button onClick={() => { setDecodeMode('file'); setResult(null); setError(null); setFolderResult(null); }}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors duration-150
            ${decodeMode === 'file' ? 'bg-accent-primary/10 text-accent-primary' : 'text-text-secondary hover:text-text-primary'}`}>
          <Upload className="w-3.5 h-3.5" />{labels.decodeFile}
        </button>
        <button onClick={() => { setDecodeMode('folder'); setResult(null); setError(null); setFolderResult(null); }}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors duration-150
            ${decodeMode === 'folder' ? 'bg-accent-primary/10 text-accent-primary' : 'text-text-secondary hover:text-text-primary'}`}>
          <FolderOpen className="w-3.5 h-3.5" />{labels.encryptFolder}
        </button>
      </div>

      {decodeMode === 'text' ? (
        <section className="space-y-2">
          <label className="block text-xs text-text-secondary uppercase tracking-wider">{labels.pasteHere}</label>
          <textarea value={symbolInput} onChange={(e) => { setSymbolInput(e.target.value); setError(null); setResult(null); }}
            placeholder={labels.pastePlaceholder}
            className="w-full bg-bg-input border-0 rounded-xl px-4 py-3 text-lg text-text-primary placeholder:text-text-muted focus:outline-none resize-none h-28 leading-relaxed tracking-wider"
            spellCheck={false} />
        </section>
      ) : decodeMode === 'file' ? (
        <section className="space-y-2">
          <label className="block text-xs text-text-secondary uppercase tracking-wider">{labels.decodeFile}</label>
          <DropZone onFileDrop={handleTxtDrop}
            accept={['.txt', '.gcrypt']} label={labels.dropGcrypt} filePath={txtFilePath}
            onClear={() => { setTxtFilePath(null); setResult(null); setError(null); setGcryptDecryptResult(null); }} />
          {txtFilePath && isGcryptFile(txtFilePath) && (
            <div className="flex items-center gap-2 text-xs">
              <Lock className="w-3 h-3 text-amber-500" />
              <span className="text-amber-500 font-medium">{labels.gcryptMode}</span>
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-2">
          <label className="block text-xs text-text-secondary uppercase tracking-wider">{labels.encryptFolder}</label>
          <DropZone onFileDrop={handleFolderTxtDrop}
            accept={['.txt', '.gcrypt']} label={labels.dropGcrypt} filePath={folderTxtFilePath}
            onClear={() => { setFolderTxtFilePath(null); setResult(null); setError(null); setFolderResult(null); setGcryptDecryptResult(null); }} />
          {folderTxtFilePath && isGcryptFile(folderTxtFilePath) && (
            <div className="flex items-center gap-2 text-xs">
              <Lock className="w-3 h-3 text-amber-500" />
              <span className="text-amber-500 font-medium">{labels.gcryptMode}</span>
            </div>
          )}
        </section>
      )}

      <section className="space-y-2">
        <label className="block text-xs text-text-secondary uppercase tracking-wider">{labels.password}</label>
        <div onKeyDown={(e) => { if (e.key === 'Enter' && canGo) handleDecode(); }}>
          <PasswordInput value={password} onChange={(v) => { setPassword(v); setError(null); setResult(null); }}
            placeholder={labels.passwordPlaceholder} showStrength={false} />
        </div>
      </section>

      <section className="space-y-2">
        <label className="block text-xs text-text-secondary uppercase tracking-wider">{labels.fingerprint}</label>
        <input type="text" value={fingerprint} onChange={(e) => { setFingerprint(e.target.value); setError(null); setResult(null); }}
          placeholder={labels.fingerprintPlaceholder}
          className="w-full bg-bg-input border-0 rounded-xl px-4 py-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
          autoComplete="off" spellCheck={false}
          onKeyDown={(e) => { if (e.key === 'Enter' && canGo) handleDecode(); }} />
      </section>

      <ProgressBar progress={progress} active={isWorking} label={progressLabel} />

      {!isWorking && (
        <button onClick={handleDecode} disabled={!canGo}
          className={`w-full py-3 rounded-xl font-semibold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all duration-200
            ${canGo ? 'bg-accent-primary text-white hover:opacity-90 cursor-pointer' : 'bg-white/5 text-text-muted cursor-not-allowed'}`}>
          <ScanLine className="w-4 h-4" />
          {labels.decryptBtn}
        </button>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-status-error/5 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-status-error shrink-0" />
          <span className="text-xs text-status-error">{error}</span>
        </div>
      )}

      {result !== null && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-status-success" />
              <span className="text-sm text-status-success">{labels.decryptedResult}</span>
            </div>
            {timeLeft !== null && (
              <span className="text-xs text-status-warning">{timeLeft}s</span>
            )}
          </div>
          <div className="p-4 rounded-xl bg-bg-card max-h-48 overflow-y-auto">
            <pre className="text-sm text-text-primary whitespace-pre-wrap break-words">{result}</pre>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleCopy}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent-secondary/10 text-accent-secondary text-xs hover:bg-accent-secondary/20 transition-colors duration-200">
              {copied ? <><Check className="w-3 h-3" />{labels.copied}</> : <><Copy className="w-3 h-3" />{labels.copyBtn}</>}
            </button>
            <button onClick={() => { setResult(null); clearClipboard(); setCopied(false); }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-status-error/10 text-status-error text-xs hover:bg-status-error/20 transition-colors duration-200">
              <Trash2 className="w-3 h-3" />{labels.clear}
            </button>
          </div>
        </div>
      )}

      {folderResult && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-status-success" />
            <span className="text-sm text-status-success">{labels.folderDecrypted}</span>
          </div>
          <div className="p-4 rounded-xl bg-bg-card space-y-2">
            <div className="flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-accent-primary" />
              <span className="text-sm text-text-primary font-medium">{folderResult.folderName}</span>
            </div>
            <p className="text-xs text-text-secondary">{folderResult.fileCount} {labels.filesCount}</p>
            <p className="text-xs text-text-muted">{labels.folderSavedTo}: {folderResult.outputPath}</p>
          </div>
          <button onClick={() => { setFolderResult(null); }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-status-error/10 text-status-error text-xs hover:bg-status-error/20 transition-colors duration-200">
            <Trash2 className="w-3 h-3" />{labels.clear}
          </button>
        </div>
      )}

      {gcryptDecryptResult && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-status-success" />
            <span className="text-sm text-status-success">{labels.gcryptDecrypted}</span>
          </div>
          <div className="p-4 rounded-xl bg-bg-card space-y-2">
            <div className="flex items-center gap-2">
              {gcryptDecryptResult.type === 'folder' ? (
                <FolderOpen className="w-4 h-4 text-accent-primary" />
              ) : (
                <File className="w-4 h-4 text-accent-primary" />
              )}
              <span className="text-sm text-text-primary font-medium">{gcryptDecryptResult.name}</span>
            </div>
            {gcryptDecryptResult.type === 'folder' && gcryptDecryptResult.fileCount != null && (
              <p className="text-xs text-text-secondary">{gcryptDecryptResult.fileCount} {labels.filesCount}</p>
            )}
            {gcryptDecryptResult.type === 'file' && gcryptDecryptResult.size != null && (
              <p className="text-xs text-text-secondary">{gcryptDecryptResult.size < 1024 * 1024 ? (gcryptDecryptResult.size / 1024).toFixed(1) + ' KB' : (gcryptDecryptResult.size / (1024 * 1024)).toFixed(1) + ' MB'}</p>
            )}
            <p className="text-xs text-text-muted">{labels.folderSavedTo}: {gcryptDecryptResult.outputPath}</p>
          </div>
          <button onClick={() => { setGcryptDecryptResult(null); }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-status-error/10 text-status-error text-xs hover:bg-status-error/20 transition-colors duration-200">
            <Trash2 className="w-3 h-3" />{labels.clear}
          </button>
        </div>
      )}
    </div>
  );
};

export default CipherScreen;
