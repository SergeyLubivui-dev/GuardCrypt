import React from 'react';
import { Home, Lock, Unlock, QrCode, Fingerprint, Settings, type LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../i18n/LanguageContext';

export type AppMode = 'seal' | 'extract' | 'qr' | 'cipher' | 'features' | 'settings';

interface SidebarProps {
  activeMode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

interface NavItem {
  mode: AppMode;
  labelKey: 'features' | 'seal' | 'extract' | 'qrVault' | 'cipher' | 'settings';
  icon: LucideIcon;
}

const mainNavItems: NavItem[] = [
  { mode: 'features', labelKey: 'features', icon: Home },
  { mode: 'cipher', labelKey: 'cipher', icon: Fingerprint },
  { mode: 'seal', labelKey: 'seal', icon: Lock },
  { mode: 'extract', labelKey: 'extract', icon: Unlock },
  { mode: 'qr', labelKey: 'qrVault', icon: QrCode },
];

const settingsItem: NavItem = {
  mode: 'settings',
  labelKey: 'settings',
  icon: Settings,
};

const Sidebar: React.FC<SidebarProps> = ({ activeMode, onModeChange }) => {
  const { t } = useLanguage();

  const renderButton = (item: NavItem) => {
    const isActive = activeMode === item.mode;
    const Icon = item.icon;
    const label = t.nav[item.labelKey];

    return (
      <button
        key={item.mode}
        onClick={() => onModeChange(item.mode)}
        className={`
          relative w-full flex flex-col items-center gap-1 py-2.5 rounded-xl
          transition-colors duration-200
          ${
            isActive
              ? 'text-accent-primary'
              : 'text-text-secondary hover:text-text-primary'
          }
        `}
        aria-label={label}
        title={label}
      >
        {isActive && (
          <motion.div
            layoutId="sidebar-active"
            className="absolute inset-0 rounded-xl bg-accent-primary/8"
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          />
        )}
        <motion.div
          animate={{ scale: isActive ? 1.1 : 1 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
        >
          <Icon size={20} />
        </motion.div>
        <span className="text-[11px] leading-[13px] relative z-10">{label}</span>
      </button>
    );
  };

  return (
    <nav className="flex flex-col w-[72px] ml-3 my-3 rounded-2xl bg-bg-secondary border border-[var(--border-subtle)] py-2 shrink-0">
      {/* Main nav items */}
      <div className="flex flex-col items-center gap-1 px-2">
        {mainNavItems.map(renderButton)}
      </div>

      {/* Spacer */}
      <div className="flex-grow" />

      {/* Settings at bottom */}
      <div className="flex flex-col items-center px-2 pb-1">
        {renderButton(settingsItem)}
      </div>
    </nav>
  );
};

export default Sidebar;
