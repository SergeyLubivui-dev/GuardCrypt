import React from 'react';

interface ProgressBarProps {
  progress: number; // 0-100
  active: boolean;
  label?: string;
}

const ProgressBar: React.FC<ProgressBarProps> = ({ progress, active, label }) => {
  if (!active) return null;

  const clamped = Math.min(100, Math.max(0, progress));

  return (
    <div className="w-full space-y-2">
      {/* Label + percentage */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Pulsing dot */}
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-primary opacity-50" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-accent-primary" />
          </span>
          <span className="text-xs text-text-secondary">
            {label || (clamped < 100 ? 'Processing...' : 'Complete')}
          </span>
        </div>
        <span className="text-xs text-accent-primary tabular-nums font-medium">
          {Math.round(clamped)}%
        </span>
      </div>

      {/* Bar */}
      <div className="relative h-2 rounded-full bg-bg-input overflow-hidden">
        {/* Fill */}
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-accent-primary transition-all duration-300 ease-out"
          style={{ width: `${clamped}%` }}
        />
        {/* Shimmer overlay on fill */}
        {clamped < 100 && (
          <div
            className="absolute inset-y-0 left-0 rounded-full overflow-hidden"
            style={{ width: `${clamped}%` }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
          </div>
        )}
        {/* Dot markers */}
        <div className="absolute inset-0 flex items-center justify-between px-0.5">
          {[25, 50, 75].map((mark) => (
            <div
              key={mark}
              className={`w-1 h-1 rounded-full transition-colors duration-300 ${
                clamped >= mark ? 'bg-white/30' : 'bg-white/5'
              }`}
              style={{ marginLeft: `${mark - 1}%` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default ProgressBar;
