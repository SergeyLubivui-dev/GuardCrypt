import React, { useCallback, useState, DragEvent } from 'react';
import { Upload, FileCheck, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface DropZoneProps {
  onFileDrop: (filePath: string) => void;
  accept?: string[];
  label?: string;
  preview?: React.ReactNode;
  filePath?: string | null;
  onClear?: () => void;
  compact?: boolean;
}

const DropZone: React.FC<DropZoneProps> = ({
  onFileDrop,
  accept,
  label,
  preview,
  filePath,
  onClear,
  compact = false,
}) => {
  const { t, language } = useLanguage();
  const [isDragging, setIsDragging] = useState(false);
  const [dragCounter, setDragCounter] = useState(0);

  const handleDragOver = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDragEnter = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragCounter((c) => c + 1);
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragCounter((c) => {
      const next = c - 1;
      if (next <= 0) setIsDragging(false);
      return Math.max(0, next);
    });
  }, []);

  const handleDrop = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragCounter(0);
    setIsDragging(false);

    const files = e.dataTransfer?.files;
    if (!files || files.length === 0) return;

    const file = files[0] as File & { path?: string };
    const path = file.path;
    if (!path) return;

    // Accept any file on drag — no extension filtering
    onFileDrop(path);
  }, [onFileDrop]);

  const handleClick = useCallback(async () => {
    if (filePath) return;
    const filters: Array<{ name: string; extensions: string[] }> = [];
    if (accept && accept.length > 0) {
      filters.push({
        name: 'Files',
        extensions: accept.map((e) => e.replace('.', '')),
      });
    }
    filters.push({ name: 'All files', extensions: ['*'] });
    const result = await window.guardCrypt?.openFileDialog({
      filters: filters.length > 0 ? filters : undefined,
    });
    if (result) onFileDrop(result);
  }, [filePath, accept, onFileDrop]);

  const hasFile = !!filePath;
  const displayLabel = label || t.seal.dropContainer;
  const fileName = filePath ? filePath.split(/[\\/]/).pop() : '';

  return (
    <div
      onDragOver={handleDragOver}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleClick}
      className={`
        relative rounded-xl border-2 transition-all duration-200 cursor-pointer
        ${compact ? 'p-4' : 'p-6'}
        ${isDragging
          ? 'border-accent-primary bg-accent-primary/5 border-solid scale-[1.01]'
          : hasFile
            ? 'border-[var(--border-subtle)] border-solid bg-bg-card'
            : 'border-[var(--border-subtle)] border-dashed hover:border-accent-secondary/40'
        }
      `}
    >
      {hasFile && preview ? (
        <div className="relative">
          {preview}
          {onClear && (
            <button
              onClick={(e) => { e.stopPropagation(); onClear(); }}
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-bg-card border border-[var(--border-subtle)] flex items-center justify-center text-text-muted hover:text-status-error transition-colors duration-200"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      ) : hasFile ? (
        <div className="flex items-center gap-3">
          <FileCheck className="w-5 h-5 text-status-success shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-text-primary truncate">{fileName}</p>
            <p className="text-xs text-text-muted truncate">{filePath}</p>
          </div>
          {onClear && (
            <button
              onClick={(e) => { e.stopPropagation(); onClear(); }}
              className="text-text-muted hover:text-status-error transition-colors duration-200 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors duration-200 ${isDragging ? 'bg-accent-primary/10' : 'bg-bg-input'}`}>
            <Upload className={`w-5 h-5 transition-colors duration-200 ${isDragging ? 'text-accent-primary' : 'text-text-muted'}`} />
          </div>
          <span className={`text-sm transition-colors duration-200 ${isDragging ? 'text-accent-primary' : 'text-text-muted'}`}>
            {isDragging
              ? (language === 'ru' ? 'Отпустите файл' : 'Drop file')
              : displayLabel}
          </span>
          <span className="text-[11px] text-text-muted/50">
            {language === 'ru' ? 'или нажмите для выбора' : 'or click to browse'}
          </span>
        </div>
      )}
    </div>
  );
};

export default DropZone;
