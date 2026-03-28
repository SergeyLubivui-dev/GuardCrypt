<p align="center">
  <img src="../assets/icon.png" width="128" height="128" alt="GuardCrypt 标志">
</p>

<h1 align="center">GuardCrypt (VibeCrypt)</h1>

<p align="center">
  <strong>隐于无形。</strong><br>
  隐写术 + 多层加密桌面和移动应用程序。
</p>

<p align="center">
  <a href="../README.md">English</a> &bull;
  <a href="README_RU.md">Русский</a> &bull;
  <a href="README_BY.md">Беларуская</a> &bull;
  <a href="README_JP.md">日本語</a>
</p>

---

## 什么是 GuardCrypt？

GuardCrypt 允许您将加密的消息和文件隐藏在普通文件中——图像、音频、PDF、压缩包。容器文件的外观和功能完全正常，但内部承载着您的秘密。只有拥有正确密码的人才能提取它。

**100% 离线运行。您的数据永远不会离开您的设备。**

## 功能特性

- **隐写术** — 在 PNG（LSB）、JPEG、GIF、TIFF、BMP、WAV、MP3、MP4、AVI、PDF、ZIP 中隐藏数据
- **多层加密** — 最多3层：AES-256-GCM → ChaCha20-Poly1305 → XSalsa20-Poly1305
- **QR 保险库** — 生成和扫描加密的 QR 码
- **独立加密器** — 无需隐写术即可加密/解密文件和文本
- **跨平台** — Windows（Electron）+ Android（Capacitor）
- **零遥测** — 无分析、无追踪、无网络调用

## 保护级别

| 级别 | 算法 | 密钥派生 | 噪声 |
|------|------|---------|------|
| **标准** | AES-256-GCM | PBKDF2-SHA512（60万次迭代） | — |
| **强化** | AES-256-GCM + ChaCha20-Poly1305 | Argon2id（64 MB，3次迭代） | 16–256 KB |
| **偏执** | AES-256-GCM + ChaCha20 + XSalsa20 | Argon2id（256 MB，6次迭代） | 256 KB–2 MB × 3–7 块 |

## 安装

### 下载

前往 [**Releases**](https://github.com/SergeyLubivui-dev/GuardCrypt/releases) 下载：

- **Windows** — `GuardCrypt-win-x64.zip`（解压后运行 `electron.exe`）
- **Android** — `GuardCrypt.apk`

### 从源代码构建

```bash
git clone https://github.com/SergeyLubivui-dev/GuardCrypt.git
cd VibeCrypt
npm install
npm run dev        # 开发模式
npm run build      # 生产构建
npm run package    # 打包（Electron）
```

**要求：** Node.js 18+、npm 9+

## 工作原理

1. **选择容器** — 选择任何普通文件（照片、音频、文档）
2. **添加秘密** — 输入消息或选择要隐藏的文件
3. **设置密码** — 创建强密码来保护您的数据
4. **完成** — 文件看起来完全一样，但承载着隐藏的有效负载

## 安全性

- 所有加密均在**本地**运行——不会通过网络发送任何内容
- 军事级加密：**AES-256-GCM**、**ChaCha20-Poly1305**、**XSalsa20-Poly1305**
- 密钥派生：**PBKDF2-SHA512** 或 **Argon2id**（抗GPU攻击）
- 噪声填充对抗统计分析
- 密码**从不存储**——派生密钥仅在操作期间存在于内存中
- 剪贴板在 **30 秒**后自动清除
- **Ed25519** 数字签名在启动时验证构建完整性

## 技术栈

| 层 | 技术 |
|----|------|
| 桌面 | Electron 33 |
| 移动端 | Capacitor 6 |
| UI | React 18 + Tailwind CSS + Framer Motion |
| 密码学 | TweetNaCl.js、Argon2（原生）、Web Crypto API |
| 构建 | Webpack 5、TypeScript 5、electron-builder |

## 许可证

本项目按原样提供，仅供个人和教育使用。

---

<p align="center">以隐私为核心构建。</p>
