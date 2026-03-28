import React, { useState, useMemo, useCallback } from 'react';
import { Eye, EyeOff, ShieldCheck, Shuffle } from 'lucide-react';
import { analyzePassword } from '../utils/passwordStrength';
import { useLanguage } from '../i18n/LanguageContext';

const RANDOM_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*_-+=';

function generateRandomPassword(length = 20): string {
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => RANDOM_CHARS[b % RANDOM_CHARS.length]).join('');
}

interface PasswordInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  showStrength?: boolean;
  showRandom?: boolean;
}

const PasswordInput: React.FC<PasswordInputProps> = ({
  value,
  onChange,
  placeholder,
  showStrength = true,
  showRandom = true,
}) => {
  const [visible, setVisible] = useState(false);
  const { t } = useLanguage();

  const handleRandom = useCallback(() => {
    const pwd = generateRandomPassword(20);
    onChange(pwd);
  }, [onChange]);
  const strength = useMemo(() => analyzePassword(value), [value]);

  const strengthLabel = (() => {
    switch (strength.label) {
      case 'Weak': return t.password.weak;
      case 'Fair': return t.password.fair;
      case 'Strong': return t.password.strong;
      case 'Excellent': return t.password.excellent;
      case 'Unbreakable': return t.password.unbreakable;
      default: return '';
    }
  })();

  const barColor = (() => {
    switch (strength.label) {
      case 'Weak': return 'bg-red-500';
      case 'Fair': return 'bg-orange-500';
      case 'Strong': return 'bg-yellow-400';
      case 'Excellent': return 'bg-green-500';
      case 'Unbreakable': return 'bg-cyan-400';
      default: return 'bg-text-muted';
    }
  })();

  const textColor = (() => {
    switch (strength.label) {
      case 'Weak': return 'text-red-500';
      case 'Fair': return 'text-orange-500';
      case 'Strong': return 'text-yellow-400';
      case 'Excellent': return 'text-green-500';
      case 'Unbreakable': return 'text-cyan-400';
      default: return 'text-text-muted';
    }
  })();

  return (
    <div className="space-y-2">
      <div className="relative group">
        <input
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder || t.seal.enterPassword}
          className={`w-full bg-bg-input border-0 rounded-xl px-4 py-3 ${showRandom ? 'pr-20' : 'pr-10'} text-sm text-text-primary placeholder:text-text-muted focus:outline-none transition-all duration-200`}
          autoComplete="off"
          spellCheck={false}
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
          {showRandom && (
            <button
              type="button"
              onClick={handleRandom}
              className="text-text-muted hover:text-accent-primary transition-colors duration-200"
              tabIndex={-1}
              title="Generate random"
            >
              <Shuffle className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            className="text-text-muted hover:text-text-secondary transition-colors duration-200"
            tabIndex={-1}
          >
            {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {showStrength && value.length > 0 && (
        <div className="space-y-1.5">
          <div className="h-1 bg-white/5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${barColor} transition-all duration-300`}
              style={{ width: `${strength.score}%` }}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className={`w-3 h-3 ${textColor}`} />
              <span className={`text-xs ${textColor}`}>
                {strengthLabel}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs text-text-muted">
              <span>{Math.round(strength.entropy)} {t.password.bits}</span>
              <span className="text-text-muted/40">|</span>
              <span>{t.password.crackTime}: {strength.crackTime}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PasswordInput;
