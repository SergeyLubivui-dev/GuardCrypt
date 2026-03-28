import React, { useState, useCallback, useEffect } from 'react';
import {
  Unlock,
  Copy,
  Trash2,
  Download,
  Check,
  AlertTriangle,
  Timer,
  FileDown,
  Hexagon,
  QrCode,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react';
import DropZone from './DropZone';
import PasswordInput from './PasswordInput';
import ProgressBar from './ProgressBar';
import { useClipboard } from '../hooks/useClipboard';
import { useLanguage } from '../i18n/LanguageContext';

interface ExtractScreenProps {
  onStatusChange: (message: string, type: 'info' | 'success' | 'error' | 'idle') => void;
}

interface ExtractResult {
  type: 'text' | 'file';
  data: string;
  filename?: string;
}

type ExtractMode = 'auto' | 'stego' | 'qr' | 'glyph';

const isImageFile = (name: string) =>
  /\.(png|jpg|jpeg|bmp|gif|tiff|tif|webp)$/i.test(name);

const ExtractScreen: React.FC<ExtractScreenProps> = ({ onStatusChange }) => {
  const { t, language } = useLanguage();
  const [filePath, setFilePath] = useState<string | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [fingerprint, setFingerprint] = useState('');
  const [showFingerprint, setShowFingerprint] = useState(false);
  const [extractMode, setExtractMode] = useState<ExtractMode>('auto');
  const [symbolInput, setSymbolInput] = useState('');
  const [progress, setProgress] = useState(0);
  const [isExtracting, setIsExtracting] = useState(false);
  const [result, setResult] = useState<ExtractResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [detectedType, setDetectedType] = useState<string | null>(null);

  const { copy, timeLeft, clear: clearClipboard } = useClipboard(30000);

  const labels = language === 'ru' ? {
    description: 'Извлеките скрытое сообщение или файл',
    modeAuto: 'Авто',
    modeStego: 'Стего',
    modeQR: 'QR',
    modeGlyph: 'CryptoGlyph',
    fingerprint: 'Отпечаток',
    fingerprintPlaceholder: 'Введите секретный отпечаток...',
    detected: 'Обнаружен тип',
    tryingAll: 'Пробую все методы...',
    tryingStego: 'Извлекаю из стеганографии...',
    tryingQR: 'Сканирую QR-код...',
    tryingGlyph: 'Распознаю CryptoGlyph...',
    needFingerprint: 'Для CryptoGlyph нужен отпечаток',
    confidence: 'Уверенность',
    encryptedString: 'Зашифрованная строка',
    encryptedStringPlaceholder: 'Вставьте символьную строку...',
    orPasteSymbols: '— или вставьте символьную строку —',
    tryingSymbolDecode: 'Декодирую символьную строку...',
  } : {
    description: 'Reveal the hidden message or file',
    modeAuto: 'Auto',
    modeStego: 'Stego',
    modeQR: 'QR',
    modeGlyph: 'CryptoGlyph',
    fingerprint: 'Fingerprint',
    fingerprintPlaceholder: 'Enter secret fingerprint...',
    detected: 'Detected type',
    tryingAll: 'Trying all methods...',
    tryingStego: 'Extracting from steganography...',
    tryingQR: 'Scanning QR code...',
    tryingGlyph: 'Recognizing CryptoGlyph...',
    needFingerprint: 'CryptoGlyph requires a fingerprint',
    confidence: 'Confidence',
    encryptedString: 'Encrypted string',
    encryptedStringPlaceholder: 'Paste symbol string...',
    orPasteSymbols: '— or paste symbol string —',
    tryingSymbolDecode: 'Decoding symbol string...',
  };

  useEffect(() => {
    if (isExtracting) {
      window.guardCrypt?.onProgress((p: any) => {
        const pct = typeof p === 'number' ? p : p?.percent ?? 0;
        setProgress(pct);
      });
    }
  }, [isExtracting]);

  const handleFileDrop = useCallback((fp: string) => {
    setFilePath(fp);
    setFilePreviewUrl(isImageFile(fp) ? `file://${fp.replace(/\\/g, '/')}` : null);
    setResult(null);
    setError(null);
    setDetectedType(null);
  }, []);

  const clearFile = useCallback(() => {
    setFilePath(null);
    setFilePreviewUrl(null);
    setSymbolInput('');
    setResult(null);
    setError(null);
    setDetectedType(null);
  }, []);

  const needsFingerprint = extractMode === 'glyph' || extractMode === 'auto';
  const hasInput = extractMode === 'glyph'
    ? !!symbolInput.trim()
    : extractMode === 'auto'
      ? !!(filePath || symbolInput.trim())
      : !!filePath;
  const canExtract = hasInput && !!password && !isExtracting &&
    (extractMode === 'glyph' ? !!fingerprint : true) &&
    (extractMode === 'auto' && symbolInput.trim() && !filePath ? !!fingerprint : true);

  // Try extraction with a specific method
  const tryStego = async (fp: string, pwd: string): Promise<ExtractResult | null> => {
    try {
      const res = await window.guardCrypt.extract({ filePath: fp, password: pwd });
      return res;
    } catch { return null; }
  };

  const tryQR = async (fp: string, pwd: string): Promise<string | null> => {
    try {
      const res = await window.guardCrypt.qrScan({ imagePath: fp, password: pwd });
      return res;
    } catch { return null; }
  };

  const trySymbolDecode = async (text: string, pwd: string, fp: string): Promise<string | null> => {
    try {
      const res = await window.guardCrypt.symbolDecode({ symbolText: text, password: pwd, fingerprint: fp });
      return res.text;
    } catch { return null; }
  };

  const tryGlyph = async (fp: string, pwd: string, fprint: string): Promise<{ text: string; confidence: number } | null> => {
    try {
      const res = await window.guardCrypt.glyphDecode({ imagePath: fp, password: pwd, fingerprint: fprint });
      return res;
    } catch { return null; }
  };

  // Check if text contains CryptoGlyph markers (ᚠᚱᚢ...ᚢᚱᚠ)
  const hasCryptoGlyphMarkers = (text: string): boolean => {
    return /[\u16A0-\u16FF\u2800-\u28FF]/.test(text);
  };

  const handleExtract = useCallback(async () => {
    if (!canExtract) return;

    setIsExtracting(true);
    setProgress(0);
    setResult(null);
    setError(null);
    setDetectedType(null);
    onStatusChange(t.extract.extracting, 'info');

    try {
      if (extractMode === 'stego') {
        // Stego only — requires file
        if (!filePath) throw new Error(t.extract.error);
        onStatusChange(labels.tryingStego, 'info');
        const res = await tryStego(filePath, password);
        if (res) {
          setResult(res);
          setDetectedType('Steganography');
          setProgress(100);
          onStatusChange(t.extract.result, 'success');
          return;
        }
        throw new Error(t.extract.error);

      } else if (extractMode === 'qr') {
        // QR only — requires file
        if (!filePath) throw new Error(t.extract.error);
        onStatusChange(labels.tryingQR, 'info');
        const text = await tryQR(filePath, password);
        if (text) {
          setResult({ type: 'text', data: text });
          setDetectedType('QR Code');
          setProgress(100);
          onStatusChange(t.extract.result, 'success');
          return;
        }
        throw new Error(t.extract.error);

      } else if (extractMode === 'glyph') {
        // CryptoGlyph — decode from pasted symbol text
        if (!fingerprint) throw new Error(labels.needFingerprint);
        if (!symbolInput.trim()) throw new Error(t.extract.error);
        onStatusChange(labels.tryingSymbolDecode, 'info');
        setProgress(30);
        const decoded = await trySymbolDecode(symbolInput.trim(), password, fingerprint);
        if (decoded) {
          setResult({ type: 'text', data: decoded });
          setDetectedType('CryptoGlyph');
          setProgress(100);
          onStatusChange(t.extract.result, 'success');
          return;
        }
        throw new Error(t.extract.error);

      } else {
        // Auto: try available inputs
        setProgress(10);

        // 1. If symbolInput has text, try CryptoGlyph decode first
        if (symbolInput.trim() && fingerprint) {
          onStatusChange(labels.tryingSymbolDecode, 'info');
          setProgress(20);
          if (hasCryptoGlyphMarkers(symbolInput.trim())) {
            const decoded = await trySymbolDecode(symbolInput.trim(), password, fingerprint);
            if (decoded) {
              setResult({ type: 'text', data: decoded });
              setDetectedType('CryptoGlyph');
              setProgress(100);
              onStatusChange(t.extract.result, 'success');
              return;
            }
          }
        }

        // 2. If filePath is set, try QR scan
        if (filePath && isImageFile(filePath)) {
          onStatusChange(labels.tryingQR, 'info');
          setProgress(45);
          const qrText = await tryQR(filePath, password);
          if (qrText) {
            setResult({ type: 'text', data: qrText });
            setDetectedType('QR Code');
            setProgress(100);
            onStatusChange(t.extract.result, 'success');
            return;
          }
        }

        // 3. Try Steganography
        if (filePath) {
          onStatusChange(labels.tryingStego, 'info');
          setProgress(70);
          const stegoRes = await tryStego(filePath, password);
          if (stegoRes) {
            setResult(stegoRes);
            setDetectedType('Steganography');
            setProgress(100);
            onStatusChange(t.extract.result, 'success');
            return;
          }
        }

        throw new Error(t.extract.error);
      }
    } catch (err: any) {
      const msg = err?.message || t.extract.error;
      setError(msg);
      onStatusChange(msg, 'error');
    } finally {
      setIsExtracting(false);
    }
  }, [canExtract, filePath, symbolInput, password, fingerprint, extractMode, onStatusChange, t, labels]);

  const handleCopy = useCallback(() => {
    if (result?.type === 'text' && result.data) {
      copy(result.data);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [result, copy]);

  const handleClear = useCallback(() => {
    setResult(null);
    clearClipboard();
    setCopied(false);
  }, [clearClipboard]);

  const handleSaveFile = useCallback(async () => {
    if (result?.type !== 'file') return;
    const fileName = result.filename || 'extracted_file';
    const ext = fileName.includes('.') ? fileName.split('.').pop() : '';
    const savePath = await window.guardCrypt.saveFileDialog({
      defaultPath: fileName,
      filters: ext ? [{ name: `${ext.toUpperCase()} files`, extensions: [ext] }, { name: 'All files', extensions: ['*'] }] : undefined,
    });
    if (!savePath) return;
    try {
      await window.guardCrypt.extract({ filePath: filePath!, password, outputPath: savePath } as any);
      onStatusChange(t.extract.fileSaved, 'success');
    } catch (err: any) {
      onStatusChange(err?.message || t.extract.error, 'error');
    }
  }, [result, filePath, password, onStatusChange, t]);

  const modeButtons: { mode: ExtractMode; label: string; icon: React.ReactNode }[] = [
    { mode: 'auto', label: labels.modeAuto, icon: <Unlock className="w-3.5 h-3.5" /> },
    { mode: 'stego', label: labels.modeStego, icon: <Lock className="w-3.5 h-3.5" /> },
    { mode: 'qr', label: labels.modeQR, icon: <QrCode className="w-3.5 h-3.5" /> },
    { mode: 'glyph', label: labels.modeGlyph, icon: <Hexagon className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 sm:space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-lg sm:text-xl font-semibold text-text-primary flex items-center gap-2">
          <Unlock className="w-5 h-5 text-accent-primary" />
          {t.nav.extract}
        </h1>
        <p className="text-sm text-text-secondary mt-1">{labels.description}</p>
      </div>

      {/* Mode Selector */}
      <div className="flex items-center gap-1 bg-bg-card rounded-xl p-1">
        {modeButtons.map((m) => (
          <button
            key={m.mode}
            onClick={() => { setExtractMode(m.mode); setError(null); setResult(null); setDetectedType(null); }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors duration-150 flex-1 justify-center
              ${extractMode === m.mode
                ? 'bg-accent-primary/10 text-accent-primary'
                : 'text-text-secondary hover:text-text-primary'
              }`}
          >
            {m.icon}
            {m.label}
          </button>
        ))}
      </div>

      {/* Input area — varies by mode */}
      {extractMode === 'glyph' ? (
        /* CryptoGlyph: textarea only, no file drop */
        <section className="space-y-2">
          <label className="block text-xs text-text-secondary uppercase tracking-wider">
            {labels.encryptedString}
          </label>
          <textarea
            value={symbolInput}
            onChange={(e) => { setSymbolInput(e.target.value); setError(null); setResult(null); }}
            placeholder={labels.encryptedStringPlaceholder}
            className="w-full bg-bg-input border-0 rounded-xl px-4 py-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none resize-none h-28"
            spellCheck={false}
          />
        </section>
      ) : extractMode === 'auto' ? (
        /* Auto: drop zone + optional symbol textarea */
        <section className="space-y-3">
          <DropZone
            onFileDrop={handleFileDrop}
            label={t.extract.dropFile}
            filePath={filePath}
            onClear={clearFile}
            preview={
              filePath && filePreviewUrl ? (
                <div className="flex items-center gap-4">
                  <img src={filePreviewUrl} alt="Preview" className="w-24 h-24 object-cover rounded-lg flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm text-text-primary truncate">{filePath.split(/[\\/]/).pop()}</p>
                    <p className="text-xs text-text-muted mt-1">{t.extract.dropFile}</p>
                  </div>
                </div>
              ) : undefined
            }
          />
          <div className="text-center text-xs text-text-muted py-1">{labels.orPasteSymbols}</div>
          <textarea
            value={symbolInput}
            onChange={(e) => { setSymbolInput(e.target.value); setError(null); setResult(null); }}
            placeholder={labels.encryptedStringPlaceholder}
            className="w-full bg-bg-input border-0 rounded-xl px-4 py-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none resize-none h-20"
            spellCheck={false}
          />
        </section>
      ) : (
        /* Stego / QR: file drop zone only */
        <section className="space-y-2">
          <DropZone
            onFileDrop={handleFileDrop}
            label={t.extract.dropFile}
            filePath={filePath}
            onClear={clearFile}
            preview={
              filePath && filePreviewUrl ? (
                <div className="flex items-center gap-4">
                  <img src={filePreviewUrl} alt="Preview" className="w-24 h-24 object-cover rounded-lg flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm text-text-primary truncate">{filePath.split(/[\\/]/).pop()}</p>
                    <p className="text-xs text-text-muted mt-1">{t.extract.dropFile}</p>
                  </div>
                </div>
              ) : undefined
            }
          />
        </section>
      )}

      {/* Password */}
      <section className="space-y-2">
        <label className="block text-xs text-text-secondary uppercase tracking-wider">
          {t.extract.password}
        </label>
        <div onKeyDown={(e) => { if (e.key === 'Enter' && canExtract) handleExtract(); }}>
          <PasswordInput
            value={password}
            onChange={(v) => { setPassword(v); setError(null); }}
            placeholder={t.extract.enterPassword}
            showStrength={false}
          />
        </div>
      </section>

      {/* Fingerprint (for CryptoGlyph / Auto mode) */}
      {needsFingerprint && (
        <section className="space-y-2">
          <label className="block text-xs text-text-secondary uppercase tracking-wider">
            {labels.fingerprint}
            {extractMode === 'auto' && (
              <span className="text-text-muted ml-1 normal-case">
                ({language === 'ru' ? 'для CryptoGlyph' : 'for CryptoGlyph'})
              </span>
            )}
          </label>
          <div className="relative" onKeyDown={(e) => { if (e.key === 'Enter' && canExtract) handleExtract(); }}>
            <input
              type={showFingerprint ? 'text' : 'password'}
              value={fingerprint}
              onChange={(e) => { setFingerprint(e.target.value); setError(null); }}
              placeholder={labels.fingerprintPlaceholder}
              className="w-full bg-bg-input border-0 rounded-xl px-4 py-3 pr-10 text-sm text-text-primary placeholder:text-text-muted focus:outline-none transition-all duration-200"
              autoComplete="off"
              spellCheck={false}
            />
            <button
              type="button"
              onClick={() => setShowFingerprint(!showFingerprint)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary transition-colors duration-200"
              tabIndex={-1}
            >
              {showFingerprint ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </section>
      )}

      {/* Progress */}
      <ProgressBar progress={progress} active={isExtracting} />

      {/* Extract Button */}
      <button
        onClick={handleExtract}
        disabled={!canExtract}
        className={`
          w-full py-3 rounded-xl font-semibold text-sm uppercase tracking-wider
          flex items-center justify-center gap-2 transition-all duration-200
          ${canExtract
            ? 'bg-accent-primary text-white hover:opacity-90 cursor-pointer'
            : 'bg-white/5 text-text-muted cursor-not-allowed'
          }
        `}
      >
        <Unlock className="w-4 h-4" />
        {isExtracting ? t.extract.extracting : t.extract.extractButton}
      </button>

      {/* Detected Type */}
      {detectedType && (
        <div className="flex items-center gap-2 text-xs text-accent-secondary">
          <Check className="w-3 h-3" />
          <span>{labels.detected}: {detectedType}</span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="p-4 rounded-xl bg-status-error/5 transition-all duration-200">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-status-error mt-0.5 shrink-0" />
            <p className="text-sm text-status-error">{error}</p>
          </div>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-status-success" />
              <span className="text-sm text-status-success">
                {result.type === 'text' ? t.extract.result : t.extract.saveFile}
              </span>
            </div>
            {timeLeft !== null && (
              <div className="flex items-center gap-1.5 text-xs text-status-warning">
                <Timer className="w-3 h-3" />
                <span>{t.extract.autoClearing}: {timeLeft}s</span>
              </div>
            )}
          </div>

          {result.type === 'text' ? (
            <div className="space-y-2">
              <div className="p-4 rounded-xl bg-bg-card max-h-64 overflow-y-auto">
                <pre className="text-sm text-text-primary whitespace-pre-wrap break-words">
                  {result.data}
                </pre>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={handleCopy}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent-secondary/10 text-accent-secondary text-xs hover:bg-accent-secondary/20 transition-colors duration-200">
                  {copied ? <><Check className="w-3 h-3" />{t.extract.copied}</> : <><Copy className="w-3 h-3" />{t.extract.copy}</>}
                </button>
                <button onClick={handleClear}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-status-error/10 text-status-error text-xs hover:bg-status-error/20 transition-colors duration-200">
                  <Trash2 className="w-3 h-3" />{t.extract.clear}
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-bg-card">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-accent-secondary/10 flex items-center justify-center">
                    <FileDown className="w-5 h-5 text-accent-secondary" />
                  </div>
                  <div>
                    <p className="text-sm text-text-primary">{result.filename || 'Extracted file'}</p>
                    <p className="text-xs text-text-muted">{t.extract.saveFile}</p>
                  </div>
                </div>
                <button onClick={handleSaveFile}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent-secondary/10 text-accent-secondary text-xs hover:bg-accent-secondary/20 transition-colors duration-200">
                  <Download className="w-3 h-3" />{t.extract.save}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ExtractScreen;
