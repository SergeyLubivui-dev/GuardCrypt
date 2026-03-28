import React from 'react';
import { motion } from 'framer-motion';
import { Home, Fingerprint, Lock, Unlock, QrCode } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { AppMode } from './Sidebar';

interface BottomNavProps {
  activeMode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ activeMode, onModeChange }) => {
  const { t } = useLanguage();

  const items = [
    { mode: 'qr' as AppMode, icon: QrCode, label: t.nav.qrVault },
    { mode: 'cipher' as AppMode, icon: Fingerprint, label: t.nav.cipher },
    { mode: 'features' as AppMode, icon: Home, label: t.nav.features, isCenter: true },
    { mode: 'seal' as AppMode, icon: Lock, label: t.nav.seal },
    { mode: 'extract' as AppMode, icon: Unlock, label: t.nav.extract },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 bg-bg-secondary border-t border-[var(--border-subtle)] z-50"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="flex items-center justify-around h-[56px]">
        {items.map((item) => {
          const isActive = activeMode === item.mode;
          const isCenter = 'isCenter' in item && item.isCenter;
          const Icon = item.icon;
          return isCenter ? (
              <button
                key={item.mode}
                onClick={() => onModeChange(item.mode)}
                className="flex flex-col items-center -mt-6 relative"
              >
                <motion.div
                  animate={{ scale: isActive ? 1.1 : 1 }}
                  transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transition-colors duration-200
                    ${isActive
                      ? 'bg-accent-primary'
                      : 'bg-bg-card border border-[var(--border-subtle)]'
                    }`}
                >
                  <Icon size={26} className={isActive ? 'text-white' : 'text-text-secondary'} />
                </motion.div>
                <span className={`text-[10px] mt-1 ${isActive ? 'text-accent-primary font-medium' : 'text-text-muted'}`}>
                  {item.label}
                </span>
              </button>
            ) : (
              <button
                key={item.mode}
                onClick={() => onModeChange(item.mode)}
                className="flex flex-col items-center gap-0.5 px-3 py-1.5 relative"
              >
                {isActive && (
                  <motion.div
                    layoutId="bottom-nav-active"
                    className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-accent-primary"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <motion.div
                  animate={{ scale: isActive ? 1.15 : 1, y: isActive ? -1 : 0 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 25 }}>
                  <Icon size={20} className={isActive ? 'text-accent-primary' : 'text-text-muted'} />
                </motion.div>
                <span className={`text-[10px] ${isActive ? 'text-accent-primary font-medium' : 'text-text-muted'}`}>
                  {item.label}
                </span>
              </button>
            );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
