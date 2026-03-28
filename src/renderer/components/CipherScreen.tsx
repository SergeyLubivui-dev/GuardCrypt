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
} from 'lucide-react';
import DropZone from './DropZone';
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

type InputMode = 'text' | 'file';

const EncodePanel: React.FC<PanelProps> = ({ labels, onStatusChange }) => {
  const [inputMode, setInputMode] = useState<InputMode>('text');
  const [message, setMessage] = useState('');
  const [filePath, setFilePath] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [fingerprint, setFingerprint] = useState('');
  const [level, setLevel] = useState<CipherLevel>('standard');
  const [result, setResult] = useState<string | null>(null);
  const [resultFileName, setResultFileName] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { copy } = useClipboard(30000);

  const hasInput = inputMode === 'text' ? message.length > 0 : !!filePath;
  const canGo = hasInput && password.length > 0 && fingerprint.length > 0 && !isWorking;

  const handleEncode = useCallback(async () => {
    if (!canGo) return;
    setIsWorking(true);
    setError(null);
    setResult(null);
    setResultFileName(null);
    try {
      if (inputMode === 'file' && filePath) {
        const res = await window.guardCrypt.symbolEncodeFile({ filePath, password, fingerprint, level });
        setResult(res.symbolText);
        setResultFileName(res.fileName);
        onStatusChange(labels.result, 'success');
      } else {
        const res = await window.guardCrypt.symbolEncode({ text: message, password, fingerprint, level });
        setResult(res.symbolText);
        onStatusChange(labels.result, 'success');
      }
    } catch (err: any) {
      setError(err?.message || labels.error);
      onStatusChange(labels.error, 'error');
    } finally {
      setIsWorking(false);
    }
  }, [canGo, inputMode, message, filePath, password, fingerprint, level, onStatusChange, labels]);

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
      ) : (
        <section className="space-y-2">
          <label className="block text-xs text-text-secondary uppercase tracking-wider">{labels.inputFile}</label>
          <DropZone onFileDrop={(fp) => { setFilePath(fp); setResult(null); }}
            label={labels.dropFile} filePath={filePath}
            onClear={() => { setFilePath(null); setResult(null); }} />
          {filePath && (
            <div className="flex items-center gap-2 text-xs text-text-secondary">
              <File className="w-3 h-3" />
              <span className="truncate">{filePath.split(/[\\/]/).pop()}</span>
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

      <button onClick={handleEncode} disabled={!canGo}
        className={`w-full py-3 rounded-xl font-semibold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all duration-200
          ${canGo ? 'bg-accent-primary text-white hover:opacity-90 cursor-pointer' : 'bg-white/5 text-text-muted cursor-not-allowed'}`}>
        <Hexagon className="w-4 h-4" />
        {isWorking ? labels.generating : labels.generateBtn}
      </button>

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
    </div>
  );
};

/* ---- Decode Panel ---- */

type DecodeMode = 'text' | 'file';

const DecodePanel: React.FC<PanelProps> = ({ labels, onStatusChange }) => {
  const [decodeMode, setDecodeMode] = useState<DecodeMode>('text');
  const [symbolInput, setSymbolInput] = useState('');
  const [txtFilePath, setTxtFilePath] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [fingerprint, setFingerprint] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [isFileResult, setIsFileResult] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { copy, timeLeft, clear: clearClipboard } = useClipboard(30000);

  const hasInput = decodeMode === 'text' ? symbolInput.length > 0 : !!txtFilePath;
  const canGo = hasInput && password.length > 0 && fingerprint.length > 0 && !isWorking;

  // Load .txt file content into symbolInput
  const handleTxtDrop = useCallback(async (fp: string) => {
    setTxtFilePath(fp);
    setError(null);
    setResult(null);
    // Read the .txt file via openFileDialog workaround — we need to read it
    // Actually the symbolInput is filled from the file on decode, not here
  }, []);

  const handleDecode = useCallback(async () => {
    if (!canGo) return;
    setIsWorking(true);
    setError(null);
    setResult(null);
    setIsFileResult(false);

    try {
      let textToDecode = symbolInput;

      // If in file mode, read the .txt file first
      if (decodeMode === 'file' && txtFilePath) {
        const fileContent = await (window.guardCrypt as any).readTextFile(txtFilePath);
        textToDecode = fileContent.content;
      }

      const res = await window.guardCrypt.symbolDecode({ symbolText: textToDecode, password, fingerprint });

      // Check if result is a file
      if (res.text.startsWith('FILE:')) {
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
      setIsWorking(false);
    }
  }, [canGo, decodeMode, symbolInput, txtFilePath, password, fingerprint, onStatusChange, labels]);

  const handleCopy = useCallback(() => {
    if (result) { copy(result); setCopied(true); setTimeout(() => setCopied(false), 2000); }
  }, [result, copy]);

  return (
    <div className="space-y-5">
      {/* Decode mode toggle */}
      <div className="flex items-center gap-1 bg-bg-card rounded-xl p-1 w-fit">
        <button onClick={() => { setDecodeMode('text'); setResult(null); setError(null); }}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors duration-150
            ${decodeMode === 'text' ? 'bg-accent-primary/10 text-accent-primary' : 'text-text-secondary hover:text-text-primary'}`}>
          <FileText className="w-3.5 h-3.5" />{labels.decodeText}
        </button>
        <button onClick={() => { setDecodeMode('file'); setResult(null); setError(null); }}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors duration-150
            ${decodeMode === 'file' ? 'bg-accent-primary/10 text-accent-primary' : 'text-text-secondary hover:text-text-primary'}`}>
          <Upload className="w-3.5 h-3.5" />{labels.decodeFile}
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
      ) : (
        <section className="space-y-2">
          <label className="block text-xs text-text-secondary uppercase tracking-wider">{labels.decodeFile}</label>
          <DropZone onFileDrop={handleTxtDrop}
            accept={['.txt']} label={labels.dropTxt} filePath={txtFilePath}
            onClear={() => { setTxtFilePath(null); setResult(null); setError(null); }} />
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

      <button onClick={handleDecode} disabled={!canGo}
        className={`w-full py-3 rounded-xl font-semibold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all duration-200
          ${canGo ? 'bg-accent-primary text-white hover:opacity-90 cursor-pointer' : 'bg-white/5 text-text-muted cursor-not-allowed'}`}>
        <ScanLine className="w-4 h-4" />
        {isWorking ? labels.decrypting : labels.decryptBtn}
      </button>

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
    </div>
  );
};

export default CipherScreen;
