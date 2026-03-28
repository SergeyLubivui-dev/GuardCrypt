<p align="center">
  <img src="../assets/icon.png" width="128" height="128" alt="GuardCrypt ロゴ">
</p>

<h1 align="center">GuardCrypt (VibeCrypt)</h1>

<p align="center">
  <strong>見えないところに隠す。</strong><br>
  ステガノグラフィー + 多層暗号化デスクトップ＆モバイルアプリ。
</p>

<p align="center">
  <a href="../README.md">English</a> &bull;
  <a href="README_RU.md">Русский</a> &bull;
  <a href="README_BY.md">Беларуская</a> &bull;
  <a href="README_CN.md">中文</a>
</p>

---

## GuardCryptとは？

GuardCryptは、暗号化されたメッセージやファイルを普通のファイル（画像、音声、PDF、アーカイブ）の中に隠すことができます。コンテナファイルは見た目も機能も通常通りですが、内部にあなたの秘密を運んでいます。正しいパスワードを持つ人だけがそれを取り出せます。

**100%オフライン。データはデバイスから一切外に出ません。**

## 機能

- **ステガノグラフィー** — PNG（LSB）、JPEG、GIF、TIFF、BMP、WAV、MP3、MP4、AVI、PDF、ZIPにデータを隠蔽
- **多層暗号化** — 最大3層：AES-256-GCM → ChaCha20-Poly1305 → XSalsa20-Poly1305
- **QRボールト** — 暗号化QRコードの生成とスキャン
- **スタンドアロン暗号化** — ステガノグラフィーなしでファイルとテキストを暗号化/復号
- **クロスプラットフォーム** — Windows（Electron）+ Android（Capacitor）
- **テレメトリなし** — 分析ゼロ、追跡ゼロ、ネットワーク呼び出しゼロ

## 保護レベル

| レベル | アルゴリズム | KDF | ノイズ |
|--------|------------|-----|--------|
| **標準** | AES-256-GCM | PBKDF2-SHA512（60万回） | — |
| **強化** | AES-256-GCM + ChaCha20-Poly1305 | Argon2id（64 MB、3回） | 16–256 KB |
| **パラノイド** | AES-256-GCM + ChaCha20 + XSalsa20 | Argon2id（256 MB、6回） | 256 KB–2 MB × 3–7ブロック |

## インストール

### ダウンロード

[**Releases**](https://github.com/SergeyLubivui-dev/GuardCrypt/releases)からダウンロード：

- **Windows** — `GuardCrypt-win-x64.zip`（解凍して`electron.exe`を実行）
- **Android** — `GuardCrypt.apk`

### ソースからビルド

```bash
git clone https://github.com/SergeyLubivui-dev/GuardCrypt.git
cd VibeCrypt
npm install
npm run dev        # 開発モード
npm run build      # プロダクションビルド
npm run package    # パッケージ化（Electron）
```

**要件：** Node.js 18+、npm 9+

## 仕組み

1. **コンテナを選択** — 普通のファイル（写真、音声、ドキュメント）を選ぶ
2. **秘密を追加** — メッセージを入力するか、隠したいファイルを選択
3. **パスワードを設定** — データを保護する強力なパスワードを作成
4. **完了** — ファイルは見た目が全く同じですが、隠されたペイロードを運んでいます

## セキュリティ

- すべての暗号化は**ローカル**で実行 — ネットワーク経由でデータは送信されません
- 軍事グレードの暗号化：**AES-256-GCM**、**ChaCha20-Poly1305**、**XSalsa20-Poly1305**
- 鍵導出：**PBKDF2-SHA512**または**Argon2id**（GPU攻撃耐性）
- ノイズパディングが統計分析を防止
- パスワードは**一切保存されません** — 派生キーは操作中のみメモリに存在
- クリップボードは**30秒**後に自動クリア
- **Ed25519**デジタル署名が起動時にビルドの整合性を検証

## 技術スタック

| レイヤー | 技術 |
|----------|------|
| デスクトップ | Electron 33 |
| モバイル | Capacitor 6 |
| UI | React 18 + Tailwind CSS + Framer Motion |
| 暗号 | TweetNaCl.js、Argon2（ネイティブ）、Web Crypto API |
| ビルド | Webpack 5、TypeScript 5、electron-builder |

## ライセンス

本プロジェクトは個人および教育目的で現状のまま提供されます。

---

<p align="center">プライバシーを念頭に構築。</p>
