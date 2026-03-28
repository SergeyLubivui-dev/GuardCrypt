<p align="center">
  <img src="assets/icon.png" width="128" height="128" alt="GuardCrypt logo">
</p>

<h1 align="center">GuardCrypt (VibeCrypt)</h1>

<p align="center">
  <strong>Hide in plain sight.</strong><br>
  Steganography + multi-layer encryption desktop &amp; mobile app.
</p>

<p align="center">
  <a href="#features">Features</a> &bull;
  <a href="#installation">Installation</a> &bull;
  <a href="#how-it-works">How It Works</a> &bull;
  <a href="#security">Security</a> &bull;
  <a href="#build-from-source">Build</a> &bull;
  <a href="#license">License</a>
</p>

<p align="center">
  <a href="docs/README_RU.md">Русский</a> &bull;
  <a href="docs/README_BY.md">Беларуская</a> &bull;
  <a href="docs/README_CN.md">中文</a> &bull;
  <a href="docs/README_JP.md">日本語</a>
</p>

---

## What is GuardCrypt?

GuardCrypt lets you hide encrypted messages and files inside ordinary-looking files — images, audio, PDFs, archives. The container files look and work normally, but carry your secret inside. Only the person with the right password can reveal it.

**100% offline. Your data never leaves your device.**

## Features

- **Steganography** — hide data inside PNG (LSB), JPEG, GIF, TIFF, BMP, WAV, MP3, MP4, AVI, PDF, ZIP
- **Multi-layer encryption** — up to 3 layers: AES-256-GCM → ChaCha20-Poly1305 → XSalsa20-Poly1305
- **QR Vault** — generate and scan encrypted QR codes
- **Standalone Cipher** — encrypt/decrypt files and text without steganography
- **Cross-platform** — Windows (Electron) + Android (Capacitor)
- **No telemetry** — zero analytics, zero tracking, zero network calls

## Protection Levels

| Level | Algorithms | KDF | Noise |
|-------|-----------|-----|-------|
| **Standard** | AES-256-GCM | PBKDF2-SHA512 (600k iter) | — |
| **Hardened** | AES-256-GCM + ChaCha20-Poly1305 | Argon2id (64 MB, 3 iter) | 16–256 KB |
| **Paranoid** | AES-256-GCM + ChaCha20 + XSalsa20 | Argon2id (256 MB, 6 iter) | 256 KB–2 MB × 3–7 blocks |

## Installation

### Download

Go to [**Releases**](https://github.com/SergeyLubivui-dev/GuardCrypt/releases) and download:

- **Windows** — `GuardCrypt-win-x64.zip` (unpack and run `electron.exe`)
- **Android** — `GuardCrypt.apk`

### Build from Source

```bash
# Clone
git clone https://github.com/SergeyLubivui-dev/GuardCrypt.git
cd VibeCrypt

# Install dependencies
npm install

# Development
npm run dev

# Production build
npm run build

# Package (Electron)
npm run package
```

**Requirements:** Node.js 18+, npm 9+

## How It Works

1. **Choose a container** — pick any regular file (photo, audio, document)
2. **Add your secret** — type a message or select a file to hide
3. **Set a password** — create a strong password to protect your data
4. **Done** — the file looks exactly the same but carries a hidden payload

### Extraction

1. Open the sealed file in GuardCrypt
2. Enter the password
3. Get your original data back

## Security

- All encryption runs **locally** — nothing is sent over the network
- Military-grade encryption: **AES-256-GCM**, **ChaCha20-Poly1305**, **XSalsa20-Poly1305**
- Key derivation: **PBKDF2-SHA512** or **Argon2id** (memory-hard)
- Noise padding defeats statistical analysis
- Passwords are **never stored** — derived keys are held in memory only during operations
- Clipboard auto-clears after **30 seconds**
- **Ed25519** digital signature verifies build integrity at startup
- Electron security: sandbox enabled, context isolation, strict CSP

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop | Electron 33 |
| Mobile | Capacitor 6 |
| UI | React 18 + Tailwind CSS + Framer Motion |
| Crypto | TweetNaCl.js, Argon2 (native), Web Crypto API |
| Build | Webpack 5, TypeScript 5, electron-builder |

## Project Structure

```
src/
├── crypto/       # Encryption, KDF, envelope format, workers
├── main/         # Electron main process, IPC, preload
├── qr/           # QR code generation and scanning
├── renderer/     # React UI, components, hooks, i18n
├── security/     # Build integrity verification (Ed25519)
├── stego/        # Steganography engines (PNG LSB, JPEG, generic)
└── types/        # Shared TypeScript interfaces
```

## License

This project is provided as-is for personal and educational use.

---

<p align="center">Made with privacy in mind.</p>
