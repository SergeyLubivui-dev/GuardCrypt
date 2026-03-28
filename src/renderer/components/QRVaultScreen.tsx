import React, { useState, useCallback } from 'react';
import {
  QrCode, Sparkles, ScanLine, Download, Copy, Check,
  AlertTriangle, Trash2, Camera,
} from 'lucide-react';
import DropZone from './DropZone';
import PasswordInput from './PasswordInput';
import { useClipboard } from '../hooks/useClipboard';
import { useLanguage } from '../i18n/LanguageContext';

type QRMode = 'create' | 'scan';

interface QRVaultScreenProps {
  onStatusChange: (message: string, type: 'info' | 'success' | 'error' | 'idle') => void;
}

const QRVaultScreen: React.FC<QRVaultScreenProps> = ({ onStatusChange }) => {
  const { t } = useLanguage();
  const [qrMode, setQrMode] = useState<QRMode>('create');

  return (
    <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-lg sm:text-xl font-semibold text-text-primary flex items-center gap-2">
          <QrCode className="w-5 h-5 text-accent-primary" />
          {t.nav.qrVault}
        </h1>
        <p className="text-sm text-text-secondary mt-1">{t.qr.subtitle}</p>
      </div>

      <div className="flex items-center bg-bg-card rounded-xl overflow-hidden p-1 w-fit">
        <button onClick={() => setQrMode('create')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition-colors duration-150
            ${qrMode === 'create' ? 'bg-accent-primary/10 text-accent-primary' : 'text-text-secondary hover:text-text-primary'}`}>
          <Sparkles className="w-3.5 h-3.5" />{t.qr.createTab}
        </button>
        <button onClick={() => setQrMode('scan')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition-colors duration-150
            ${qrMode === 'scan' ? 'bg-accent-primary/10 text-accent-primary' : 'text-text-secondary hover:text-text-primary'}`}>
          <ScanLine className="w-3.5 h-3.5" />{t.qr.scanTab}
        </button>
      </div>

      {qrMode === 'create' ? (
        <CreateQRPanel onStatusChange={onStatusChange} />
      ) : (
        <ScanQRPanel onStatusChange={onStatusChange} />
      )}
    </div>
  );
};

export default QRVaultScreen;

/* ---- Create QR Panel ---- */

interface PanelProps {
  onStatusChange: (message: string, type: 'info' | 'success' | 'error' | 'idle') => void;
}

const CreateQRPanel: React.FC<PanelProps> = ({ onStatusChange }) => {
  const { t, language } = useLanguage();
  const ru = language === 'ru';
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ttlEnabled, setTtlEnabled] = useState(false);
  const [ttlValue, setTtlValue] = useState(1);
  const [ttlUnit, setTtlUnit] = useState<'minutes' | 'hours' | 'days'>('hours');

  const ttlSeconds = ttlEnabled
    ? ttlValue * (ttlUnit === 'minutes' ? 60 : ttlUnit === 'hours' ? 3600 : 86400)
    : undefined;

  const canGenerate = message.length > 0 && password.length > 0 && !isGenerating;

  const handleGenerate = useCallback(async () => {
    if (!canGenerate) return;
    setIsGenerating(true); setError(null); setQrDataUrl(null);
    try {
      const dataUrl = await window.guardCrypt.qrGenerate({ text: message, password, ttlSeconds } as any);
      setQrDataUrl(dataUrl);
      onStatusChange(t.nav.qrVault, 'success');
    } catch (err: any) {
      setError(err?.message || t.qr.error);
      onStatusChange(err?.message || t.qr.error, 'error');
    } finally { setIsGenerating(false); }
  }, [canGenerate, message, password, ttlSeconds, onStatusChange, t]);

  const getTimestamp = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}_${String(d.getHours()).padStart(2,'0')}-${String(d.getMinutes()).padStart(2,'0')}`;
  };

  const handleSaveJPEG = useCallback(async () => {
    if (!qrDataUrl) return;
    const ts = getTimestamp();
    const savePath = await window.guardCrypt.saveFileDialog({ defaultPath: `GuardCrypt_QR_${ts}.jpg`, filters: [{ name: 'JPEG', extensions: ['jpg', 'jpeg'] }] });
    if (!savePath) return;
    try {
      await window.guardCrypt.qrGenerate({ text: message, password, outputPath: savePath, format: 'jpeg', ttlSeconds } as any);
      onStatusChange(ru ? 'QR сохранён' : 'QR saved', 'success');
    } catch (err: any) { onStatusChange(err?.message || t.qr.error, 'error'); }
  }, [qrDataUrl, message, password, ttlSeconds, onStatusChange, t, ru]);

  const handleSavePNG = useCallback(async () => {
    if (!qrDataUrl) return;
    const ts = getTimestamp();
    const savePath = await window.guardCrypt.saveFileDialog({ defaultPath: `GuardCrypt_QR_${ts}.png`, filters: [{ name: 'PNG', extensions: ['png'] }] });
    if (!savePath) return;
    try {
      await window.guardCrypt.qrGenerate({ text: message, password, outputPath: savePath, format: 'png', ttlSeconds } as any);
      onStatusChange(ru ? 'QR сохранён' : 'QR saved', 'success');
    } catch (err: any) { onStatusChange(err?.message || t.qr.error, 'error'); }
  }, [qrDataUrl, message, password, ttlSeconds, onStatusChange, t, ru]);

  const handleSaveSVG = useCallback(async () => {
    if (!qrDataUrl) return;
    const ts = getTimestamp();
    const savePath = await window.guardCrypt.saveFileDialog({ defaultPath: `GuardCrypt_QR_${ts}.svg`, filters: [{ name: 'SVG', extensions: ['svg'] }] });
    if (!savePath) return;
    try {
      await window.guardCrypt.qrGenerate({ text: message, password, outputPath: savePath, format: 'svg', ttlSeconds } as any);
      onStatusChange(ru ? 'QR сохранён' : 'QR saved', 'success');
    } catch (err: any) { onStatusChange(err?.message || t.qr.error, 'error'); }
  }, [qrDataUrl, message, password, ttlSeconds, onStatusChange, t, ru]);

  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <label className="block text-xs text-text-secondary uppercase tracking-wider">{t.qr.enterMessage}</label>
        <textarea value={message} onChange={(e) => { setMessage(e.target.value); setQrDataUrl(null); setError(null); }}
          placeholder={t.qr.enterMessage}
          className="w-full bg-bg-input border-0 rounded-xl px-4 py-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none resize-none h-28"
          spellCheck={false} />
      </section>

      <section className="space-y-2">
        <label className="block text-xs text-text-secondary uppercase tracking-wider">{t.qr.password}</label>
        <div onKeyDown={(e) => { if (e.key === 'Enter' && canGenerate) handleGenerate(); }}>
          <PasswordInput value={password} onChange={(v) => { setPassword(v); setQrDataUrl(null); setError(null); }} placeholder={t.qr.enterPassword} />
        </div>
      </section>

      {/* TTL */}
      <section className="space-y-3">
        <button type="button" onClick={() => setTtlEnabled(!ttlEnabled)}
          className="flex items-center gap-3 w-full text-left group">
          <div className={`w-9 h-5 rounded-full relative transition-colors duration-200 ${ttlEnabled ? 'bg-accent-primary' : 'bg-bg-input'}`}>
            <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all duration-200 ${ttlEnabled ? 'left-[18px]' : 'left-0.5'}`} />
          </div>
          <span className="text-xs text-text-secondary uppercase tracking-wider">
            {ru ? 'Время жизни QR' : 'QR Lifetime'}
          </span>
        </button>

        {ttlEnabled && (
          <div className="p-4 rounded-xl bg-bg-card border border-accent-primary/20 space-y-3">
            <div className="flex items-center gap-3">
              <div className="relative">
                <input type="number" min={1} max={999} value={ttlValue}
                  onChange={(e) => setTtlValue(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-16 bg-bg-input rounded-lg px-2 py-2 text-sm text-text-primary text-center tabular-nums" />
              </div>

              <div className="flex items-center bg-bg-input rounded-lg p-0.5 gap-0.5">
                {(['minutes', 'hours', 'days'] as const).map((u) => (
                  <button key={u} onClick={() => setTtlUnit(u)}
                    className={`px-3 py-1.5 rounded-md text-[11px] font-medium transition-colors duration-150
                      ${ttlUnit === u ? 'bg-accent-primary text-white' : 'text-text-muted hover:text-text-primary'}`}>
                    {u === 'minutes' ? (ru ? 'Минуты' : 'Minutes') : u === 'hours' ? (ru ? 'Часы' : 'Hours') : (ru ? 'Дни' : 'Days')}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-accent-primary">
              <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              <span>
                {ru
                  ? `QR станет недоступен через ${ttlValue} ${ttlUnit === 'minutes' ? (ttlValue === 1 ? 'минуту' : 'минут') : ttlUnit === 'hours' ? (ttlValue === 1 ? 'час' : 'часов') : (ttlValue === 1 ? 'день' : 'дней')}`
                  : `QR will expire in ${ttlValue} ${ttlUnit === 'minutes' ? 'minute' : ttlUnit === 'hours' ? 'hour' : 'day'}${ttlValue > 1 ? 's' : ''}`}
              </span>
            </div>
          </div>
        )}
      </section>

      <button onClick={handleGenerate} disabled={!canGenerate}
        className={`w-full py-3 rounded-xl font-semibold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all duration-200
          ${canGenerate ? 'bg-accent-primary text-white hover:opacity-90 cursor-pointer' : 'bg-white/5 text-text-muted cursor-not-allowed'}`}>
        <Sparkles className="w-4 h-4" />
        {isGenerating ? t.qr.generating : t.qr.generateButton}
      </button>

      {error && (
        <div className="p-3 rounded-xl bg-status-error/5 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-status-error shrink-0" />
          <span className="text-xs text-status-error">{error}</span>
        </div>
      )}

      {qrDataUrl && (
        <div className="space-y-4">
          <div className="flex justify-center">
            <div className="p-4 bg-white rounded-xl overflow-hidden">
              <img src={qrDataUrl} alt="QR" className="w-56 h-56" />
            </div>
          </div>
          <div className="flex items-center justify-center gap-2">
            <button onClick={handleSaveJPEG}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent-primary/10 text-accent-primary text-xs hover:bg-accent-primary/20 transition-colors duration-200">
              <Download className="w-3 h-3" />JPEG 2K
            </button>
            <button onClick={handleSavePNG}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent-secondary/10 text-accent-secondary text-xs hover:bg-accent-secondary/20 transition-colors duration-200">
              <Download className="w-3 h-3" />PNG
            </button>
            <button onClick={handleSaveSVG}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent-secondary/10 text-accent-secondary text-xs hover:bg-accent-secondary/20 transition-colors duration-200">
              <Download className="w-3 h-3" />SVG
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---- Scan QR Panel ---- */

const ScanQRPanel: React.FC<PanelProps> = ({ onStatusChange }) => {
  const { t, language } = useLanguage();
  const ru = language === 'ru';
  const [qrImagePath, setQrImagePath] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [decryptedText, setDecryptedText] = useState<string | null>(null);
  const [isExpired, setIsExpired] = useState(false);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { copy, timeLeft, clear: clearClipboard } = useClipboard(30000);

  const canDecrypt = !!qrImagePath && password.length > 0 && !isDecrypting;

  const handleDecrypt = useCallback(async () => {
    if (!canDecrypt || !qrImagePath) return;
    setIsDecrypting(true); setError(null); setDecryptedText(null); setIsExpired(false);
    try {
      const result = await window.guardCrypt.qrScan({ imagePath: qrImagePath, password });
      // result is now { text, expired, expiresAt } or plain string (legacy)
      const res = typeof result === 'string' ? { text: result, expired: false } : result;
      if (res.expired) {
        setIsExpired(true);
        setDecryptedText(null);
        onStatusChange(ru ? 'QR-код истёк' : 'QR code expired', 'error');
      } else {
        setDecryptedText(res.text);
        onStatusChange(t.qr.decryptedMessage, 'success');
      }
    } catch (err: any) {
      setError(err?.message || t.qr.error);
      onStatusChange(err?.message || t.qr.error, 'error');
    } finally { setIsDecrypting(false); }
  }, [canDecrypt, qrImagePath, password, onStatusChange, t, ru]);

  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <label className="block text-xs text-text-secondary uppercase tracking-wider">{t.qr.dropQR}</label>
        <DropZone onFileDrop={(fp) => { setQrImagePath(fp); setDecryptedText(null); setError(null); }}
          accept={['.png', '.jpg', '.jpeg', '.bmp', '.gif', '.webp']}
          label={t.qr.dropQR} filePath={qrImagePath}
          onClear={() => { setQrImagePath(null); setDecryptedText(null); setError(null); }} />
      </section>

      <div className="flex items-center justify-center">
        <span className="flex items-center gap-1.5 px-4 py-2 text-text-muted text-xs">
          <Camera className="w-3 h-3" />{t.qr.cameraSoon}
        </span>
      </div>

      <section className="space-y-2">
        <label className="block text-xs text-text-secondary uppercase tracking-wider">{t.qr.password}</label>
        <div onKeyDown={(e) => { if (e.key === 'Enter' && canDecrypt) handleDecrypt(); }}>
          <PasswordInput value={password} onChange={(v) => { setPassword(v); setError(null); setDecryptedText(null); }}
            placeholder={t.qr.enterPassword} showStrength={false} />
        </div>
      </section>

      <button onClick={handleDecrypt} disabled={!canDecrypt}
        className={`w-full py-3 rounded-xl font-semibold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all duration-200
          ${canDecrypt ? 'bg-accent-primary text-white hover:opacity-90 cursor-pointer' : 'bg-white/5 text-text-muted cursor-not-allowed'}`}>
        <ScanLine className="w-4 h-4" />
        {isDecrypting ? t.qr.decrypting : t.qr.decryptButton}
      </button>

      {error && (
        <div className="p-3 rounded-xl bg-status-error/5 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-status-error shrink-0" />
          <span className="text-xs text-status-error">{error}</span>
        </div>
      )}

      {/* Expired QR */}
      {isExpired && (
        <div className="p-5 rounded-xl bg-status-error/5 border border-status-error/20 text-center space-y-2">
          <div className="text-4xl opacity-50">⏰</div>
          <p className="text-sm font-semibold text-status-error">
            {ru ? 'QR-код истёк' : 'QR code expired'}
          </p>
          <p className="text-xs text-text-muted">
            {ru ? 'Срок действия этого QR-кода истёк. Данные недоступны.' : 'This QR code has expired. Data is no longer accessible.'}
          </p>
          <div className="p-3 rounded-lg bg-bg-input" style={{ filter: 'blur(8px)' }}>
            <p className="text-sm text-text-muted">████████ ██████ ████ ██████████ ████</p>
          </div>
        </div>
      )}

      {decryptedText !== null && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-status-success" />
              <span className="text-sm text-status-success">{t.qr.decryptedMessage}</span>
            </div>
            {timeLeft !== null && <span className="text-xs text-status-warning">{t.extract.autoClearing}: {timeLeft}s</span>}
          </div>
          <div className="p-4 rounded-xl bg-bg-card max-h-48 overflow-y-auto">
            <pre className="text-sm text-text-primary whitespace-pre-wrap break-words">{decryptedText}</pre>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => { if (decryptedText) { copy(decryptedText); setCopied(true); setTimeout(() => setCopied(false), 2000); } }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent-secondary/10 text-accent-secondary text-xs hover:bg-accent-secondary/20 transition-colors duration-200">
              {copied ? <><Check className="w-3 h-3" />{t.extract.copied}</> : <><Copy className="w-3 h-3" />{t.extract.copy}</>}
            </button>
            <button onClick={() => { setDecryptedText(null); clearClipboard(); setCopied(false); }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-status-error/10 text-status-error text-xs hover:bg-status-error/20 transition-colors duration-200">
              <Trash2 className="w-3 h-3" />{t.extract.clear}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
