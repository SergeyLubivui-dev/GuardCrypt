import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Settings } from 'lucide-react';
import { ThemeProvider } from './contexts/ThemeContext';
import { LanguageProvider } from './i18n/LanguageContext';
import TitleBar from './components/TitleBar';
import Sidebar from './components/Sidebar';
import BottomNav from './components/BottomNav';
import SealScreen from './components/SealScreen';
import ExtractScreen from './components/ExtractScreen';
import QRVaultScreen from './components/QRVaultScreen';
import CipherScreen from './components/CipherScreen';
import FeaturesScreen from './components/FeaturesScreen';
import SettingsScreen from './components/SettingsScreen';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import type { AppMode } from './components/Sidebar';
type StatusType = 'info' | 'success' | 'error' | 'idle';

const MOBILE_BREAKPOINT = 640;

const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(window.innerWidth < MOBILE_BREAKPOINT);
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);
  return isMobile;
};

const pageTransition = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.2, ease: 'easeOut' },
};

const mobilePageTransition = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 },
  transition: { duration: 0.15, ease: 'easeOut' },
};

const App: React.FC = () => {
  const [activeMode, setActiveMode] = useState<AppMode>('features');
  const [statusMessage, setStatusMessage] = useState('Ready');
  const [statusType, setStatusType] = useState<StatusType>('idle');
  const isMobile = useIsMobile();

  const handleStatusChange = useCallback(
    (message: string, type: StatusType) => {
      setStatusMessage(message);
      setStatusType(type);
    },
    []
  );

  const handleCancelOrClear = useCallback(() => {
    setStatusMessage('Ready');
    setStatusType('idle');
  }, []);

  const shortcuts = useMemo(
    () => ({
      'ctrl+1': () => setActiveMode('features'),
      'ctrl+2': () => setActiveMode('seal'),
      'ctrl+e': () => setActiveMode('extract'),
      'ctrl+q': () => setActiveMode('qr'),
      'ctrl+shift+c': handleCancelOrClear,
      'escape': handleCancelOrClear,
    }),
    [handleCancelOrClear]
  );

  useKeyboardShortcuts(shortcuts);

  void statusMessage;
  void statusType;

  const renderScreenContent = () => (
    <>
      {activeMode === 'features' && <FeaturesScreen />}
      {activeMode === 'seal' && <SealScreen onStatusChange={handleStatusChange} />}
      {activeMode === 'extract' && <ExtractScreen onStatusChange={handleStatusChange} />}
      {activeMode === 'qr' && <QRVaultScreen onStatusChange={handleStatusChange} />}
      {activeMode === 'cipher' && <CipherScreen onStatusChange={handleStatusChange} />}
      {activeMode === 'settings' && <SettingsScreen />}
    </>
  );

  if (isMobile) {
    return (
      <ThemeProvider>
        <LanguageProvider>
          <div className="flex flex-col h-screen bg-bg-primary overflow-hidden">
            {/* Mobile settings gear button - top right */}
            <button
              onClick={() => setActiveMode('settings')}
              className={`fixed top-3 right-3 z-50 w-9 h-9 rounded-full flex items-center justify-center transition-colors duration-200
                ${activeMode === 'settings'
                  ? 'bg-accent-primary/15 text-accent-primary'
                  : 'bg-bg-secondary/80 backdrop-blur-sm text-text-muted hover:text-text-primary'
                }`}
              aria-label="Settings"
            >
              <Settings size={18} />
            </button>

            {/* Content fills from top to bottom, with padding for bottom nav */}
            <main
              className="flex-1 flex flex-col min-h-0 overflow-hidden"
              style={{ paddingBottom: 'calc(56px + env(safe-area-inset-bottom, 0px))' }}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeMode}
                  className="flex-1 flex flex-col min-h-0"
                  initial={mobilePageTransition.initial}
                  animate={mobilePageTransition.animate}
                  exit={mobilePageTransition.exit}
                  transition={mobilePageTransition.transition}
                >
                  {renderScreenContent()}
                </motion.div>
              </AnimatePresence>
            </main>

            <BottomNav activeMode={activeMode} onModeChange={setActiveMode} />
          </div>
        </LanguageProvider>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <LanguageProvider>
        <div className="flex flex-col h-screen bg-bg-primary overflow-hidden">
          <TitleBar />

          <div className="flex flex-1 min-h-0">
            <Sidebar activeMode={activeMode} onModeChange={setActiveMode} />

            <main className="flex-1 min-w-0 flex flex-col relative overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.div key={activeMode} className="flex-1 flex flex-col min-h-0"
                  initial={pageTransition.initial}
                  animate={pageTransition.animate}
                  exit={pageTransition.exit}
                  transition={pageTransition.transition}>
                  {renderScreenContent()}
                </motion.div>
              </AnimatePresence>

              <img src={require('./icon.png')} alt="" className="absolute bottom-3 right-3 w-8 h-8 opacity-10 pointer-events-none select-none" />
            </main>
          </div>
        </div>
      </LanguageProvider>
    </ThemeProvider>
  );
};

export default App;
