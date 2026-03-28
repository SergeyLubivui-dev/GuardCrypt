import React, { useState } from 'react';
import {
  Lock, Unlock, QrCode, Fingerprint, Shield, ShieldAlert, ShieldOff,
  ArrowRight, FileImage, FileText, Eye, EyeOff, KeyRound, Hash,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

type Tab = 'overview' | 'stego' | 'cipher' | 'qr';

const FeaturesScreen: React.FC = () => {
  const { language } = useLanguage();
  const [tab, setTab] = useState<Tab>('overview');

  const ru = language === 'ru';

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-8">
      <div className="max-w-full sm:max-w-3xl mx-auto">
        {/* Banner */}
        <div className="banner-gradient rounded-2xl p-4 sm:p-6 mb-6 sm:mb-8 relative overflow-hidden">
          <div className="relative z-10">
            <h1 className="text-2xl sm:text-4xl font-bold text-white mb-1">GuardCrypt</h1>
            <p className="text-base sm:text-xl text-white/90 font-medium mb-3">
              {ru ? 'Любой канал — безопасный канал.' : 'Any channel is a safe channel.'}
            </p>
            <p className="text-base text-white/70 leading-relaxed max-w-xl">
              {ru
                ? 'Некоммерческий проект для защиты персональных и корпоративных данных — паролей, ключей доступа, документов — при передаче через любые каналы связи. Мессенджеры, email, облака — всё становится безопасным.'
                : 'Non-commercial project for protecting personal and corporate data — passwords, access keys, documents — when transmitting through any communication channel. Messengers, email, cloud — everything becomes secure.'}
            </p>
          </div>
          {/* Decorative elements */}
          <div className="absolute top-3 right-4 text-white/10 text-6xl font-bold select-none pointer-events-none">🔐</div>
        </div>

        {/* Tab navigation */}
        <div className="flex items-center gap-1 bg-bg-card rounded-xl p-1 mb-6 sm:mb-8">
          {([
            { id: 'overview' as Tab, label: ru ? 'Обзор' : 'Overview' },
            { id: 'stego' as Tab, label: ru ? 'Стеганография' : 'Steganography' },
            { id: 'cipher' as Tab, label: ru ? 'Шифр' : 'Cipher' },
            { id: 'qr' as Tab, label: 'QR' },
          ]).map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors duration-150 text-center
                ${tab === t.id ? 'bg-accent-primary/10 text-accent-primary' : 'text-text-secondary hover:text-text-primary'}`}>
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'overview' && <OverviewTab ru={ru} />}
        {tab === 'stego' && <StegoTab ru={ru} />}
        {tab === 'cipher' && <CipherTab ru={ru} />}
        {tab === 'qr' && <QRTab ru={ru} />}
      </div>
    </div>
  );
};

/* ---- Overview ---- */

const OverviewTab: React.FC<{ ru: boolean }> = ({ ru }) => (
  <div className="space-y-6 sm:space-y-10">
    {/* Three pillars */}
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
      {[
        {
          icon: <Lock className="w-5 h-5" />,
          title: ru ? 'Стеганография' : 'Steganography',
          desc: ru ? 'Скройте файл или сообщение внутри обычной картинки. Она выглядит и открывается как обычно.' : 'Hide a file or message inside an ordinary image. It looks and opens normally.',
          color: 'text-blue-500', bg: 'bg-blue-500/10',
        },
        {
          icon: <Fingerprint className="w-5 h-5" />,
          title: ru ? 'Символьный шифр' : 'Symbol Cipher',
          desc: ru ? 'Превратите текст или файл в строку Braille-символов. Нужен пароль + отпечаток для расшифровки.' : 'Turn text or file into a Braille symbol string. Needs password + fingerprint to decrypt.',
          color: 'text-purple-500', bg: 'bg-purple-500/10',
        },
        {
          icon: <QrCode className="w-5 h-5" />,
          title: 'QR',
          desc: ru ? 'Зашифруйте текст в QR-код. Сканируйте и расшифруйте с паролем.' : 'Encrypt text into a QR code. Scan and decrypt with a password.',
          color: 'text-accent-primary', bg: 'bg-accent-primary/10',
        },
      ].map((item, i) => (
        <div key={i} className="p-5 rounded-xl bg-bg-card border border-[var(--border-subtle)]">
          <div className={`w-10 h-10 rounded-xl ${item.bg} flex items-center justify-center ${item.color} mb-3`}>
            {item.icon}
          </div>
          <h3 className="font-semibold text-text-primary text-base mb-1">{item.title}</h3>
          <p className="text-base text-text-secondary leading-relaxed">{item.desc}</p>
        </div>
      ))}
    </div>

    {/* Flow diagram */}
    <div>
      <h2 className="text-lg sm:text-xl font-semibold text-text-primary mb-4">
        {ru ? 'Как это работает' : 'How it works'}
      </h2>
      <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
        {[
          { icon: <FileText className="w-4 h-4" />, label: ru ? 'Ваш секрет' : 'Your secret', sub: ru ? 'текст или файл' : 'text or file' },
          { icon: <ArrowRight className="w-4 h-4 text-text-muted" />, label: '', sub: '' },
          { icon: <KeyRound className="w-4 h-4" />, label: ru ? 'Шифрование' : 'Encryption', sub: 'AES-256-GCM' },
          { icon: <ArrowRight className="w-4 h-4 text-text-muted" />, label: '', sub: '' },
          { icon: <Eye className="w-4 h-4" />, label: ru ? 'Маскировка' : 'Disguise', sub: ru ? 'стего / символы / QR' : 'stego / symbols / QR' },
          { icon: <ArrowRight className="w-4 h-4 text-text-muted" />, label: '', sub: '' },
          { icon: <EyeOff className="w-4 h-4" />, label: ru ? 'Невидимо' : 'Invisible', sub: ru ? 'никто не заподозрит' : 'no one suspects' },
        ].map((step, i) => (
          step.label === '' ? (
            <div key={i} className="flex-shrink-0 hidden sm:block">{step.icon}</div>
          ) : (
            <div key={i} className="flex-1 p-3 rounded-xl bg-bg-card border border-[var(--border-subtle)] text-center">
              <div className="flex justify-center mb-1.5 text-accent-primary">{step.icon}</div>
              <p className="text-sm font-medium text-text-primary">{step.label}</p>
              <p className="text-sm text-text-muted mt-0.5">{step.sub}</p>
            </div>
          )
        ))}
      </div>
    </div>

    {/* Protection levels */}
    <div>
      <h2 className="text-lg sm:text-xl font-semibold text-text-primary mb-4">
        {ru ? 'Уровни защиты' : 'Protection Levels'}
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {[
          { icon: Shield, name: ru ? 'Стандартный' : 'Standard', color: 'text-green-500', border: 'border-green-500/20', bg: 'bg-green-500/10',
            layers: ['AES-256-GCM', 'PBKDF2 600K'], desc: ru ? 'Быстро и надёжно' : 'Fast and reliable' },
          { icon: ShieldAlert, name: ru ? 'Усиленный' : 'Hardened', color: 'text-amber-500', border: 'border-amber-500/20', bg: 'bg-amber-500/10',
            layers: ['AES-256-GCM', 'AES-256-CTR + HMAC', 'PBKDF2 1M'], desc: ru ? 'Двойное шифрование' : 'Double encryption' },
          { icon: ShieldOff, name: ru ? 'Параноидальный' : 'Paranoid', color: 'text-red-500', border: 'border-red-500/20', bg: 'bg-red-500/10',
            layers: ['AES-256-GCM', 'AES-256-CTR + HMAC', 'XOR + HKDF', 'PBKDF2 2M'], desc: ru ? 'Максимальная защита' : 'Maximum protection' },
        ].map((level, i) => {
          const Icon = level.icon;
          return (
            <div key={i} className={`p-4 rounded-xl bg-bg-card border ${level.border}`}>
              <div className="flex items-center gap-2 mb-2">
                <Icon className={`w-4 h-4 ${level.color}`} />
                <span className={`text-base font-semibold ${level.color}`}>{level.name}</span>
              </div>
              <p className="text-sm text-text-secondary mb-3">{level.desc}</p>
              <div className="space-y-1">
                {level.layers.map((l, j) => (
                  <div key={j} className="flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full ${level.bg.replace('/10', '')}`} />
                    <span className="text-sm text-text-muted font-mono">{l}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>

    {/* Security badges */}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {[
        { icon: '🔒', text: ru ? '100% офлайн — данные не покидают компьютер' : '100% offline — data never leaves your computer' },
        { icon: '🔑', text: ru ? 'Пароли нигде не сохраняются' : 'Passwords are never stored' },
        { icon: '📋', text: ru ? 'Буфер обмена очищается через 30 секунд' : 'Clipboard auto-clears after 30 seconds' },
        { icon: '🛡️', text: ru ? 'Проверка целостности при запуске (Ed25519)' : 'Integrity check at startup (Ed25519)' },
        { icon: '🚫', text: ru ? 'Без аналитики, трекеров, телеметрии' : 'No analytics, trackers, telemetry' },
        { icon: '⚡', text: ru ? 'Многопоточная обработка больших файлов' : 'Multi-threaded processing for large files' },
      ].map((item, i) => (
        <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-bg-card border border-[var(--border-subtle)]">
          <span className="text-lg">{item.icon}</span>
          <span className="text-sm text-text-secondary">{item.text}</span>
        </div>
      ))}
    </div>

    {/* Protocols & Standards */}
    <div>
      <h2 className="text-lg sm:text-xl font-semibold text-text-primary mb-4">
        {ru ? 'Протоколы и стандарты' : 'Protocols & Standards'}
      </h2>

      {/* Crypto primitives */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        {[
          { title: 'AES-256-GCM', tag: ru ? 'Шифрование' : 'Encryption',
            desc: ru ? 'Симметричный блочный шифр, стандарт NIST (FIPS 197). Режим GCM обеспечивает аутентифицированное шифрование — целостность и конфиденциальность одновременно.' : 'Symmetric block cipher, NIST standard (FIPS 197). GCM mode provides authenticated encryption — integrity and confidentiality simultaneously.' },
          { title: 'AES-256-CTR + HMAC-SHA256', tag: ru ? 'Второй слой' : 'Second layer',
            desc: ru ? 'Потоковый режим CTR для шифрования + отдельный HMAC для проверки целостности (Encrypt-then-MAC). Независимый ключ от первого слоя.' : 'CTR stream mode for encryption + separate HMAC for integrity (Encrypt-then-MAC). Independent key from first layer.' },
          { title: 'PBKDF2-SHA512', tag: 'KDF',
            desc: ru ? 'Деривация ключа из пароля. 600K–2M итераций в зависимости от уровня. Замедляет brute-force до нереалистичных сроков.' : 'Key derivation from password. 600K–2M iterations depending on level. Slows brute-force to unrealistic timeframes.' },
          { title: 'HKDF-SHA512', tag: ru ? 'Расширение ключа' : 'Key expansion',
            desc: ru ? 'Извлечение нескольких независимых ключей из одного мастер-ключа (RFC 5869). Каждый слой шифрования получает свой ключ.' : 'Deriving multiple independent keys from one master key (RFC 5869). Each encryption layer gets its own key.' },
          { title: 'Ed25519', tag: ru ? 'Подпись' : 'Signing',
            desc: ru ? 'Подпись манифеста целостности приложения. Эллиптическая кривая Curve25519 — быстрая и безопасная верификация.' : 'Application integrity manifest signing. Elliptic curve Curve25519 — fast and secure verification.' },
          { title: 'SHA-256 / CRC-16', tag: ru ? 'Целостность' : 'Integrity',
            desc: ru ? 'SHA-256 для хэширования файлов и контента. CRC-16 для быстрой проверки целостности символьного шифра. Constant-time сравнение против timing-атак.' : 'SHA-256 for file and content hashing. CRC-16 for quick symbol cipher integrity. Constant-time comparison against timing attacks.' },
        ].map((item, i) => (
          <div key={i} className="p-4 rounded-xl bg-bg-card border border-[var(--border-subtle)]">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-sm font-semibold text-text-primary font-mono">{item.title}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-accent-primary/10 text-accent-primary">{item.tag}</span>
            </div>
            <p className="text-sm text-text-muted leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>

      {/* Stego techniques */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        {[
          { title: 'LSB Steganography', tag: ru ? 'Стеганография' : 'Steganography',
            desc: ru ? 'Модификация младшего бита (LSB) каждого пикселя RGB. Де-фильтрация PNG scanlines перед модификацией, запись с фильтром None — исключает каскадные артефакты.' : 'Least Significant Bit modification of each RGB pixel. PNG scanline de-filtering before modification, None filter output — eliminates cascading artifacts.' },
          { title: ru ? 'Пермутационный шифр' : 'Permutation Cipher', tag: ru ? 'Символьный шифр' : 'Symbol Cipher',
            desc: ru ? 'Fisher-Yates перемешивание 256-символьной таблицы через HMAC-SHA512 keystream. Без отпечатка — 256! (≈10⁵⁰⁷) вариантов. Composable: двойная/тройная пермутация для усиленных уровней.' : 'Fisher-Yates shuffle of 256-symbol table via HMAC-SHA512 keystream. Without fingerprint — 256! (≈10⁵⁰⁷) variants. Composable: double/triple permutation for hardened levels.' },
        ].map((item, i) => (
          <div key={i} className="p-4 rounded-xl bg-bg-card border border-[var(--border-subtle)]">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-sm font-semibold text-text-primary font-mono">{item.title}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-accent-secondary/10 text-accent-secondary">{item.tag}</span>
            </div>
            <p className="text-sm text-text-muted leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>

      {/* Architecture principles — table */}
      <div>
        <h2 className="text-lg sm:text-xl font-semibold text-text-primary mb-4">
          {ru ? 'Архитектурные принципы' : 'Architecture Principles'}
        </h2>
        <div className="rounded-xl overflow-hidden border border-[var(--border-subtle)]">
          <table className="w-full">
            <thead>
              <tr className="bg-accent-primary/8">
                <th className="text-left px-4 py-2.5 text-sm font-semibold text-accent-primary w-[180px]">
                  {ru ? 'Принцип' : 'Principle'}
                </th>
                <th className="text-left px-4 py-2.5 text-sm font-semibold text-text-primary">
                  {ru ? 'Реализация' : 'Implementation'}
                </th>
              </tr>
            </thead>
            <tbody>
              {[
                { key: 'Zero Trust', val: ru ? 'Не доверяем каналу передачи — шифруем всё' : 'Don\'t trust the channel — encrypt everything' },
                { key: 'Defense in Depth', val: ru ? 'До 3 независимых слоёв шифрования' : 'Up to 3 independent encryption layers' },
                { key: 'Encrypt-then-MAC', val: ru ? 'HMAC проверяется ДО расшифровки' : 'HMAC verified BEFORE decryption' },
                { key: 'Key Separation', val: ru ? 'Уникальный ключ для каждого слоя (HKDF)' : 'Unique key per layer (HKDF)' },
                { key: 'Constant-time', val: ru ? 'timingSafeEqual против timing-атак' : 'timingSafeEqual against timing attacks' },
                { key: 'Air-gapped', val: ru ? 'Нулевой сетевой доступ — полный офлайн' : 'Zero network access — fully offline' },
                { key: 'Memory Safety', val: ru ? 'Очистка буферов после операций' : 'Buffer wipe after operations' },
                { key: 'Code Signing', val: ru ? 'Ed25519 подпись манифеста файлов' : 'Ed25519 file manifest signature' },
              ].map((item, i) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-bg-card' : 'bg-bg-secondary/50'}>
                  <td className="px-4 py-2.5 text-sm font-mono font-semibold text-accent-primary">{item.key}</td>
                  <td className="px-4 py-2.5 text-sm text-text-secondary">{item.val}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
);

/* ---- Steganography Tab ---- */

const StegoTab: React.FC<{ ru: boolean }> = ({ ru }) => (
  <div className="space-y-6 sm:space-y-8">
    <div>
      <h2 className="text-lg sm:text-xl font-semibold text-text-primary mb-2">
        {ru ? 'Стеганография — скрой секрет внутри файла' : 'Steganography — hide a secret inside a file'}
      </h2>
      <p className="text-base text-text-secondary leading-relaxed">
        {ru
          ? 'Запечатайте текст или файл внутри обычного изображения. Картинка выглядит и открывается как обычно — никто не заподозрит, что внутри скрыт секрет.'
          : 'Seal text or a file inside an ordinary image. The picture looks and opens normally — no one will suspect it carries a hidden secret.'}
      </p>
    </div>

    {/* Flow */}
    <div className="p-5 rounded-xl bg-bg-card border border-[var(--border-subtle)]">
      <h3 className="text-sm font-semibold text-text-primary mb-4">
        {ru ? 'Процесс запечатывания' : 'Sealing process'}
      </h3>
      <div className="flex items-center gap-2 text-xs">
        {[
          { label: ru ? 'Контейнер' : 'Container', sub: 'PNG / JPG / WAV', icon: <FileImage className="w-4 h-4" /> },
          { label: '+' },
          { label: ru ? 'Секрет' : 'Secret', sub: ru ? 'текст / файл' : 'text / file', icon: <FileText className="w-4 h-4" /> },
          { label: '+' },
          { label: ru ? 'Пароль' : 'Password', sub: '', icon: <KeyRound className="w-4 h-4" /> },
          { label: '→' },
          { label: ru ? 'Файл с секретом' : 'File with secret', sub: ru ? 'выглядит обычно' : 'looks normal', icon: <EyeOff className="w-4 h-4" /> },
        ].map((s, i) => (
          s.icon ? (
            <div key={i} className="flex-1 p-3 rounded-lg bg-bg-secondary text-center">
              <div className="flex justify-center mb-1 text-accent-primary">{s.icon}</div>
              <p className="font-medium text-text-primary">{s.label}</p>
              {s.sub && <p className="text-sm text-text-muted mt-0.5">{s.sub}</p>}
            </div>
          ) : (
            <span key={i} className="text-text-muted font-bold text-lg">{s.label}</span>
          )
        ))}
      </div>
    </div>

    {/* Methods */}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
      <div className="p-4 rounded-xl bg-bg-card border border-[var(--border-subtle)]">
        <h4 className="text-sm font-semibold text-text-primary mb-2">PNG — LSB</h4>
        <p className="text-base text-text-secondary leading-relaxed">
          {ru
            ? 'Изменяет младший бит каждого пикселя. Разница ±1 невидима глазу. Картинка остаётся идентичной.'
            : 'Modifies the least significant bit of each pixel. ±1 difference is invisible to the eye. Image stays identical.'}
        </p>
      </div>
      <div className="p-4 rounded-xl bg-bg-card border border-[var(--border-subtle)]">
        <h4 className="text-sm font-semibold text-text-primary mb-2">{ru ? 'Другие форматы' : 'Other formats'}</h4>
        <p className="text-base text-text-secondary leading-relaxed">
          {ru
            ? 'JPG, WAV, PDF, MP4, ZIP — данные добавляются после валидного контента. Файл работает как обычно.'
            : 'JPG, WAV, PDF, MP4, ZIP — data appended after valid content. File works normally.'}
        </p>
      </div>
    </div>

    {/* Supported */}
    <div className="p-4 rounded-xl bg-bg-card border border-[var(--border-subtle)]">
      <h4 className="text-sm font-semibold text-text-secondary uppercase tracking-wider mb-3">
        {ru ? 'Поддерживаемые форматы' : 'Supported formats'}
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm text-text-muted">
        <span>PNG, JPG, BMP, TIFF</span>
        <span>MP3, WAV, FLAC</span>
        <span>PDF, MP4, AVI, ZIP</span>
      </div>
    </div>
  </div>
);

/* ---- Cipher Tab ---- */

const CipherTab: React.FC<{ ru: boolean }> = ({ ru }) => (
  <div className="space-y-6 sm:space-y-8">
    <div>
      <h2 className="text-lg sm:text-xl font-semibold text-text-primary mb-2">
        {ru ? 'Символьный шифр — текст и файлы в Braille-коде' : 'Symbol Cipher — text and files as Braille code'}
      </h2>
      <p className="text-base text-text-secondary leading-relaxed">
        {ru
          ? 'Превратите любой текст или файл (exe, pdf, zip...) в строку из Unicode-символов. Копируйте куда угодно — мессенджеры, email, бумага. Для расшифровки нужен пароль и отпечаток.'
          : 'Turn any text or file (exe, pdf, zip...) into a Unicode symbol string. Copy anywhere — messengers, email, paper. Decryption requires both password and fingerprint.'}
      </p>
    </div>

    {/* Two keys */}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
      <div className="p-4 rounded-xl bg-bg-card border border-purple-500/20">
        <div className="flex items-center gap-2 mb-2">
          <KeyRound className="w-4 h-4 text-purple-500" />
          <span className="text-sm font-semibold text-purple-500">{ru ? 'Пароль' : 'Password'}</span>
        </div>
        <p className="text-base text-text-secondary leading-relaxed">
          {ru ? 'Шифрует содержимое (AES-256-GCM). Без пароля — ошибка аутентификации.' : 'Encrypts content (AES-256-GCM). Without it — authentication error.'}
        </p>
      </div>
      <div className="p-4 rounded-xl bg-bg-card border border-purple-500/20">
        <div className="flex items-center gap-2 mb-2">
          <Fingerprint className="w-4 h-4 text-purple-500" />
          <span className="text-sm font-semibold text-purple-500">{ru ? 'Отпечаток' : 'Fingerprint'}</span>
        </div>
        <p className="text-base text-text-secondary leading-relaxed">
          {ru ? 'Перемешивает маппинг символ↔байт. Без отпечатка — мусор вместо данных.' : 'Shuffles symbol↔byte mapping. Without it — garbage instead of data.'}
        </p>
      </div>
    </div>

    {/* Visual example */}
    <div className="p-5 rounded-xl bg-bg-card border border-[var(--border-subtle)]">
      <h3 className="text-sm font-semibold text-text-primary mb-3">
        {ru ? 'Пример' : 'Example'}
      </h3>
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <span className="text-sm text-text-muted w-16 shrink-0 pt-1">{ru ? 'Вход:' : 'Input:'}</span>
          <span className="text-sm text-text-primary">Hello world!</span>
        </div>
        <div className="flex items-start gap-3">
          <span className="text-sm text-text-muted w-16 shrink-0 pt-1">{ru ? 'Выход:' : 'Output:'}</span>
          <span className="text-sm text-text-primary break-all leading-relaxed tracking-wider">ᚠᚱᚢ⠗⠼⢥⠶⣌⣌⢯⠞⠽⠝⣔⢟⢲⣔⡦⢏⠯⣕⢨⢊⣱...ᚢᚱᚠ</span>
        </div>
      </div>
    </div>

    {/* File support */}
    <div className="p-4 rounded-xl bg-bg-card border border-[var(--border-subtle)]">
      <div className="flex items-center gap-2 mb-2">
        <Hash className="w-4 h-4 text-accent-primary" />
        <h4 className="text-sm font-semibold text-text-primary">
          {ru ? 'Шифрование файлов' : 'File encryption'}
        </h4>
      </div>
      <p className="text-base text-text-secondary leading-relaxed">
        {ru
          ? 'Любой файл (exe, pdf, jpg, zip) → зашифрованная .txt строка. Имя и расширение файла сохраняются внутри шифра. При расшифровке файл восстанавливается с оригинальным именем.'
          : 'Any file (exe, pdf, jpg, zip) → encrypted .txt string. Filename and extension preserved inside the cipher. On decryption, the file is restored with its original name.'}
      </p>
    </div>
  </div>
);

/* ---- QR Tab ---- */

const QRTab: React.FC<{ ru: boolean }> = ({ ru }) => (
  <div className="space-y-6 sm:space-y-8">
    <div>
      <h2 className="text-lg sm:text-xl font-semibold text-text-primary mb-2">
        {ru ? 'QR Сейф — зашифрованные QR-коды' : 'QR Vault — encrypted QR codes'}
      </h2>
      <p className="text-base text-text-secondary leading-relaxed">
        {ru
          ? 'Создайте QR-код с зашифрованным сообщением. Только тот, кто знает пароль, сможет его прочитать. Сохраняйте как PNG или SVG.'
          : 'Create a QR code with an encrypted message. Only someone with the password can read it. Save as PNG or SVG.'}
      </p>
    </div>

    {/* Flow */}
    <div className="p-5 rounded-xl bg-bg-card border border-[var(--border-subtle)]">
      <div className="flex items-center gap-3 text-xs">
        <div className="flex-1 p-3 rounded-lg bg-bg-secondary text-center">
          <p className="font-medium text-text-primary">{ru ? 'Текст' : 'Text'}</p>
          <p className="text-sm text-text-muted">{ru ? 'ваше сообщение' : 'your message'}</p>
        </div>
        <ArrowRight className="w-4 h-4 text-text-muted shrink-0" />
        <div className="flex-1 p-3 rounded-lg bg-bg-secondary text-center">
          <p className="font-medium text-text-primary">AES-256</p>
          <p className="text-sm text-text-muted">{ru ? 'шифрование' : 'encryption'}</p>
        </div>
        <ArrowRight className="w-4 h-4 text-text-muted shrink-0" />
        <div className="flex-1 p-3 rounded-lg bg-bg-secondary text-center">
          <p className="font-medium text-text-primary">QR</p>
          <p className="text-sm text-text-muted">{ru ? 'генерация' : 'generation'}</p>
        </div>
        <ArrowRight className="w-4 h-4 text-text-muted shrink-0" />
        <div className="flex-1 p-3 rounded-lg bg-bg-secondary text-center">
          <p className="font-medium text-text-primary">PNG / SVG</p>
          <p className="text-sm text-text-muted">{ru ? 'сохранение' : 'save'}</p>
        </div>
      </div>
    </div>

    {/* Features */}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
      <div className="p-4 rounded-xl bg-bg-card border border-[var(--border-subtle)]">
        <h4 className="text-sm font-semibold text-text-primary mb-2">{ru ? 'Создать' : 'Create'}</h4>
        <p className="text-base text-text-secondary leading-relaxed">
          {ru ? 'Введите текст и пароль → получите QR-код. Сохраните как PNG (для печати) или SVG (для масштабирования).' : 'Enter text and password → get QR code. Save as PNG (for print) or SVG (for scaling).'}
        </p>
      </div>
      <div className="p-4 rounded-xl bg-bg-card border border-[var(--border-subtle)]">
        <h4 className="text-sm font-semibold text-text-primary mb-2">{ru ? 'Сканировать' : 'Scan'}</h4>
        <p className="text-base text-text-secondary leading-relaxed">
          {ru ? 'Загрузите изображение с QR-кодом (скриншот или фото) → введите пароль → получите расшифрованный текст.' : 'Load an image with QR code (screenshot or photo) → enter password → get decrypted text.'}
        </p>
      </div>
    </div>
  </div>
);

export default FeaturesScreen;
