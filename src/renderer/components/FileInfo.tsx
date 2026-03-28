import React from 'react';
import { FileImage, HardDrive, Maximize2, Database } from 'lucide-react';
import { formatFileSize, truncateFilename } from '../utils/formatters';
import { useLanguage } from '../i18n/LanguageContext';

interface FileAnalysis {
  name: string;
  size: number;
  type: string;
  dimensions?: { width: number; height: number };
  capacity: number;
}

interface FileInfoProps {
  analysis: FileAnalysis;
  secretSize?: number;
}

const FileInfo: React.FC<FileInfoProps> = ({ analysis, secretSize }) => {
  const { t } = useLanguage();
  const capacityPercentUsed = secretSize
    ? Math.min(100, (secretSize / analysis.capacity) * 100)
    : 0;

  const isOverCapacity = secretSize ? secretSize > analysis.capacity : false;

  return (
    <div className="p-4 rounded-md bg-bg-card border border-[var(--border-subtle)] space-y-3">
      {/* File name & type */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-md bg-accent-secondary/10 flex items-center justify-center">
            <FileImage className="w-4.5 h-4.5 text-accent-secondary" />
          </div>
          <div>
            <p className="text-sm text-text-primary">
              {truncateFilename(analysis.name, 36)}
            </p>
            <p className="text-xs text-text-muted">{analysis.type}</p>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="flex items-center gap-4 text-xs text-text-secondary">
        <div className="flex items-center gap-1.5">
          <HardDrive className="w-3 h-3 text-text-muted" />
          <span>{formatFileSize(analysis.size)}</span>
        </div>

        {analysis.dimensions && (
          <div className="flex items-center gap-1.5">
            <Maximize2 className="w-3 h-3 text-text-muted" />
            <span>
              {analysis.dimensions.width} x {analysis.dimensions.height}
            </span>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <Database className="w-3 h-3 text-text-muted" />
          <span>
            {t.fileInfo.capacity}: {formatFileSize(analysis.capacity)}
          </span>
        </div>
      </div>

      {/* Capacity bar */}
      {secretSize !== undefined && secretSize > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-text-muted">{t.fileInfo.usage}</span>
            <span
              className={
                isOverCapacity ? 'text-status-error' : 'text-text-secondary'
              }
            >
              {formatFileSize(secretSize)} / {formatFileSize(analysis.capacity)}
            </span>
          </div>
          <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isOverCapacity
                  ? 'bg-status-error'
                  : capacityPercentUsed > 80
                  ? 'bg-status-warning'
                  : 'bg-accent-secondary'
              }`}
              style={{ width: `${Math.min(capacityPercentUsed, 100)}%` }}
            />
          </div>
          {isOverCapacity && (
            <p className="text-xs text-status-error">
              {t.fileInfo.overCapacity}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default FileInfo;
