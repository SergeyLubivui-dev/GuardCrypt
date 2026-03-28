import React from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../i18n/LanguageContext';
import { Sun, Moon } from 'lucide-react';

const SettingsScreen: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-8">
      <div className="max-w-full sm:max-w-xl mx-auto">
        <h1 className="text-xl sm:text-2xl font-semibold text-text-primary mb-6 sm:mb-8">{t.settings.title}</h1>

        {/* Theme */}
        <div className="mb-6">
          <label className="text-sm font-medium text-text-secondary mb-3 block">{t.settings.theme}</label>
          <div className="flex gap-3">
            <button onClick={() => setTheme('dark')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm transition-colors duration-150
                ${theme === 'dark' ? 'border-accent-primary text-accent-primary bg-accent-primary/5' : 'border-[var(--border-subtle)] text-text-secondary hover:text-text-primary'}`}>
              <Moon size={16} />
              {t.settings.dark}
            </button>
            <button onClick={() => setTheme('light')}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm transition-colors duration-150
                ${theme === 'light' ? 'border-accent-primary text-accent-primary bg-accent-primary/5' : 'border-[var(--border-subtle)] text-text-secondary hover:text-text-primary'}`}>
              <Sun size={16} />
              {t.settings.light}
            </button>
          </div>
        </div>

        {/* Language */}
        <div className="mb-6">
          <label className="text-sm font-medium text-text-secondary mb-3 block">{t.settings.language}</label>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => setLanguage('en')}
              className={`px-4 py-2.5 rounded-xl border text-sm transition-colors duration-150
                ${language === 'en' ? 'border-accent-primary text-accent-primary bg-accent-primary/5' : 'border-[var(--border-subtle)] text-text-secondary hover:text-text-primary'}`}>
              English
            </button>
            <button onClick={() => setLanguage('ru')}
              className={`px-4 py-2.5 rounded-xl border text-sm transition-colors duration-150
                ${language === 'ru' ? 'border-accent-primary text-accent-primary bg-accent-primary/5' : 'border-[var(--border-subtle)] text-text-secondary hover:text-text-primary'}`}>
              Русский
            </button>
            <button onClick={() => setLanguage('zh')}
              className={`px-4 py-2.5 rounded-xl border text-sm transition-colors duration-150
                ${language === 'zh' ? 'border-accent-primary text-accent-primary bg-accent-primary/5' : 'border-[var(--border-subtle)] text-text-secondary hover:text-text-primary'}`}>
              中文
            </button>
            <button onClick={() => setLanguage('ja')}
              className={`px-4 py-2.5 rounded-xl border text-sm transition-colors duration-150
                ${language === 'ja' ? 'border-accent-primary text-accent-primary bg-accent-primary/5' : 'border-[var(--border-subtle)] text-text-secondary hover:text-text-primary'}`}>
              日本語
            </button>
            <button onClick={() => setLanguage('ko')}
              className={`px-4 py-2.5 rounded-xl border text-sm transition-colors duration-150
                ${language === 'ko' ? 'border-accent-primary text-accent-primary bg-accent-primary/5' : 'border-[var(--border-subtle)] text-text-secondary hover:text-text-primary'}`}>
              한국어
            </button>
            <button onClick={() => setLanguage('de')}
              className={`px-4 py-2.5 rounded-xl border text-sm transition-colors duration-150
                ${language === 'de' ? 'border-accent-primary text-accent-primary bg-accent-primary/5' : 'border-[var(--border-subtle)] text-text-secondary hover:text-text-primary'}`}>
              Deutsch
            </button>
            <button onClick={() => setLanguage('be')}
              className={`px-4 py-2.5 rounded-xl border text-sm transition-colors duration-150
                ${language === 'be' ? 'border-accent-primary text-accent-primary bg-accent-primary/5' : 'border-[var(--border-subtle)] text-text-secondary hover:text-text-primary'}`}>
              Беларуская
            </button>
          </div>
        </div>

        {/* About */}
        <div className="mt-10 pt-6 border-t border-[var(--border-subtle)]">
          <h2 className="text-sm font-medium text-text-secondary mb-3">{t.settings.about}</h2>
          <div className="p-5 rounded-xl bg-bg-card border border-[var(--border-subtle)] space-y-3">
            <div>
              <p className="text-text-primary font-semibold">GuardCrypt</p>
              <p className="text-sm text-text-secondary mt-1">{t.settings.version} 1.0.0</p>
            </div>
            <p className="text-sm text-text-muted">{t.appTagline}</p>
            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
              <p className="text-xs text-text-secondary">
                {language === 'ru' ? 'Автор' : 'Author'}: <span className="text-text-primary">Сергей Любивый</span>
              </p>
              <p className="text-xs text-text-secondary">
                Telegram: <a href="https://t.me/SergeyLubivui" className="text-accent-primary hover:underline">@SergeyLubivui</a>
              </p>
              <p className="text-xs text-text-muted mt-2">
                {language === 'ru'
                  ? 'Некоммерческий проект. Направлен на защиту персональных и корпоративных данных.'
                  : 'Non-commercial project. Aimed at protecting personal and corporate data.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsScreen;
