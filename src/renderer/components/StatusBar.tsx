import React, { useState, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Info,
  Loader2,
  Clock,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export type StatusType = 'info' | 'success' | 'error' | 'idle';

interface StatusBarProps {
  message: string;
  type: StatusType;
}

const statusConfig: Record<
  StatusType,
  { icon: React.FC<{ className?: string }>; colorClass: string }
> = {
  idle: { icon: Info, colorClass: 'text-text-muted' },
  info: { icon: Loader2, colorClass: 'text-accent-secondary' },
  success: { icon: CheckCircle2, colorClass: 'text-status-success' },
  error: { icon: AlertCircle, colorClass: 'text-status-error' },
};

const StatusBar: React.FC<StatusBarProps> = ({ message, type }) => {
  const { t } = useLanguage();
  const [elapsed, setElapsed] = useState(0);
  const startTimeRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (type === 'info') {
      startTimeRef.current = Date.now();
      intervalRef.current = setInterval(() => {
        if (startTimeRef.current) {
          setElapsed(Date.now() - startTimeRef.current);
        }
      }, 100);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (type === 'idle') {
        setElapsed(0);
        startTimeRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [type]);

  const config = statusConfig[type];
  const Icon = config.icon;

  // Use translated status text when message matches default English status
  const displayMessage = (() => {
    switch (message) {
      case 'Ready':
        return t.status.ready;
      case 'Processing...':
        return t.status.processing;
      case 'Done':
        return t.status.complete;
      case 'Error':
        return t.status.error;
      default:
        return message;
    }
  })();

  const formatElapsed = (ms: number): string => {
    if (ms === 0) return '\u2014';
    const seconds = ms / 1000;
    if (seconds < 60) return `${seconds.toFixed(1)}s`;
    const minutes = Math.floor(seconds / 60);
    const secs = Math.round(seconds % 60);
    return `${minutes}m ${secs}s`;
  };

  return (
    <div className="flex items-center justify-between h-7 px-4 bg-bg-secondary border-t border-[var(--border-subtle)] shrink-0">
      {/* Left: Status icon + message */}
      <div className={`flex items-center gap-2 ${config.colorClass} transition-colors duration-150`}>
        <Icon
          className={`w-3.5 h-3.5 ${type === 'info' ? 'animate-spin' : ''}`}
        />
        <span className="text-xs truncate max-w-md">
          {displayMessage}
        </span>
      </div>

      {/* Right: Timer */}
      <div className="flex items-center gap-1.5 text-text-muted">
        <Clock className="w-3 h-3" />
        <span className="text-xs tabular-nums">
          {formatElapsed(elapsed)}
        </span>
      </div>
    </div>
  );
};

export default StatusBar;
