import React from 'react';
import { Shield, Minus, Square, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

const TitleBar: React.FC = () => {
  const { t } = useLanguage();

  return (
    <div className="drag-region flex items-center justify-between h-9 bg-bg-secondary border-b border-[var(--border-subtle)] px-3 select-none shrink-0">
      {/* Left: App icon + title */}
      <div className="flex items-center gap-2">
        <img src={require('../icon.png')} alt="" className="w-4 h-4 rounded-sm" />
        <span className="text-xs text-text-secondary tracking-wide font-sans">
          {t.appName} <span className="text-text-muted">{t.appVersion}</span>
        </span>
      </div>

      {/* Right: Window controls */}
      <div className="no-drag flex items-center gap-0.5">
        <WindowButton
          onClick={() => window.guardCrypt?.windowMinimize()}
          hoverClass="hover:bg-[var(--bg-card-hover)]"
          label="Minimize"
        >
          <Minus className="w-3.5 h-3.5" />
        </WindowButton>

        <WindowButton
          onClick={() => window.guardCrypt?.windowMaximize()}
          hoverClass="hover:bg-[var(--bg-card-hover)]"
          label="Maximize"
        >
          <Square className="w-3 h-3" />
        </WindowButton>

        <WindowButton
          onClick={() => window.guardCrypt?.windowClose()}
          hoverClass="hover:bg-red-500/80 hover:text-white"
          label="Close"
        >
          <X className="w-3.5 h-3.5" />
        </WindowButton>
      </div>
    </div>
  );
};

interface WindowButtonProps {
  onClick: () => void;
  hoverClass: string;
  label: string;
  children: React.ReactNode;
}

const WindowButton: React.FC<WindowButtonProps> = ({
  onClick,
  hoverClass,
  label,
  children,
}) => (
  <button
    onClick={onClick}
    className={`flex items-center justify-center w-8 h-7 rounded-sm text-text-secondary ${hoverClass} hover:text-text-primary transition-colors duration-150`}
    aria-label={label}
    title={label}
  >
    {children}
  </button>
);

export default TitleBar;
