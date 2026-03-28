import React from 'react';
import { Shield, ShieldAlert, ShieldOff } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export type ProtectionLevelValue = 'standard' | 'hardened' | 'paranoid';

interface ProtectionLevelProps {
  value: ProtectionLevelValue;
  onChange: (level: ProtectionLevelValue) => void;
  decoyMessage?: string;
  onDecoyMessageChange?: (msg: string) => void;
  decoyPassword?: string;
  onDecoyPasswordChange?: (pwd: string) => void;
}

const ProtectionLevelSelector: React.FC<ProtectionLevelProps> = ({
  value,
  onChange,
  decoyMessage,
  onDecoyMessageChange,
  decoyPassword,
  onDecoyPasswordChange,
}) => {
  const { t } = useLanguage();

  const levels = [
    {
      id: 'standard' as ProtectionLevelValue,
      label: t.seal.standard,
      icon: Shield,
      colorClass: 'text-green-500',
      borderColor: 'border-green-500',
      bgActive: 'bg-green-500/10',
      description: t.seal.standardDesc,
      encryption: 'AES-256-GCM',
    },
    {
      id: 'hardened' as ProtectionLevelValue,
      label: t.seal.hardened,
      icon: ShieldAlert,
      colorClass: 'text-amber-500',
      borderColor: 'border-amber-500',
      bgActive: 'bg-amber-500/10',
      description: t.seal.hardenedDesc,
      encryption: 'AES-256-GCM + XChaCha20',
    },
    {
      id: 'paranoid' as ProtectionLevelValue,
      label: t.seal.paranoid,
      icon: ShieldOff,
      colorClass: 'text-red-500',
      borderColor: 'border-red-500',
      bgActive: 'bg-red-500/10',
      description: t.seal.paranoidDesc,
      encryption: 'AES + XChaCha20 + CBC-HMAC',
    },
  ];

  return (
    <div className="space-y-3">
      <label className="block text-xs text-text-secondary uppercase tracking-wider">
        {t.seal.protection}
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {levels.map((level) => {
          const isActive = value === level.id;
          const Icon = level.icon;

          return (
            <button
              key={level.id}
              onClick={() => onChange(level.id)}
              className={`
                relative p-3 rounded-md border text-left transition-all duration-200
                ${
                  isActive
                    ? `${level.bgActive} ${level.borderColor}`
                    : 'bg-bg-card border-[var(--border-subtle)] hover:bg-bg-card-hover'
                }
              `}
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? level.colorClass : 'text-text-muted'
                    }`}
                  />
                  <span
                    className={`text-sm font-medium ${
                      isActive ? level.colorClass : 'text-text-secondary'
                    }`}
                  >
                    {level.label}
                  </span>
                </div>

                <p
                  className={`text-xs ${
                    isActive ? 'text-text-secondary' : 'text-text-muted'
                  }`}
                >
                  {level.description}
                </p>

                <p
                  className={`text-[10px] ${
                    isActive ? level.colorClass + '/70' : 'text-text-muted/60'
                  }`}
                >
                  {level.encryption}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {value === 'paranoid' && (
        <div className="transition-all duration-200 space-y-3 overflow-hidden">
          <div className="p-3 rounded-md bg-red-500/5 border border-red-500/20 space-y-3">
            <p className="text-xs text-red-500">
              {t.seal.paranoidDesc}
            </p>

            <div className="space-y-1">
              <label className="text-xs text-text-muted">
                {t.seal.decoyMessage}
              </label>
              <textarea
                value={decoyMessage || ''}
                onChange={(e) => onDecoyMessageChange?.(e.target.value)}
                placeholder={t.seal.decoyMessage}
                className="w-full bg-bg-input border-0 rounded-xl px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none transition-all duration-200 resize-none h-16"
                spellCheck={false}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-text-muted">
                {t.seal.decoyPassword}
              </label>
              <input
                type="password"
                value={decoyPassword || ''}
                onChange={(e) => onDecoyPasswordChange?.(e.target.value)}
                placeholder={t.seal.decoyPassword}
                className="w-full bg-bg-input border-0 rounded-xl px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none transition-all duration-200"
                autoComplete="off"
                spellCheck={false}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProtectionLevelSelector;
