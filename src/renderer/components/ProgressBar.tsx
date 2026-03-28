import React from 'react';

interface ProgressBarProps {
  progress: number; // 0-100
  active: boolean;
}

const ProgressBar: React.FC<ProgressBarProps> = ({ progress, active }) => {
  if (!active) return null;

  return (
    <div className="w-full">
      <div className="relative h-7 rounded-md bg-white/5 overflow-hidden">
        {/* Progress fill */}
        <div
          className="absolute inset-y-0 left-0 bg-accent-primary/20 transition-all duration-300"
          style={{ width: `${progress}%` }}
        />

        {/* Progress text */}
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs text-accent-primary/80 tabular-nums">
            {Math.round(progress)}%
          </span>
        </div>
      </div>
    </div>
  );
};

export default ProgressBar;
