import React, { useState, useCallback, useEffect } from 'react';
import { Lock, FileText, File, Check, AlertTriangle } from 'lucide-react';
import DropZone from './DropZone';
import FileInfo from './FileInfo';
import PasswordInput from './PasswordInput';
import ProtectionLevelSelector from './ProtectionLevel';
import ProgressBar from './ProgressBar';
import { useLanguage } from '../i18n/LanguageContext';
import type { ProtectionLevelValue } from './ProtectionLevel';

interface FileAnalysis {
  name: string;
  size: number;
  type: string;
  dimensions?: { width: number; height: number };
  capacity: number;
}

type SecretMode = 'text' | 'file';

interface SealScreenProps {
  onStatusChange: (message: string, type: 'info' | 'success' | 'error' | 'idle') => void;
}

const SealScreen: React.FC<SealScreenProps> = ({ onStatusChange }) => {
  const { t } = useLanguage();

  // Container state
  const [containerPath, setContainerPath] = useState<string | null>(null);
  const [containerAnalysis, setContainerAnalysis] = useState<FileAnalysis | null>(null);
  const [containerPreviewUrl, setContainerPreviewUrl] = useState<string | null>(null);

  // Secret state
  const [secretMode, setSecretMode] = useState<SecretMode>('text');
  const [secretText, setSecretText] = useState('');
  const [secretFilePath, setSecretFilePath] = useState<string | null>(null);

  // Encryption state
  const [password, setPassword] = useState('');
  const [protectionLevel, setProtectionLevel] = useState<ProtectionLevelValue>('standard');
  const [decoyMessage, setDecoyMessage] = useState('');
  const [decoyPassword, setDecoyPassword] = useState('');

  // Operation state
  const [progress, setProgress] = useState(0);
  const [isSealing, setIsSealing] = useState(false);
  const [result, setResult] = useState<{ success: boolean; outputPath?: string; error?: string } | null>(null);

  // Progress listener
  useEffect(() => {
    if (isSealing) {
      window.guardCrypt?.onProgress((p: any) => {
        const pct = typeof p === 'number' ? p : p?.percent ?? 0;
        setProgress(pct);
      });
    }
  }, [isSealing]);

  // Container file handler
  const isImageFile = (name: string) =>
    /\.(png|jpg|jpeg|bmp|gif|tiff|tif|webp)$/i.test(name);

  const handleContainerDrop = useCallback(async (filePath: string) => {
    setContainerPath(filePath);
    setResult(null);
    // Generate image preview
    if (isImageFile(filePath)) {
      setContainerPreviewUrl(`file://${filePath.replace(/\\/g, '/')}`);
    } else {
      setContainerPreviewUrl(null);
    }
    try {
      const analysis = await window.guardCrypt.analyzeFile(filePath);
      setContainerAnalysis(analysis);
    } catch {
      setContainerAnalysis({
        name: filePath.split(/[\\/]/).pop() || 'unknown',
        size: 0,
        type: 'Unknown',
        capacity: 0,
      });
    }
  }, []);

  const clearContainer = useCallback(() => {
    setContainerPath(null);
    setContainerAnalysis(null);
    setContainerPreviewUrl(null);
    setResult(null);
  }, []);

  const clearSecretFile = useCallback(() => {
    setSecretFilePath(null);
  }, []);

  // Estimate secret size
  const estimatedSecretSize =
    secretMode === 'text'
      ? new TextEncoder().encode(secretText).length
      : 0;

  // Validate inputs
  const canSeal =
    !!containerPath &&
    !!password &&
    (secretMode === 'text' ? secretText.length > 0 : !!secretFilePath) &&
    !isSealing;

  // SEAL handler
  const handleSeal = useCallback(async () => {
    if (!canSeal || !containerPath) return;

    setIsSealing(true);
    setProgress(0);
    setResult(null);
    onStatusChange(t.seal.sealing, 'info');

    try {
      // Ask where to save
      const containerName = containerPath.split(/[\\/]/).pop() || 'output';
      const ext = containerName.includes('.') ? '.' + containerName.split('.').pop() : '';
      const baseName = containerName.replace(/\.[^.]+$/, '');
      const defaultName = `${baseName}_sealed${ext}`;

      const savePath = await window.guardCrypt.saveFileDialog({
        defaultPath: defaultName,
      });

      if (!savePath) {
        setIsSealing(false);
        return;
      }

      const options: any = {
        containerPath,
        secret: {
          type: secretMode,
          data: secretMode === 'text' ? secretText : secretFilePath!,
        },
        password,
        level: protectionLevel,
        outputPath: savePath,
      };

      if (protectionLevel === 'paranoid' && decoyMessage) {
        options.decoyMessage = decoyMessage;
        options.decoyPassword = decoyPassword;
      }

      const res = await window.guardCrypt.seal(options);
      setResult({ success: true, outputPath: res.outputPath || savePath });
      setProgress(100);
      onStatusChange(t.seal.success, 'success');
    } catch (err: any) {
      const msg = err?.message || t.seal.error;
      setResult({ success: false, error: msg });
      onStatusChange(msg, 'error');
    } finally {
      setIsSealing(false);
    }
  }, [
    canSeal,
    containerPath,
    secretMode,
    secretText,
    secretFilePath,
    password,
    protectionLevel,
    decoyMessage,
    decoyPassword,
    onStatusChange,
    t,
  ]);

  return (
    <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 sm:space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-lg sm:text-xl font-semibold text-text-primary flex items-center gap-2">
          <Lock className="w-5 h-5 text-accent-primary" />
          {t.nav.seal}
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          {"Hide a secret message or file inside a container"}
        </p>
      </div>

      {/* Container File */}
      <section className="space-y-2">
        <label className="block text-xs text-text-secondary uppercase tracking-wider">
          {t.seal.dropContainer}
        </label>
        <DropZone
          onFileDrop={handleContainerDrop}
          accept={['.png', '.bmp', '.wav', '.tiff', '.tif']}
          label={t.seal.dropContainer}
          filePath={containerPath}
          onClear={clearContainer}
          preview={
            containerAnalysis ? (
              <div className="flex gap-4 items-start">
                {containerPreviewUrl && (
                  <img
                    src={containerPreviewUrl}
                    alt="Preview"
                    className="w-24 h-24 object-cover rounded-lg flex-shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <FileInfo
                    analysis={containerAnalysis}
                    secretSize={secretMode === 'text' ? estimatedSecretSize : undefined}
                  />
                </div>
              </div>
            ) : undefined
          }
        />
      </section>

      {/* Secret Input */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="block text-xs text-text-secondary uppercase tracking-wider">
            {t.seal.secretType}
          </label>
          <div className="flex items-center bg-bg-card rounded-md overflow-hidden border border-[var(--border-subtle)]">
            <button
              onClick={() => setSecretMode('text')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs transition-all duration-200 ${
                secretMode === 'text'
                  ? 'bg-accent-primary/15 text-accent-primary'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              <FileText className="w-3 h-3" />
              {t.seal.text}
            </button>
            <button
              onClick={() => setSecretMode('file')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs transition-all duration-200 ${
                secretMode === 'file'
                  ? 'bg-accent-primary/15 text-accent-primary'
                  : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              <File className="w-3 h-3" />
              {t.seal.file}
            </button>
          </div>
        </div>

        {secretMode === 'text' ? (
          <div>
            <textarea
              value={secretText}
              onChange={(e) => {
                setSecretText(e.target.value);
                setResult(null);
              }}
              placeholder={t.seal.enterSecret}
              className="w-full bg-bg-input border-0 rounded-xl px-4 py-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none transition-all duration-200 resize-none h-28"
              spellCheck={false}
            />
            <div className="text-right">
              <span className="text-xs text-text-muted">
                {secretText.length} {"chars"} / {estimatedSecretSize} {"bytes"}
              </span>
            </div>
          </div>
        ) : (
          <DropZone
            onFileDrop={(fp) => {
              setSecretFilePath(fp);
              setResult(null);
            }}
            label={t.seal.dropSecretFile}
            filePath={secretFilePath}
            onClear={clearSecretFile}
            compact
          />
        )}
      </section>

      {/* Password */}
      <section className="space-y-2">
        <label className="block text-xs text-text-secondary uppercase tracking-wider">
          {t.seal.password}
        </label>
        <div onKeyDown={(e) => { if (e.key === 'Enter' && canSeal) handleSeal(); }}>
          <PasswordInput
            value={password}
            onChange={(v) => {
              setPassword(v);
              setResult(null);
            }}
            placeholder={t.seal.enterPassword}
          />
        </div>
      </section>

      {/* Protection Level */}
      <section>
        <ProtectionLevelSelector
          value={protectionLevel}
          onChange={(v) => {
            setProtectionLevel(v);
            setResult(null);
          }}
          decoyMessage={decoyMessage}
          onDecoyMessageChange={setDecoyMessage}
          decoyPassword={decoyPassword}
          onDecoyPasswordChange={setDecoyPassword}
        />
      </section>

      {/* Progress */}
      <ProgressBar progress={progress} active={isSealing} />

      {/* Seal Button */}
      <button
        onClick={handleSeal}
        disabled={!canSeal}
        className={`
          w-full py-3 rounded-xl font-semibold text-sm uppercase tracking-wider
          flex items-center justify-center gap-2 transition-all duration-200
          ${
            canSeal
              ? 'bg-accent-primary text-white hover:opacity-90 cursor-pointer'
              : 'bg-white/5 text-text-muted cursor-not-allowed'
          }
        `}
      >
        <Lock className="w-4 h-4" />
        {isSealing ? t.seal.sealing : t.seal.sealButton}
      </button>

      {/* Result */}
      {result && (
        <div
          className={`p-4 rounded-md border transition-all duration-200 ${
            result.success
              ? 'bg-status-success/5 border-status-success/20'
              : 'bg-status-error/5 border-status-error/20'
          }`}
        >
          {result.success ? (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-status-success/10 flex items-center justify-center shrink-0">
                <Check className="w-4 h-4 text-status-success" />
              </div>
              <div className="min-w-0">
                <p className="text-sm text-status-success font-medium">
                  {t.seal.success}
                </p>
                <p className="text-xs text-text-secondary mt-1 truncate">
                  {result.outputPath}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-status-error/10 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4 text-status-error" />
              </div>
              <div className="min-w-0">
                <p className="text-sm text-status-error font-medium">
                  {t.seal.error}
                </p>
                <p className="text-xs text-text-secondary mt-1">
                  {result.error}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SealScreen;
