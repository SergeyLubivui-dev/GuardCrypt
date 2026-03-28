export const translations = {
  en: {
    // App
    appName: 'GuardCrypt',
    appVersion: 'v1.0',
    appTagline: 'Hide in plain sight.',

    // Navigation
    nav: {
      seal: 'Seal',
      extract: 'Extract',
      qrVault: 'QR Vault',
      cipher: 'Cipher',
      features: 'Home',
      settings: 'Settings',
    },

    // Home/Features page
    home: {
      title: 'Welcome to GuardCrypt',
      subtitle: 'Your personal tool for private communication',
      description:
        'GuardCrypt lets you hide encrypted messages and files inside ordinary-looking files. Images, audio, PDFs \u2014 they all look and work normally, but carry your secret inside. Only the person with the right key can reveal it.',

      // Purpose section
      purposeTitle: 'What is this for?',
      purposeItems: [
        {
          title: 'Private Messages',
          desc: 'Send confidential information hidden inside regular photos or documents. No one will know the file carries a secret.',
        },
        {
          title: 'Secure File Storage',
          desc: "Store sensitive files disguised as ordinary images or audio. Even if someone accesses your drive, they won't find anything suspicious.",
        },
        {
          title: 'QR Code Encryption',
          desc: 'Create encrypted QR codes that only your recipient can read. Perfect for sharing passwords or sensitive data in person.',
        },
      ],

      // How it works
      howItWorksTitle: 'How it works',
      howItWorksSteps: [
        {
          step: '1',
          title: 'Choose a container',
          desc: 'Pick any regular file \u2014 a photo, audio track, or document.',
        },
        {
          step: '2',
          title: 'Add your secret',
          desc: 'Type a message or select a file you want to hide.',
        },
        {
          step: '3',
          title: 'Set a password',
          desc: 'Create a strong password that will protect your data.',
        },
        {
          step: '4',
          title: 'Done',
          desc: 'Your file looks exactly the same, but now it carries a hidden message inside.',
        },
      ],

      // Security
      securityTitle: 'Security & Privacy',
      securityItems: [
        '100% offline \u2014 your data never leaves your computer',
        'Military-grade encryption (AES-256, ChaCha20)',
        'Passwords are never stored anywhere',
        'Clipboard auto-clears after 30 seconds',
        'No analytics, no tracking, no telemetry',
      ],

      // Protection levels
      levelsTitle: 'Protection Levels',
      levels: {
        standard: {
          name: 'Standard',
          desc: 'AES-256 encryption. Fast and reliable for everyday use.',
        },
        hardened: {
          name: 'Hardened',
          desc: 'Double-layer encryption with noise injection. For sensitive documents.',
        },
        paranoid: {
          name: 'Paranoid',
          desc: 'Triple-layer encryption with decoy messages. Maximum security.',
        },
      },

      // Supported formats
      formatsTitle: 'Supported Formats',
      formatCategories: {
        images: 'Images: PNG, JPG, BMP, TIFF',
        audio: 'Audio: MP3, WAV, FLAC',
        docs: 'Documents: PDF',
        video: 'Video: MP4, AVI',
        archives: 'Archives: ZIP',
      },
    },

    // Seal screen
    seal: {
      dropContainer: 'Drop container file here',
      orBrowse: 'or click to browse',
      secretType: 'Secret type',
      text: 'Text',
      file: 'File',
      enterSecret: 'Enter your secret message...',
      dropSecretFile: 'Drop secret file here',
      password: 'Password',
      enterPassword: 'Enter password...',
      protection: 'Protection Level',
      sealButton: 'SEAL',
      sealing: 'Sealing...',
      success: 'File sealed successfully!',
      savedTo: 'Saved to:',
      error: 'Sealing failed',
      // Protection levels
      standard: 'Standard',
      hardened: 'Hardened',
      paranoid: 'Paranoid',
      standardDesc: 'AES-256-GCM',
      hardenedDesc: 'Double encryption + Noise',
      paranoidDesc: 'Triple encryption + Decoy',
      // Paranoid extras
      decoyMessage: 'Decoy message (shown with wrong key)',
      decoyPassword: 'Decoy password',
    },

    // Extract screen
    extract: {
      dropFile: 'Drop sealed file here',
      orBrowse: 'or click to browse',
      password: 'Password',
      enterPassword: 'Enter password...',
      extractButton: 'EXTRACT',
      extracting: 'Extracting...',
      result: 'Result',
      copy: 'Copy',
      copied: 'Copied!',
      save: 'Save',
      clear: 'Clear',
      autoClearing: 'Clipboard clears in',
      seconds: 's',
      error: 'Extraction failed. Wrong password or corrupted file.',
      saveFile: 'Save extracted file',
      fileSaved: 'File saved successfully!',
    },

    // QR Vault screen
    qr: {
      createTab: 'Create QR',
      scanTab: 'Scan QR',
      enterMessage: 'Enter message to encrypt...',
      password: 'Password',
      enterPassword: 'Enter password...',
      generateButton: 'Generate QR',
      generating: 'Generating...',
      savePNG: 'Save PNG',
      saveSVG: 'Save SVG',
      dropQR: 'Drop QR code image here',
      orBrowse: 'or click to browse',
      decryptButton: 'Decrypt',
      decrypting: 'Decrypting...',
      decryptedMessage: 'Decrypted Message',
      error: 'Failed to decrypt QR code.',
      // CryptoGlyph
      cryptoGlyph: 'CryptoGlyph',
      glyphCreate: 'Create',
      glyphScan: 'Scan',
      fingerprint: 'Fingerprint',
      fingerprintPlaceholder: 'Enter secret fingerprint...',
      glyphGenerate: 'Generate CryptoGlyph',
      glyphDecode: 'Decrypt',
      glyphGenerating: 'Generating...',
      glyphDecrypting: 'Decrypting...',
      glyphScanError: 'Could not recognize CryptoGlyph',
      encryptedString: 'Encrypted string',
      pasteString: 'Paste encrypted string',
      copyString: 'Copy encrypted string',
      stringCopied: 'String copied!',
      copyHint: 'Copy this string. It works via copy-paste, screenshots, messengers \u2014 from anywhere.',
      protection: 'Protection Level',
      levelStandard: 'Standard',
      levelHardened: 'Hardened',
      levelParanoid: 'Paranoid',
      standardDesc: 'AES-256 \u2022 Quick encoding',
      hardenedDesc: 'Double encryption \u2022 Mixed symbols',
      paranoidDesc: 'Triple encryption \u2022 Noise injection',
      subtitle: 'Encrypt messages into QR codes and symbol strings',
      cameraSoon: 'Camera scan (coming soon)',
      chars: 'chars',
    },

    // Settings
    settings: {
      title: 'Settings',
      theme: 'Theme',
      dark: 'Dark',
      light: 'Light',
      language: 'Language',
      clipboardAutoClear: 'Clipboard auto-clear',
      clipboardTimeout: 'Timeout (seconds)',
      about: 'About',
      version: 'Version',
    },

    // Password strength
    password: {
      weak: 'Weak',
      fair: 'Fair',
      strong: 'Strong',
      excellent: 'Excellent',
      unbreakable: 'Unbreakable',
      entropy: 'Entropy',
      bits: 'bits',
      crackTime: 'Crack time',
    },

    // Status
    status: {
      ready: 'Ready',
      processing: 'Processing...',
      complete: 'Complete',
      error: 'Error',
    },

    // File info
    fileInfo: {
      name: 'Name',
      size: 'Size',
      type: 'Type',
      dimensions: 'Dimensions',
      capacity: 'Capacity',
      usage: 'Usage',
      overCapacity: 'File too large for this container',
    },

    // Common
    common: {
      cancel: 'Cancel',
      confirm: 'Confirm',
      close: 'Close',
      back: 'Back',
    },
  },

  ru: {
    // App
    appName: 'GuardCrypt',
    appVersion: 'v1.0',
    appTagline: '\u0421\u043a\u0440\u044b\u0432\u0430\u0439 \u043d\u0430 \u0432\u0438\u0434\u043d\u043e\u043c \u043c\u0435\u0441\u0442\u0435.',

    // Navigation
    nav: {
      seal: '\u0417\u0430\u043f\u0435\u0447\u0430\u0442\u0430\u0442\u044c',
      extract: '\u0418\u0437\u0432\u043b\u0435\u0447\u044c',
      qrVault: 'QR \u0421\u0435\u0439\u0444',
      cipher: '\u0428\u0438\u0444\u0440',
      features: '\u0413\u043b\u0430\u0432\u043d\u0430\u044f',
      settings: '\u041d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438',
    },

    // Home/Features page
    home: {
      title: '\u0414\u043e\u0431\u0440\u043e \u043f\u043e\u0436\u0430\u043b\u043e\u0432\u0430\u0442\u044c \u0432 GuardCrypt',
      subtitle: '\u0412\u0430\u0448 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u043b\u044c\u043d\u044b\u0439 \u0438\u043d\u0441\u0442\u0440\u0443\u043c\u0435\u043d\u0442 \u0434\u043b\u044f \u043f\u0440\u0438\u0432\u0430\u0442\u043d\u043e\u0433\u043e \u043e\u0431\u0449\u0435\u043d\u0438\u044f',
      description:
        'GuardCrypt \u043f\u043e\u0437\u0432\u043e\u043b\u044f\u0435\u0442 \u0441\u043a\u0440\u044b\u0432\u0430\u0442\u044c \u0437\u0430\u0448\u0438\u0444\u0440\u043e\u0432\u0430\u043d\u043d\u044b\u0435 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f \u0438 \u0444\u0430\u0439\u043b\u044b \u0432\u043d\u0443\u0442\u0440\u0438 \u043e\u0431\u044b\u0447\u043d\u044b\u0445 \u0444\u0430\u0439\u043b\u043e\u0432. \u0418\u0437\u043e\u0431\u0440\u0430\u0436\u0435\u043d\u0438\u044f, \u0430\u0443\u0434\u0438\u043e, PDF \u2014 \u0432\u0441\u0451 \u0432\u044b\u0433\u043b\u044f\u0434\u0438\u0442 \u0438 \u0440\u0430\u0431\u043e\u0442\u0430\u0435\u0442 \u043a\u0430\u043a \u043e\u0431\u044b\u0447\u043d\u043e, \u043d\u043e \u043d\u0435\u0441\u0451\u0442 \u0432\u0430\u0448 \u0441\u0435\u043a\u0440\u0435\u0442 \u0432\u043d\u0443\u0442\u0440\u0438. \u0422\u043e\u043b\u044c\u043a\u043e \u0442\u043e\u0442, \u043a\u0442\u043e \u0437\u043d\u0430\u0435\u0442 \u043a\u043b\u044e\u0447, \u0441\u043c\u043e\u0436\u0435\u0442 \u0435\u0433\u043e \u0440\u0430\u0441\u043a\u0440\u044b\u0442\u044c.',

      purposeTitle: '\u0414\u043b\u044f \u0447\u0435\u0433\u043e \u044d\u0442\u043e?',
      purposeItems: [
        {
          title: '\u041f\u0440\u0438\u0432\u0430\u0442\u043d\u044b\u0435 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f',
          desc: '\u041e\u0442\u043f\u0440\u0430\u0432\u043b\u044f\u0439\u0442\u0435 \u043a\u043e\u043d\u0444\u0438\u0434\u0435\u043d\u0446\u0438\u0430\u043b\u044c\u043d\u0443\u044e \u0438\u043d\u0444\u043e\u0440\u043c\u0430\u0446\u0438\u044e, \u0441\u043a\u0440\u044b\u0442\u0443\u044e \u0432\u043d\u0443\u0442\u0440\u0438 \u043e\u0431\u044b\u0447\u043d\u044b\u0445 \u0444\u043e\u0442\u043e\u0433\u0440\u0430\u0444\u0438\u0439 \u0438\u043b\u0438 \u0434\u043e\u043a\u0443\u043c\u0435\u043d\u0442\u043e\u0432. \u041d\u0438\u043a\u0442\u043e \u043d\u0435 \u0443\u0437\u043d\u0430\u0435\u0442, \u0447\u0442\u043e \u0444\u0430\u0439\u043b \u043d\u0435\u0441\u0451\u0442 \u0441\u0435\u043a\u0440\u0435\u0442.',
        },
        {
          title: '\u0411\u0435\u0437\u043e\u043f\u0430\u0441\u043d\u043e\u0435 \u0445\u0440\u0430\u043d\u0435\u043d\u0438\u0435',
          desc: '\u0425\u0440\u0430\u043d\u0438\u0442\u0435 \u0432\u0430\u0436\u043d\u044b\u0435 \u0444\u0430\u0439\u043b\u044b, \u0437\u0430\u043c\u0430\u0441\u043a\u0438\u0440\u043e\u0432\u0430\u043d\u043d\u044b\u0435 \u043f\u043e\u0434 \u043e\u0431\u044b\u0447\u043d\u044b\u0435 \u0438\u0437\u043e\u0431\u0440\u0430\u0436\u0435\u043d\u0438\u044f \u0438\u043b\u0438 \u0430\u0443\u0434\u0438\u043e. \u0414\u0430\u0436\u0435 \u0435\u0441\u043b\u0438 \u043a\u0442\u043e-\u0442\u043e \u043f\u043e\u043b\u0443\u0447\u0438\u0442 \u0434\u043e\u0441\u0442\u0443\u043f \u043a \u0432\u0430\u0448\u0435\u043c\u0443 \u0434\u0438\u0441\u043a\u0443, \u043e\u043d \u043d\u0435 \u043d\u0430\u0439\u0434\u0451\u0442 \u043d\u0438\u0447\u0435\u0433\u043e \u043f\u043e\u0434\u043e\u0437\u0440\u0438\u0442\u0435\u043b\u044c\u043d\u043e\u0433\u043e.',
        },
        {
          title: '\u0428\u0438\u0444\u0440\u043e\u0432\u0430\u043d\u0438\u0435 QR-\u043a\u043e\u0434\u043e\u0432',
          desc: '\u0421\u043e\u0437\u0434\u0430\u0432\u0430\u0439\u0442\u0435 \u0437\u0430\u0448\u0438\u0444\u0440\u043e\u0432\u0430\u043d\u043d\u044b\u0435 QR-\u043a\u043e\u0434\u044b, \u043a\u043e\u0442\u043e\u0440\u044b\u0435 \u043c\u043e\u0436\u0435\u0442 \u043f\u0440\u043e\u0447\u0438\u0442\u0430\u0442\u044c \u0442\u043e\u043b\u044c\u043a\u043e \u0432\u0430\u0448 \u043f\u043e\u043b\u0443\u0447\u0430\u0442\u0435\u043b\u044c. \u0418\u0434\u0435\u0430\u043b\u044c\u043d\u043e \u0434\u043b\u044f \u043f\u0435\u0440\u0435\u0434\u0430\u0447\u0438 \u043f\u0430\u0440\u043e\u043b\u0435\u0439 \u0438\u043b\u0438 \u0434\u0430\u043d\u043d\u044b\u0445 \u043f\u0440\u0438 \u043b\u0438\u0447\u043d\u043e\u0439 \u0432\u0441\u0442\u0440\u0435\u0447\u0435.',
        },
      ],

      howItWorksTitle: '\u041a\u0430\u043a \u044d\u0442\u043e \u0440\u0430\u0431\u043e\u0442\u0430\u0435\u0442',
      howItWorksSteps: [
        {
          step: '1',
          title: '\u0412\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u043a\u043e\u043d\u0442\u0435\u0439\u043d\u0435\u0440',
          desc: '\u0412\u043e\u0437\u044c\u043c\u0438\u0442\u0435 \u043b\u044e\u0431\u043e\u0439 \u043e\u0431\u044b\u0447\u043d\u044b\u0439 \u0444\u0430\u0439\u043b \u2014 \u0444\u043e\u0442\u043e, \u0430\u0443\u0434\u0438\u043e\u0437\u0430\u043f\u0438\u0441\u044c \u0438\u043b\u0438 \u0434\u043e\u043a\u0443\u043c\u0435\u043d\u0442.',
        },
        {
          step: '2',
          title: '\u0414\u043e\u0431\u0430\u0432\u044c\u0442\u0435 \u0441\u0435\u043a\u0440\u0435\u0442',
          desc: '\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435 \u0438\u043b\u0438 \u0432\u044b\u0431\u0435\u0440\u0438\u0442\u0435 \u0444\u0430\u0439\u043b, \u043a\u043e\u0442\u043e\u0440\u044b\u0439 \u0445\u043e\u0442\u0438\u0442\u0435 \u0441\u043a\u0440\u044b\u0442\u044c.',
        },
        {
          step: '3',
          title: '\u0417\u0430\u0434\u0430\u0439\u0442\u0435 \u043f\u0430\u0440\u043e\u043b\u044c',
          desc: '\u0421\u043e\u0437\u0434\u0430\u0439\u0442\u0435 \u043d\u0430\u0434\u0451\u0436\u043d\u044b\u0439 \u043f\u0430\u0440\u043e\u043b\u044c \u0434\u043b\u044f \u0437\u0430\u0449\u0438\u0442\u044b \u0434\u0430\u043d\u043d\u044b\u0445.',
        },
        {
          step: '4',
          title: '\u0413\u043e\u0442\u043e\u0432\u043e',
          desc: '\u0424\u0430\u0439\u043b \u0432\u044b\u0433\u043b\u044f\u0434\u0438\u0442 \u0442\u043e\u0447\u043d\u043e \u0442\u0430\u043a \u0436\u0435, \u043d\u043e \u0442\u0435\u043f\u0435\u0440\u044c \u043d\u0435\u0441\u0451\u0442 \u0441\u043a\u0440\u044b\u0442\u043e\u0435 \u043f\u043e\u0441\u043b\u0430\u043d\u0438\u0435 \u0432\u043d\u0443\u0442\u0440\u0438.',
        },
      ],

      securityTitle: '\u0411\u0435\u0437\u043e\u043f\u0430\u0441\u043d\u043e\u0441\u0442\u044c \u0438 \u043f\u0440\u0438\u0432\u0430\u0442\u043d\u043e\u0441\u0442\u044c',
      securityItems: [
        '100% \u043e\u0444\u043b\u0430\u0439\u043d \u2014 \u0434\u0430\u043d\u043d\u044b\u0435 \u043d\u0438\u043a\u043e\u0433\u0434\u0430 \u043d\u0435 \u043f\u043e\u043a\u0438\u0434\u0430\u044e\u0442 \u0432\u0430\u0448 \u043a\u043e\u043c\u043f\u044c\u044e\u0442\u0435\u0440',
        '\u0428\u0438\u0444\u0440\u043e\u0432\u0430\u043d\u0438\u0435 \u0432\u043e\u0435\u043d\u043d\u043e\u0433\u043e \u0443\u0440\u043e\u0432\u043d\u044f (AES-256, ChaCha20)',
        '\u041f\u0430\u0440\u043e\u043b\u0438 \u043d\u0438\u0433\u0434\u0435 \u043d\u0435 \u0441\u043e\u0445\u0440\u0430\u043d\u044f\u044e\u0442\u0441\u044f',
        '\u0411\u0443\u0444\u0435\u0440 \u043e\u0431\u043c\u0435\u043d\u0430 \u0430\u0432\u0442\u043e\u043e\u0447\u0438\u0449\u0430\u0435\u0442\u0441\u044f \u0447\u0435\u0440\u0435\u0437 30 \u0441\u0435\u043a\u0443\u043d\u0434',
        '\u0411\u0435\u0437 \u0430\u043d\u0430\u043b\u0438\u0442\u0438\u043a\u0438, \u0431\u0435\u0437 \u043e\u0442\u0441\u043b\u0435\u0436\u0438\u0432\u0430\u043d\u0438\u044f, \u0431\u0435\u0437 \u0442\u0435\u043b\u0435\u043c\u0435\u0442\u0440\u0438\u0438',
      ],

      levelsTitle: '\u0423\u0440\u043e\u0432\u043d\u0438 \u0437\u0430\u0449\u0438\u0442\u044b',
      levels: {
        standard: {
          name: '\u0421\u0442\u0430\u043d\u0434\u0430\u0440\u0442\u043d\u044b\u0439',
          desc: '\u0428\u0438\u0444\u0440\u043e\u0432\u0430\u043d\u0438\u0435 AES-256. \u0411\u044b\u0441\u0442\u0440\u043e \u0438 \u043d\u0430\u0434\u0451\u0436\u043d\u043e \u0434\u043b\u044f \u043f\u043e\u0432\u0441\u0435\u0434\u043d\u0435\u0432\u043d\u043e\u0433\u043e \u0438\u0441\u043f\u043e\u043b\u044c\u0437\u043e\u0432\u0430\u043d\u0438\u044f.',
        },
        hardened: {
          name: '\u0423\u0441\u0438\u043b\u0435\u043d\u043d\u044b\u0439',
          desc: '\u0414\u0432\u0443\u0445\u0441\u043b\u043e\u0439\u043d\u043e\u0435 \u0448\u0438\u0444\u0440\u043e\u0432\u0430\u043d\u0438\u0435 \u0441 \u0438\u043d\u044a\u0435\u043a\u0446\u0438\u0435\u0439 \u0448\u0443\u043c\u0430. \u0414\u043b\u044f \u043a\u043e\u043d\u0444\u0438\u0434\u0435\u043d\u0446\u0438\u0430\u043b\u044c\u043d\u044b\u0445 \u0434\u043e\u043a\u0443\u043c\u0435\u043d\u0442\u043e\u0432.',
        },
        paranoid: {
          name: '\u041f\u0430\u0440\u0430\u043d\u043e\u0438\u0434\u0430\u043b\u044c\u043d\u044b\u0439',
          desc: '\u0422\u0440\u0451\u0445\u0441\u043b\u043e\u0439\u043d\u043e\u0435 \u0448\u0438\u0444\u0440\u043e\u0432\u0430\u043d\u0438\u0435 \u0441 \u043b\u043e\u0436\u043d\u044b\u043c\u0438 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f\u043c\u0438. \u041c\u0430\u043a\u0441\u0438\u043c\u0430\u043b\u044c\u043d\u0430\u044f \u0437\u0430\u0449\u0438\u0442\u0430.',
        },
      },

      formatsTitle: '\u041f\u043e\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u043c\u044b\u0435 \u0444\u043e\u0440\u043c\u0430\u0442\u044b',
      formatCategories: {
        images: '\u0418\u0437\u043e\u0431\u0440\u0430\u0436\u0435\u043d\u0438\u044f: PNG, JPG, BMP, TIFF',
        audio: '\u0410\u0443\u0434\u0438\u043e: MP3, WAV, FLAC',
        docs: '\u0414\u043e\u043a\u0443\u043c\u0435\u043d\u0442\u044b: PDF',
        video: '\u0412\u0438\u0434\u0435\u043e: MP4, AVI',
        archives: '\u0410\u0440\u0445\u0438\u0432\u044b: ZIP',
      },
    },

    // Seal screen
    seal: {
      dropContainer: '\u041f\u0435\u0440\u0435\u0442\u0430\u0449\u0438\u0442\u0435 \u0444\u0430\u0439\u043b-\u043a\u043e\u043d\u0442\u0435\u0439\u043d\u0435\u0440 \u0441\u044e\u0434\u0430',
      orBrowse: '\u0438\u043b\u0438 \u043d\u0430\u0436\u043c\u0438\u0442\u0435 \u0434\u043b\u044f \u0432\u044b\u0431\u043e\u0440\u0430',
      secretType: '\u0422\u0438\u043f \u0441\u0435\u043a\u0440\u0435\u0442\u0430',
      text: '\u0422\u0435\u043a\u0441\u0442',
      file: '\u0424\u0430\u0439\u043b',
      enterSecret: '\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0441\u0435\u043a\u0440\u0435\u0442\u043d\u043e\u0435 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435...',
      dropSecretFile: '\u041f\u0435\u0440\u0435\u0442\u0430\u0449\u0438\u0442\u0435 \u0441\u0435\u043a\u0440\u0435\u0442\u043d\u044b\u0439 \u0444\u0430\u0439\u043b \u0441\u044e\u0434\u0430',
      password: '\u041f\u0430\u0440\u043e\u043b\u044c',
      enterPassword: '\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043f\u0430\u0440\u043e\u043b\u044c...',
      protection: '\u0423\u0440\u043e\u0432\u0435\u043d\u044c \u0437\u0430\u0449\u0438\u0442\u044b',
      sealButton: '\u0417\u0410\u041f\u0415\u0427\u0410\u0422\u0410\u0422\u042c',
      sealing: '\u0417\u0430\u043f\u0435\u0447\u0430\u0442\u044b\u0432\u0430\u044e...',
      success: '\u0424\u0430\u0439\u043b \u0443\u0441\u043f\u0435\u0448\u043d\u043e \u0437\u0430\u043f\u0435\u0447\u0430\u0442\u0430\u043d!',
      savedTo: '\u0421\u043e\u0445\u0440\u0430\u043d\u0435\u043d\u043e:',
      error: '\u041e\u0448\u0438\u0431\u043a\u0430 \u0437\u0430\u043f\u0435\u0447\u0430\u0442\u044b\u0432\u0430\u043d\u0438\u044f',
      standard: '\u0421\u0442\u0430\u043d\u0434\u0430\u0440\u0442\u043d\u044b\u0439',
      hardened: '\u0423\u0441\u0438\u043b\u0435\u043d\u043d\u044b\u0439',
      paranoid: '\u041f\u0430\u0440\u0430\u043d\u043e\u0438\u0434\u0430\u043b\u044c\u043d\u044b\u0439',
      standardDesc: 'AES-256-GCM',
      hardenedDesc: '\u0414\u0432\u043e\u0439\u043d\u043e\u0435 \u0448\u0438\u0444\u0440\u043e\u0432\u0430\u043d\u0438\u0435 + \u0428\u0443\u043c',
      paranoidDesc: '\u0422\u0440\u043e\u0439\u043d\u043e\u0435 \u0448\u0438\u0444\u0440\u043e\u0432\u0430\u043d\u0438\u0435 + \u041b\u043e\u0436\u043d\u044b\u0439 \u0441\u0435\u043a\u0440\u0435\u0442',
      decoyMessage: '\u041b\u043e\u0436\u043d\u043e\u0435 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435 (\u043f\u043e\u043a\u0430\u0437\u044b\u0432\u0430\u0435\u0442\u0441\u044f \u043f\u0440\u0438 \u043d\u0435\u0432\u0435\u0440\u043d\u043e\u043c \u043a\u043b\u044e\u0447\u0435)',
      decoyPassword: '\u041f\u0430\u0440\u043e\u043b\u044c \u0434\u043b\u044f \u043b\u043e\u0436\u043d\u043e\u0433\u043e \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f',
    },

    // Extract screen
    extract: {
      dropFile: '\u041f\u0435\u0440\u0435\u0442\u0430\u0449\u0438\u0442\u0435 \u0437\u0430\u043f\u0435\u0447\u0430\u0442\u0430\u043d\u043d\u044b\u0439 \u0444\u0430\u0439\u043b \u0441\u044e\u0434\u0430',
      orBrowse: '\u0438\u043b\u0438 \u043d\u0430\u0436\u043c\u0438\u0442\u0435 \u0434\u043b\u044f \u0432\u044b\u0431\u043e\u0440\u0430',
      password: '\u041f\u0430\u0440\u043e\u043b\u044c',
      enterPassword: '\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043f\u0430\u0440\u043e\u043b\u044c...',
      extractButton: '\u0418\u0417\u0412\u041b\u0415\u0427\u042c',
      extracting: '\u0418\u0437\u0432\u043b\u0435\u043a\u0430\u044e...',
      result: '\u0420\u0435\u0437\u0443\u043b\u044c\u0442\u0430\u0442',
      copy: '\u041a\u043e\u043f\u0438\u0440\u043e\u0432\u0430\u0442\u044c',
      copied: '\u0421\u043a\u043e\u043f\u0438\u0440\u043e\u0432\u0430\u043d\u043e!',
      save: '\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c',
      clear: '\u041e\u0447\u0438\u0441\u0442\u0438\u0442\u044c',
      autoClearing: '\u0411\u0443\u0444\u0435\u0440 \u043e\u0447\u0438\u0441\u0442\u0438\u0442\u0441\u044f \u0447\u0435\u0440\u0435\u0437',
      seconds: '\u0441',
      error: '\u041e\u0448\u0438\u0431\u043a\u0430 \u0438\u0437\u0432\u043b\u0435\u0447\u0435\u043d\u0438\u044f. \u041d\u0435\u0432\u0435\u0440\u043d\u044b\u0439 \u043f\u0430\u0440\u043e\u043b\u044c \u0438\u043b\u0438 \u043f\u043e\u0432\u0440\u0435\u0436\u0434\u0451\u043d\u043d\u044b\u0439 \u0444\u0430\u0439\u043b.',
      saveFile: '\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c \u0438\u0437\u0432\u043b\u0435\u0447\u0451\u043d\u043d\u044b\u0439 \u0444\u0430\u0439\u043b',
      fileSaved: '\u0424\u0430\u0439\u043b \u0443\u0441\u043f\u0435\u0448\u043d\u043e \u0441\u043e\u0445\u0440\u0430\u043d\u0451\u043d!',
    },

    // QR Vault screen
    qr: {
      createTab: '\u0421\u043e\u0437\u0434\u0430\u0442\u044c QR',
      scanTab: '\u0421\u043a\u0430\u043d\u0438\u0440\u043e\u0432\u0430\u0442\u044c QR',
      enterMessage: '\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435 \u0434\u043b\u044f \u0448\u0438\u0444\u0440\u043e\u0432\u0430\u043d\u0438\u044f...',
      password: '\u041f\u0430\u0440\u043e\u043b\u044c',
      enterPassword: '\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043f\u0430\u0440\u043e\u043b\u044c...',
      generateButton: '\u0421\u043e\u0437\u0434\u0430\u0442\u044c QR',
      generating: '\u0421\u043e\u0437\u0434\u0430\u044e...',
      savePNG: '\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c PNG',
      saveSVG: '\u0421\u043e\u0445\u0440\u0430\u043d\u0438\u0442\u044c SVG',
      dropQR: '\u041f\u0435\u0440\u0435\u0442\u0430\u0449\u0438\u0442\u0435 \u0438\u0437\u043e\u0431\u0440\u0430\u0436\u0435\u043d\u0438\u0435 QR-\u043a\u043e\u0434\u0430 \u0441\u044e\u0434\u0430',
      orBrowse: '\u0438\u043b\u0438 \u043d\u0430\u0436\u043c\u0438\u0442\u0435 \u0434\u043b\u044f \u0432\u044b\u0431\u043e\u0440\u0430',
      decryptButton: '\u0420\u0430\u0441\u0448\u0438\u0444\u0440\u043e\u0432\u0430\u0442\u044c',
      decrypting: '\u0420\u0430\u0441\u0448\u0438\u0444\u0440\u043e\u0432\u044b\u0432\u0430\u044e...',
      decryptedMessage: '\u0420\u0430\u0441\u0448\u0438\u0444\u0440\u043e\u0432\u0430\u043d\u043d\u043e\u0435 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u0435',
      error: '\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0440\u0430\u0441\u0448\u0438\u0444\u0440\u043e\u0432\u0430\u0442\u044c QR-\u043a\u043e\u0434.',
      // CryptoGlyph
      cryptoGlyph: 'CryptoGlyph',
      glyphCreate: '\u0421\u043e\u0437\u0434\u0430\u0442\u044c',
      glyphScan: '\u0421\u0447\u0438\u0442\u0430\u0442\u044c',
      fingerprint: '\u041e\u0442\u043f\u0435\u0447\u0430\u0442\u043e\u043a',
      fingerprintPlaceholder: '\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0441\u0435\u043a\u0440\u0435\u0442\u043d\u044b\u0439 \u043e\u0442\u043f\u0435\u0447\u0430\u0442\u043e\u043a...',
      glyphGenerate: '\u0421\u043e\u0437\u0434\u0430\u0442\u044c CryptoGlyph',
      glyphDecode: '\u0420\u0430\u0441\u0448\u0438\u0444\u0440\u043e\u0432\u0430\u0442\u044c',
      glyphGenerating: '\u0421\u043e\u0437\u0434\u0430\u044e...',
      glyphDecrypting: '\u0420\u0430\u0441\u0448\u0438\u0444\u0440\u043e\u0432\u044b\u0432\u0430\u044e...',
      glyphScanError: '\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0440\u0430\u0441\u043f\u043e\u0437\u043d\u0430\u0442\u044c CryptoGlyph',
      encryptedString: '\u0417\u0430\u0448\u0438\u0444\u0440\u043e\u0432\u0430\u043d\u043d\u0430\u044f \u0441\u0442\u0440\u043e\u043a\u0430',
      pasteString: '\u0412\u0441\u0442\u0430\u0432\u044c\u0442\u0435 \u0437\u0430\u0448\u0438\u0444\u0440\u043e\u0432\u0430\u043d\u043d\u0443\u044e \u0441\u0442\u0440\u043e\u043a\u0443',
      copyString: '\u0421\u043a\u043e\u043f\u0438\u0440\u043e\u0432\u0430\u0442\u044c \u0441\u0442\u0440\u043e\u043a\u0443',
      stringCopied: '\u0421\u0442\u0440\u043e\u043a\u0430 \u0441\u043a\u043e\u043f\u0438\u0440\u043e\u0432\u0430\u043d\u0430!',
      copyHint: '\u0421\u043a\u043e\u043f\u0438\u0440\u0443\u0439\u0442\u0435 \u044d\u0442\u0443 \u0441\u0442\u0440\u043e\u043a\u0443. \u041e\u043d\u0430 \u0440\u0430\u0431\u043e\u0442\u0430\u0435\u0442 \u0447\u0435\u0440\u0435\u0437 copy-paste, \u0441\u043a\u0440\u0438\u043d\u0448\u043e\u0442\u044b, \u043c\u0435\u0441\u0441\u0435\u043d\u0434\u0436\u0435\u0440\u044b \u2014 \u043e\u0442\u043a\u0443\u0434\u0430 \u0443\u0433\u043e\u0434\u043d\u043e.',
      protection: '\u0423\u0440\u043e\u0432\u0435\u043d\u044c \u0437\u0430\u0449\u0438\u0442\u044b',
      levelStandard: '\u0421\u0442\u0430\u043d\u0434\u0430\u0440\u0442\u043d\u044b\u0439',
      levelHardened: '\u0423\u0441\u0438\u043b\u0435\u043d\u043d\u044b\u0439',
      levelParanoid: '\u041f\u0430\u0440\u0430\u043d\u043e\u0438\u0434\u0430\u043b\u044c\u043d\u044b\u0439',
      standardDesc: 'AES-256 \u2022 \u0411\u044b\u0441\u0442\u0440\u043e\u0435 \u043a\u043e\u0434\u0438\u0440\u043e\u0432\u0430\u043d\u0438\u0435',
      hardenedDesc: '\u0414\u0432\u043e\u0439\u043d\u043e\u0435 \u0448\u0438\u0444\u0440\u043e\u0432\u0430\u043d\u0438\u0435 \u2022 \u0421\u043c\u0435\u0448\u0430\u043d\u043d\u044b\u0435 \u0441\u0438\u043c\u0432\u043e\u043b\u044b',
      paranoidDesc: '\u0422\u0440\u043e\u0439\u043d\u043e\u0435 \u0448\u0438\u0444\u0440\u043e\u0432\u0430\u043d\u0438\u0435 \u2022 \u0418\u043d\u044a\u0435\u043a\u0446\u0438\u044f \u0448\u0443\u043c\u0430',
      subtitle: '\u0428\u0438\u0444\u0440\u0443\u0439\u0442\u0435 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f \u0432 QR-\u043a\u043e\u0434\u044b \u0438 \u0441\u0438\u043c\u0432\u043e\u043b\u044c\u043d\u044b\u0435 \u0441\u0442\u0440\u043e\u043a\u0438',
      cameraSoon: '\u041a\u0430\u043c\u0435\u0440\u0430 (\u0441\u043a\u043e\u0440\u043e)',
      chars: '\u0441\u0438\u043c\u0432.',
    },

    // Settings
    settings: {
      title: '\u041d\u0430\u0441\u0442\u0440\u043e\u0439\u043a\u0438',
      theme: '\u0422\u0435\u043c\u0430',
      dark: '\u0422\u0451\u043c\u043d\u0430\u044f',
      light: '\u0421\u0432\u0435\u0442\u043b\u0430\u044f',
      language: '\u042f\u0437\u044b\u043a',
      clipboardAutoClear: '\u0410\u0432\u0442\u043e\u043e\u0447\u0438\u0441\u0442\u043a\u0430 \u0431\u0443\u0444\u0435\u0440\u0430 \u043e\u0431\u043c\u0435\u043d\u0430',
      clipboardTimeout: '\u0422\u0430\u0439\u043c\u0430\u0443\u0442 (\u0441\u0435\u043a\u0443\u043d\u0434\u044b)',
      about: '\u041e \u043f\u0440\u0438\u043b\u043e\u0436\u0435\u043d\u0438\u0438',
      version: '\u0412\u0435\u0440\u0441\u0438\u044f',
    },

    // Password strength
    password: {
      weak: '\u0421\u043b\u0430\u0431\u044b\u0439',
      fair: '\u0421\u0440\u0435\u0434\u043d\u0438\u0439',
      strong: '\u041d\u0430\u0434\u0451\u0436\u043d\u044b\u0439',
      excellent: '\u041e\u0442\u043b\u0438\u0447\u043d\u044b\u0439',
      unbreakable: '\u041d\u0435\u043f\u0440\u043e\u0431\u0438\u0432\u0430\u0435\u043c\u044b\u0439',
      entropy: '\u042d\u043d\u0442\u0440\u043e\u043f\u0438\u044f',
      bits: '\u0431\u0438\u0442',
      crackTime: '\u0412\u0440\u0435\u043c\u044f \u0432\u0437\u043b\u043e\u043c\u0430',
    },

    // Status
    status: {
      ready: '\u0413\u043e\u0442\u043e\u0432',
      processing: '\u041e\u0431\u0440\u0430\u0431\u043e\u0442\u043a\u0430...',
      complete: '\u0413\u043e\u0442\u043e\u0432\u043e',
      error: '\u041e\u0448\u0438\u0431\u043a\u0430',
    },

    // File info
    fileInfo: {
      name: '\u0418\u043c\u044f',
      size: '\u0420\u0430\u0437\u043c\u0435\u0440',
      type: '\u0422\u0438\u043f',
      dimensions: '\u0420\u0430\u0437\u043c\u0435\u0440\u044b',
      capacity: '\u0401\u043c\u043a\u043e\u0441\u0442\u044c',
      usage: '\u0418\u0441\u043f\u043e\u043b\u044c\u0437\u043e\u0432\u0430\u043d\u0438\u0435',
      overCapacity: '\u0424\u0430\u0439\u043b \u0441\u043b\u0438\u0448\u043a\u043e\u043c \u0431\u043e\u043b\u044c\u0448\u043e\u0439 \u0434\u043b\u044f \u044d\u0442\u043e\u0433\u043e \u043a\u043e\u043d\u0442\u0435\u0439\u043d\u0435\u0440\u0430',
    },

    // Common
    common: {
      cancel: '\u041e\u0442\u043c\u0435\u043d\u0430',
      confirm: '\u041f\u043e\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044c',
      close: '\u0417\u0430\u043a\u0440\u044b\u0442\u044c',
      back: '\u041d\u0430\u0437\u0430\u0434',
    },
  },

  zh: {
    // App
    appName: 'GuardCrypt',
    appVersion: 'v1.0',
    appTagline: '隐于可见之处。',

    // Navigation
    nav: {
      seal: '封印',
      extract: '提取',
      qrVault: 'QR 保险库',
      cipher: '密码',
      features: '首页',
      settings: '设置',
    },

    // Home/Features page
    home: {
      title: '欢迎使用 GuardCrypt',
      subtitle: '您的个人隐私通信工具',
      description:
        'GuardCrypt 可以将加密的消息和文件隐藏在普通文件中。图片、音频、PDF — 它们看起来和使用起来都很正常，但内部承载着您的秘密。只有拥有正确密钥的人才能揭示它。',

      purposeTitle: '用途',
      purposeItems: [
        {
          title: '私密消息',
          desc: '将机密信息隐藏在普通照片或文档中发送。没人会知道文件中暗藏秘密。',
        },
        {
          title: '安全存储',
          desc: '将敏感文件伪装成普通图片或音频存储。即使有人访问了您的硬盘，也不会发现任何可疑之处。',
        },
        {
          title: 'QR 码加密',
          desc: '创建只有收件人才能读取的加密 QR 码。非常适合当面分享密码或敏感数据。',
        },
      ],

      howItWorksTitle: '工作原理',
      howItWorksSteps: [
        {
          step: '1',
          title: '选择容器',
          desc: '选择任何普通文件 — 照片、音频或文档。',
        },
        {
          step: '2',
          title: '添加秘密',
          desc: '输入消息或选择要隐藏的文件。',
        },
        {
          step: '3',
          title: '设定密码',
          desc: '创建一个强密码来保护您的数据。',
        },
        {
          step: '4',
          title: '完成',
          desc: '文件看起来完全一样，但现在内部承载着隐藏的消息。',
        },
      ],

      securityTitle: '安全与隐私',
      securityItems: [
        '100% 离线 — 您的数据永远不会离开您的电脑',
        '军事级加密（AES-256、ChaCha20）',
        '密码不会存储在任何地方',
        '剪贴板 30 秒后自动清除',
        '无分析、无追踪、无遥测',
      ],

      levelsTitle: '保护级别',
      levels: {
        standard: {
          name: '标准',
          desc: 'AES-256 加密。快速可靠，适合日常使用。',
        },
        hardened: {
          name: '加固',
          desc: '双层加密加噪声注入。适用于敏感文档。',
        },
        paranoid: {
          name: '偏执',
          desc: '三层加密加诱饵消息。最高安全级别。',
        },
      },

      formatsTitle: '支持的格式',
      formatCategories: {
        images: '图片：PNG、JPG、BMP、TIFF',
        audio: '音频：MP3、WAV、FLAC',
        docs: '文档：PDF',
        video: '视频：MP4、AVI',
        archives: '归档：ZIP',
      },
    },

    // Seal screen
    seal: {
      dropContainer: '将容器文件拖放到此处',
      orBrowse: '或点击浏览',
      secretType: '秘密类型',
      text: '文本',
      file: '文件',
      enterSecret: '输入您的秘密消息...',
      dropSecretFile: '将秘密文件拖放到此处',
      password: '密码',
      enterPassword: '输入密码...',
      protection: '保护级别',
      sealButton: '封印',
      sealing: '正在封印...',
      success: '文件封印成功！',
      savedTo: '保存至：',
      error: '封印失败',
      standard: '标准',
      hardened: '加固',
      paranoid: '偏执',
      standardDesc: 'AES-256-GCM',
      hardenedDesc: '双重加密 + 噪声',
      paranoidDesc: '三重加密 + 诱饵',
      decoyMessage: '诱饵消息（使用错误密钥时显示）',
      decoyPassword: '诱饵密码',
    },

    // Extract screen
    extract: {
      dropFile: '将封印文件拖放到此处',
      orBrowse: '或点击浏览',
      password: '密码',
      enterPassword: '输入密码...',
      extractButton: '提取',
      extracting: '正在提取...',
      result: '结果',
      copy: '复制',
      copied: '已复制！',
      save: '保存',
      clear: '清除',
      autoClearing: '剪贴板将在以下时间后清除',
      seconds: '秒',
      error: '提取失败。密码错误或文件已损坏。',
      saveFile: '保存提取的文件',
      fileSaved: '文件保存成功！',
    },

    // QR Vault screen
    qr: {
      createTab: '创建 QR',
      scanTab: '扫描 QR',
      enterMessage: '输入要加密的消息...',
      password: '密码',
      enterPassword: '输入密码...',
      generateButton: '生成 QR',
      generating: '正在生成...',
      savePNG: '保存 PNG',
      saveSVG: '保存 SVG',
      dropQR: '将 QR 码图片拖放到此处',
      orBrowse: '或点击浏览',
      decryptButton: '解密',
      decrypting: '正在解密...',
      decryptedMessage: '解密后的消息',
      error: '无法解密 QR 码。',
      cryptoGlyph: 'CryptoGlyph',
      glyphCreate: '创建',
      glyphScan: '扫描',
      fingerprint: '指纹',
      fingerprintPlaceholder: '输入秘密指纹...',
      glyphGenerate: '生成 CryptoGlyph',
      glyphDecode: '解密',
      glyphGenerating: '正在生成...',
      glyphDecrypting: '正在解密...',
      glyphScanError: '无法识别 CryptoGlyph',
      encryptedString: '加密字符串',
      pasteString: '粘贴加密字符串',
      copyString: '复制加密字符串',
      stringCopied: '字符串已复制！',
      copyHint: '复制此字符串。它可以通过复制粘贴、截图、即时通讯工具传输 — 无处不可。',
      protection: '保护级别',
      levelStandard: '标准',
      levelHardened: '加固',
      levelParanoid: '偏执',
      standardDesc: 'AES-256 · 快速编码',
      hardenedDesc: '双重加密 · 混合符号',
      paranoidDesc: '三重加密 · 噪声注入',
      subtitle: '将消息加密为 QR 码和符号字符串',
      cameraSoon: '相机扫描（即将推出）',
      chars: '字符',
    },

    // Settings
    settings: {
      title: '设置',
      theme: '主题',
      dark: '深色',
      light: '浅色',
      language: '语言',
      clipboardAutoClear: '剪贴板自动清除',
      clipboardTimeout: '超时（秒）',
      about: '关于',
      version: '版本',
    },

    // Password strength
    password: {
      weak: '弱',
      fair: '一般',
      strong: '强',
      excellent: '优秀',
      unbreakable: '无法破解',
      entropy: '熵',
      bits: '位',
      crackTime: '破解时间',
    },

    // Status
    status: {
      ready: '就绪',
      processing: '处理中...',
      complete: '完成',
      error: '错误',
    },

    // File info
    fileInfo: {
      name: '名称',
      size: '大小',
      type: '类型',
      dimensions: '尺寸',
      capacity: '容量',
      usage: '使用率',
      overCapacity: '文件太大，无法放入此容器',
    },

    // Common
    common: {
      cancel: '取消',
      confirm: '确认',
      close: '关闭',
      back: '返回',
    },
  },

  ja: {
    // App
    appName: 'GuardCrypt',
    appVersion: 'v1.0',
    appTagline: '見えるところに隠す。',

    // Navigation
    nav: {
      seal: '封印',
      extract: '抽出',
      qrVault: 'QR 金庫',
      cipher: '暗号',
      features: 'ホーム',
      settings: '設定',
    },

    // Home/Features page
    home: {
      title: 'GuardCrypt へようこそ',
      subtitle: 'あなたのためのプライベート通信ツール',
      description:
        'GuardCrypt は暗号化されたメッセージやファイルを普通のファイルの中に隠すことができます。画像、音声、PDF — すべて通常通りに見え、動作しますが、中にあなたの秘密を秘めています。正しい鍵を持つ人だけがそれを明らかにできます。',

      purposeTitle: '用途',
      purposeItems: [
        {
          title: 'プライベートメッセージ',
          desc: '機密情報を普通の写真やドキュメントに隠して送信できます。ファイルに秘密が含まれていることは誰にもわかりません。',
        },
        {
          title: '安全なファイル保管',
          desc: '重要なファイルを普通の画像や音声に偽装して保管できます。誰かがドライブにアクセスしても、不審なものは見つかりません。',
        },
        {
          title: 'QR コード暗号化',
          desc: '受信者だけが読める暗号化 QR コードを作成できます。パスワードや機密データを対面で共有するのに最適です。',
        },
      ],

      howItWorksTitle: '仕組み',
      howItWorksSteps: [
        {
          step: '1',
          title: 'コンテナを選択',
          desc: '写真、音声、ドキュメントなど、任意の通常ファイルを選びます。',
        },
        {
          step: '2',
          title: '秘密を追加',
          desc: 'メッセージを入力するか、隠したいファイルを選択します。',
        },
        {
          step: '3',
          title: 'パスワードを設定',
          desc: 'データを保護する強力なパスワードを作成します。',
        },
        {
          step: '4',
          title: '完了',
          desc: 'ファイルの見た目はまったく同じですが、中に隠されたメッセージが入っています。',
        },
      ],

      securityTitle: 'セキュリティとプライバシー',
      securityItems: [
        '100% オフライン — データがコンピュータの外に出ることはありません',
        '軍事レベルの暗号化（AES-256、ChaCha20）',
        'パスワードはどこにも保存されません',
        'クリップボードは 30 秒後に自動消去されます',
        '分析なし、追跡なし、テレメトリなし',
      ],

      levelsTitle: '保護レベル',
      levels: {
        standard: {
          name: 'スタンダード',
          desc: 'AES-256 暗号化。日常使用に高速で信頼性があります。',
        },
        hardened: {
          name: '強化',
          desc: 'ノイズ注入付きの二重暗号化。機密文書向け。',
        },
        paranoid: {
          name: 'パラノイド',
          desc: 'デコイメッセージ付きの三重暗号化。最高レベルのセキュリティ。',
        },
      },

      formatsTitle: '対応フォーマット',
      formatCategories: {
        images: '画像：PNG、JPG、BMP、TIFF',
        audio: '音声：MP3、WAV、FLAC',
        docs: 'ドキュメント：PDF',
        video: '動画：MP4、AVI',
        archives: 'アーカイブ：ZIP',
      },
    },

    // Seal screen
    seal: {
      dropContainer: 'コンテナファイルをここにドロップ',
      orBrowse: 'またはクリックして選択',
      secretType: '秘密の種類',
      text: 'テキスト',
      file: 'ファイル',
      enterSecret: '秘密のメッセージを入力...',
      dropSecretFile: '秘密のファイルをここにドロップ',
      password: 'パスワード',
      enterPassword: 'パスワードを入力...',
      protection: '保護レベル',
      sealButton: '封印',
      sealing: '封印中...',
      success: 'ファイルの封印に成功しました！',
      savedTo: '保存先：',
      error: '封印に失敗しました',
      standard: 'スタンダード',
      hardened: '強化',
      paranoid: 'パラノイド',
      standardDesc: 'AES-256-GCM',
      hardenedDesc: '二重暗号化 + ノイズ',
      paranoidDesc: '三重暗号化 + デコイ',
      decoyMessage: 'デコイメッセージ（間違った鍵で表示）',
      decoyPassword: 'デコイパスワード',
    },

    // Extract screen
    extract: {
      dropFile: '封印されたファイルをここにドロップ',
      orBrowse: 'またはクリックして選択',
      password: 'パスワード',
      enterPassword: 'パスワードを入力...',
      extractButton: '抽出',
      extracting: '抽出中...',
      result: '結果',
      copy: 'コピー',
      copied: 'コピーしました！',
      save: '保存',
      clear: 'クリア',
      autoClearing: 'クリップボードの消去まで',
      seconds: '秒',
      error: '抽出に失敗しました。パスワードが間違っているか、ファイルが破損しています。',
      saveFile: '抽出したファイルを保存',
      fileSaved: 'ファイルを保存しました！',
    },

    // QR Vault screen
    qr: {
      createTab: 'QR 作成',
      scanTab: 'QR スキャン',
      enterMessage: '暗号化するメッセージを入力...',
      password: 'パスワード',
      enterPassword: 'パスワードを入力...',
      generateButton: 'QR 生成',
      generating: '生成中...',
      savePNG: 'PNG 保存',
      saveSVG: 'SVG 保存',
      dropQR: 'QR コード画像をここにドロップ',
      orBrowse: 'またはクリックして選択',
      decryptButton: '復号',
      decrypting: '復号中...',
      decryptedMessage: '復号されたメッセージ',
      error: 'QR コードを復号できませんでした。',
      cryptoGlyph: 'CryptoGlyph',
      glyphCreate: '作成',
      glyphScan: 'スキャン',
      fingerprint: 'フィンガープリント',
      fingerprintPlaceholder: '秘密のフィンガープリントを入力...',
      glyphGenerate: 'CryptoGlyph を生成',
      glyphDecode: '復号',
      glyphGenerating: '生成中...',
      glyphDecrypting: '復号中...',
      glyphScanError: 'CryptoGlyph を認識できませんでした',
      encryptedString: '暗号化文字列',
      pasteString: '暗号化文字列を貼り付け',
      copyString: '暗号化文字列をコピー',
      stringCopied: '文字列をコピーしました！',
      copyHint: 'この文字列をコピーしてください。コピー＆ペースト、スクリーンショット、メッセンジャー — どこからでも使えます。',
      protection: '保護レベル',
      levelStandard: 'スタンダード',
      levelHardened: '強化',
      levelParanoid: 'パラノイド',
      standardDesc: 'AES-256 · 高速エンコード',
      hardenedDesc: '二重暗号化 · 混合シンボル',
      paranoidDesc: '三重暗号化 · ノイズ注入',
      subtitle: 'メッセージを QR コードとシンボル文字列に暗号化',
      cameraSoon: 'カメラスキャン（近日公開）',
      chars: '文字',
    },

    // Settings
    settings: {
      title: '設定',
      theme: 'テーマ',
      dark: 'ダーク',
      light: 'ライト',
      language: '言語',
      clipboardAutoClear: 'クリップボード自動消去',
      clipboardTimeout: 'タイムアウト（秒）',
      about: 'について',
      version: 'バージョン',
    },

    // Password strength
    password: {
      weak: '弱い',
      fair: '普通',
      strong: '強い',
      excellent: '優秀',
      unbreakable: '解読不能',
      entropy: 'エントロピー',
      bits: 'ビット',
      crackTime: '解読時間',
    },

    // Status
    status: {
      ready: '準備完了',
      processing: '処理中...',
      complete: '完了',
      error: 'エラー',
    },

    // File info
    fileInfo: {
      name: '名前',
      size: 'サイズ',
      type: '種類',
      dimensions: '寸法',
      capacity: '容量',
      usage: '使用率',
      overCapacity: 'ファイルが大きすぎてこのコンテナに収まりません',
    },

    // Common
    common: {
      cancel: 'キャンセル',
      confirm: '確認',
      close: '閉じる',
      back: '戻る',
    },
  },

  ko: {
    // App
    appName: 'GuardCrypt',
    appVersion: 'v1.0',
    appTagline: '눈에 보이는 곳에 숨기다.',

    // Navigation
    nav: {
      seal: '봉인',
      extract: '추출',
      qrVault: 'QR 금고',
      cipher: '암호',
      features: '홈',
      settings: '설정',
    },

    // Home/Features page
    home: {
      title: 'GuardCrypt에 오신 것을 환영합니다',
      subtitle: '개인 비밀 통신 도구',
      description:
        'GuardCrypt는 암호화된 메시지와 파일을 평범한 파일 안에 숨길 수 있게 해줍니다. 이미지, 오디오, PDF — 모두 정상적으로 보이고 작동하지만, 그 안에 당신의 비밀을 담고 있습니다. 올바른 키를 가진 사람만이 이를 밝혀낼 수 있습니다.',

      purposeTitle: '용도',
      purposeItems: [
        {
          title: '비밀 메시지',
          desc: '일반 사진이나 문서 안에 기밀 정보를 숨겨서 보내세요. 파일에 비밀이 있다는 것을 아무도 모릅니다.',
        },
        {
          title: '안전한 파일 저장',
          desc: '민감한 파일을 일반 이미지나 오디오로 위장하여 저장하세요. 누군가 드라이브에 접근하더라도 의심스러운 것을 발견하지 못합니다.',
        },
        {
          title: 'QR 코드 암호화',
          desc: '수신자만 읽을 수 있는 암호화된 QR 코드를 생성하세요. 비밀번호나 민감한 데이터를 직접 공유하기에 적합합니다.',
        },
      ],

      howItWorksTitle: '작동 방식',
      howItWorksSteps: [
        {
          step: '1',
          title: '컨테이너 선택',
          desc: '사진, 오디오, 문서 등 아무 일반 파일을 선택하세요.',
        },
        {
          step: '2',
          title: '비밀 추가',
          desc: '메시지를 입력하거나 숨기고 싶은 파일을 선택하세요.',
        },
        {
          step: '3',
          title: '비밀번호 설정',
          desc: '데이터를 보호할 강력한 비밀번호를 만드세요.',
        },
        {
          step: '4',
          title: '완료',
          desc: '파일은 완전히 동일하게 보이지만, 이제 그 안에 숨겨진 메시지를 담고 있습니다.',
        },
      ],

      securityTitle: '보안 및 개인정보',
      securityItems: [
        '100% 오프라인 — 데이터가 컴퓨터 밖으로 나가지 않습니다',
        '군사 수준 암호화 (AES-256, ChaCha20)',
        '비밀번호는 어디에도 저장되지 않습니다',
        '클립보드는 30초 후 자동 삭제됩니다',
        '분석 없음, 추적 없음, 텔레메트리 없음',
      ],

      levelsTitle: '보호 수준',
      levels: {
        standard: {
          name: '표준',
          desc: 'AES-256 암호화. 일상적인 사용에 빠르고 안정적입니다.',
        },
        hardened: {
          name: '강화',
          desc: '노이즈 주입이 포함된 이중 암호화. 민감한 문서용.',
        },
        paranoid: {
          name: '편집증',
          desc: '미끼 메시지가 포함된 삼중 암호화. 최대 보안.',
        },
      },

      formatsTitle: '지원 형식',
      formatCategories: {
        images: '이미지: PNG, JPG, BMP, TIFF',
        audio: '오디오: MP3, WAV, FLAC',
        docs: '문서: PDF',
        video: '비디오: MP4, AVI',
        archives: '아카이브: ZIP',
      },
    },

    // Seal screen
    seal: {
      dropContainer: '컨테이너 파일을 여기에 드롭',
      orBrowse: '또는 클릭하여 찾아보기',
      secretType: '비밀 유형',
      text: '텍스트',
      file: '파일',
      enterSecret: '비밀 메시지를 입력하세요...',
      dropSecretFile: '비밀 파일을 여기에 드롭',
      password: '비밀번호',
      enterPassword: '비밀번호를 입력하세요...',
      protection: '보호 수준',
      sealButton: '봉인',
      sealing: '봉인 중...',
      success: '파일이 성공적으로 봉인되었습니다!',
      savedTo: '저장 위치:',
      error: '봉인 실패',
      standard: '표준',
      hardened: '강화',
      paranoid: '편집증',
      standardDesc: 'AES-256-GCM',
      hardenedDesc: '이중 암호화 + 노이즈',
      paranoidDesc: '삼중 암호화 + 미끼',
      decoyMessage: '미끼 메시지 (잘못된 키로 표시됨)',
      decoyPassword: '미끼 비밀번호',
    },

    // Extract screen
    extract: {
      dropFile: '봉인된 파일을 여기에 드롭',
      orBrowse: '또는 클릭하여 찾아보기',
      password: '비밀번호',
      enterPassword: '비밀번호를 입력하세요...',
      extractButton: '추출',
      extracting: '추출 중...',
      result: '결과',
      copy: '복사',
      copied: '복사됨!',
      save: '저장',
      clear: '지우기',
      autoClearing: '클립보드 삭제까지',
      seconds: '초',
      error: '추출 실패. 비밀번호가 잘못되었거나 파일이 손상되었습니다.',
      saveFile: '추출된 파일 저장',
      fileSaved: '파일이 성공적으로 저장되었습니다!',
    },

    // QR Vault screen
    qr: {
      createTab: 'QR 생성',
      scanTab: 'QR 스캔',
      enterMessage: '암호화할 메시지를 입력하세요...',
      password: '비밀번호',
      enterPassword: '비밀번호를 입력하세요...',
      generateButton: 'QR 생성',
      generating: '생성 중...',
      savePNG: 'PNG 저장',
      saveSVG: 'SVG 저장',
      dropQR: 'QR 코드 이미지를 여기에 드롭',
      orBrowse: '또는 클릭하여 찾아보기',
      decryptButton: '복호화',
      decrypting: '복호화 중...',
      decryptedMessage: '복호화된 메시지',
      error: 'QR 코드를 복호화할 수 없습니다.',
      cryptoGlyph: 'CryptoGlyph',
      glyphCreate: '생성',
      glyphScan: '스캔',
      fingerprint: '지문',
      fingerprintPlaceholder: '비밀 지문을 입력하세요...',
      glyphGenerate: 'CryptoGlyph 생성',
      glyphDecode: '복호화',
      glyphGenerating: '생성 중...',
      glyphDecrypting: '복호화 중...',
      glyphScanError: 'CryptoGlyph를 인식할 수 없습니다',
      encryptedString: '암호화된 문자열',
      pasteString: '암호화된 문자열 붙여넣기',
      copyString: '암호화된 문자열 복사',
      stringCopied: '문자열이 복사되었습니다!',
      copyHint: '이 문자열을 복사하세요. 복사 붙여넣기, 스크린샷, 메신저 — 어디서든 사용할 수 있습니다.',
      protection: '보호 수준',
      levelStandard: '표준',
      levelHardened: '강화',
      levelParanoid: '편집증',
      standardDesc: 'AES-256 · 빠른 인코딩',
      hardenedDesc: '이중 암호화 · 혼합 기호',
      paranoidDesc: '삼중 암호화 · 노이즈 주입',
      subtitle: '메시지를 QR 코드와 기호 문자열로 암호화',
      cameraSoon: '카메라 스캔 (곧 지원 예정)',
      chars: '문자',
    },

    // Settings
    settings: {
      title: '설정',
      theme: '테마',
      dark: '다크',
      light: '라이트',
      language: '언어',
      clipboardAutoClear: '클립보드 자동 삭제',
      clipboardTimeout: '타임아웃 (초)',
      about: '정보',
      version: '버전',
    },

    // Password strength
    password: {
      weak: '약함',
      fair: '보통',
      strong: '강함',
      excellent: '우수',
      unbreakable: '해독 불가',
      entropy: '엔트로피',
      bits: '비트',
      crackTime: '해독 시간',
    },

    // Status
    status: {
      ready: '준비',
      processing: '처리 중...',
      complete: '완료',
      error: '오류',
    },

    // File info
    fileInfo: {
      name: '이름',
      size: '크기',
      type: '유형',
      dimensions: '크기',
      capacity: '용량',
      usage: '사용량',
      overCapacity: '파일이 이 컨테이너에 비해 너무 큽니다',
    },

    // Common
    common: {
      cancel: '취소',
      confirm: '확인',
      close: '닫기',
      back: '뒤로',
    },
  },

  de: {
    // App
    appName: 'GuardCrypt',
    appVersion: 'v1.0',
    appTagline: 'Im Verborgenen versteckt.',

    // Navigation
    nav: {
      seal: 'Versiegeln',
      extract: 'Extrahieren',
      qrVault: 'QR-Tresor',
      cipher: 'Chiffre',
      features: 'Start',
      settings: 'Einstellungen',
    },

    // Home/Features page
    home: {
      title: 'Willkommen bei GuardCrypt',
      subtitle: 'Ihr persönliches Werkzeug für private Kommunikation',
      description:
        'GuardCrypt ermöglicht es Ihnen, verschlüsselte Nachrichten und Dateien in gewöhnlichen Dateien zu verstecken. Bilder, Audio, PDFs — alles sieht normal aus und funktioniert normal, trägt aber Ihr Geheimnis in sich. Nur wer den richtigen Schlüssel hat, kann es enthüllen.',

      purposeTitle: 'Wozu dient es?',
      purposeItems: [
        {
          title: 'Private Nachrichten',
          desc: 'Senden Sie vertrauliche Informationen, versteckt in normalen Fotos oder Dokumenten. Niemand wird wissen, dass die Datei ein Geheimnis trägt.',
        },
        {
          title: 'Sichere Dateispeicherung',
          desc: 'Speichern Sie sensible Dateien, getarnt als gewöhnliche Bilder oder Audiodateien. Selbst bei Zugriff auf Ihren Datenträger wird nichts Verdächtiges gefunden.',
        },
        {
          title: 'QR-Code-Verschlüsselung',
          desc: 'Erstellen Sie verschlüsselte QR-Codes, die nur Ihr Empfänger lesen kann. Perfekt zum persönlichen Austausch von Passwörtern oder sensiblen Daten.',
        },
      ],

      howItWorksTitle: 'So funktioniert es',
      howItWorksSteps: [
        {
          step: '1',
          title: 'Container wählen',
          desc: 'Wählen Sie eine beliebige Datei — ein Foto, eine Audiospur oder ein Dokument.',
        },
        {
          step: '2',
          title: 'Geheimnis hinzufügen',
          desc: 'Geben Sie eine Nachricht ein oder wählen Sie eine Datei, die Sie verstecken möchten.',
        },
        {
          step: '3',
          title: 'Passwort festlegen',
          desc: 'Erstellen Sie ein starkes Passwort zum Schutz Ihrer Daten.',
        },
        {
          step: '4',
          title: 'Fertig',
          desc: 'Die Datei sieht genau gleich aus, enthält aber jetzt eine versteckte Nachricht.',
        },
      ],

      securityTitle: 'Sicherheit & Datenschutz',
      securityItems: [
        '100% offline — Ihre Daten verlassen niemals Ihren Computer',
        'Militärische Verschlüsselung (AES-256, ChaCha20)',
        'Passwörter werden nirgends gespeichert',
        'Zwischenablage wird nach 30 Sekunden automatisch gelöscht',
        'Keine Analysen, kein Tracking, keine Telemetrie',
      ],

      levelsTitle: 'Schutzstufen',
      levels: {
        standard: {
          name: 'Standard',
          desc: 'AES-256-Verschlüsselung. Schnell und zuverlässig für den täglichen Gebrauch.',
        },
        hardened: {
          name: 'Gehärtet',
          desc: 'Doppelte Verschlüsselung mit Rauschinjektion. Für vertrauliche Dokumente.',
        },
        paranoid: {
          name: 'Paranoid',
          desc: 'Dreifache Verschlüsselung mit Täuschungsnachrichten. Maximale Sicherheit.',
        },
      },

      formatsTitle: 'Unterstützte Formate',
      formatCategories: {
        images: 'Bilder: PNG, JPG, BMP, TIFF',
        audio: 'Audio: MP3, WAV, FLAC',
        docs: 'Dokumente: PDF',
        video: 'Video: MP4, AVI',
        archives: 'Archive: ZIP',
      },
    },

    // Seal screen
    seal: {
      dropContainer: 'Containerdatei hierher ziehen',
      orBrowse: 'oder klicken zum Durchsuchen',
      secretType: 'Geheimnistyp',
      text: 'Text',
      file: 'Datei',
      enterSecret: 'Geben Sie Ihre geheime Nachricht ein...',
      dropSecretFile: 'Geheimdatei hierher ziehen',
      password: 'Passwort',
      enterPassword: 'Passwort eingeben...',
      protection: 'Schutzstufe',
      sealButton: 'VERSIEGELN',
      sealing: 'Versiegeln...',
      success: 'Datei erfolgreich versiegelt!',
      savedTo: 'Gespeichert unter:',
      error: 'Versiegelung fehlgeschlagen',
      standard: 'Standard',
      hardened: 'Gehärtet',
      paranoid: 'Paranoid',
      standardDesc: 'AES-256-GCM',
      hardenedDesc: 'Doppelte Verschlüsselung + Rauschen',
      paranoidDesc: 'Dreifache Verschlüsselung + Täuschung',
      decoyMessage: 'Täuschungsnachricht (wird bei falschem Schlüssel angezeigt)',
      decoyPassword: 'Täuschungspasswort',
    },

    // Extract screen
    extract: {
      dropFile: 'Versiegelte Datei hierher ziehen',
      orBrowse: 'oder klicken zum Durchsuchen',
      password: 'Passwort',
      enterPassword: 'Passwort eingeben...',
      extractButton: 'EXTRAHIEREN',
      extracting: 'Extrahieren...',
      result: 'Ergebnis',
      copy: 'Kopieren',
      copied: 'Kopiert!',
      save: 'Speichern',
      clear: 'Löschen',
      autoClearing: 'Zwischenablage wird gelöscht in',
      seconds: 's',
      error: 'Extraktion fehlgeschlagen. Falsches Passwort oder beschädigte Datei.',
      saveFile: 'Extrahierte Datei speichern',
      fileSaved: 'Datei erfolgreich gespeichert!',
    },

    // QR Vault screen
    qr: {
      createTab: 'QR erstellen',
      scanTab: 'QR scannen',
      enterMessage: 'Nachricht zum Verschlüsseln eingeben...',
      password: 'Passwort',
      enterPassword: 'Passwort eingeben...',
      generateButton: 'QR generieren',
      generating: 'Generieren...',
      savePNG: 'PNG speichern',
      saveSVG: 'SVG speichern',
      dropQR: 'QR-Code-Bild hierher ziehen',
      orBrowse: 'oder klicken zum Durchsuchen',
      decryptButton: 'Entschlüsseln',
      decrypting: 'Entschlüsseln...',
      decryptedMessage: 'Entschlüsselte Nachricht',
      error: 'QR-Code konnte nicht entschlüsselt werden.',
      cryptoGlyph: 'CryptoGlyph',
      glyphCreate: 'Erstellen',
      glyphScan: 'Scannen',
      fingerprint: 'Fingerabdruck',
      fingerprintPlaceholder: 'Geheimen Fingerabdruck eingeben...',
      glyphGenerate: 'CryptoGlyph generieren',
      glyphDecode: 'Entschlüsseln',
      glyphGenerating: 'Generieren...',
      glyphDecrypting: 'Entschlüsseln...',
      glyphScanError: 'CryptoGlyph konnte nicht erkannt werden',
      encryptedString: 'Verschlüsselte Zeichenkette',
      pasteString: 'Verschlüsselte Zeichenkette einfügen',
      copyString: 'Verschlüsselte Zeichenkette kopieren',
      stringCopied: 'Zeichenkette kopiert!',
      copyHint: 'Kopieren Sie diese Zeichenkette. Sie funktioniert über Copy-Paste, Screenshots, Messenger — von überall.',
      protection: 'Schutzstufe',
      levelStandard: 'Standard',
      levelHardened: 'Gehärtet',
      levelParanoid: 'Paranoid',
      standardDesc: 'AES-256 · Schnelle Kodierung',
      hardenedDesc: 'Doppelte Verschlüsselung · Gemischte Symbole',
      paranoidDesc: 'Dreifache Verschlüsselung · Rauschinjektion',
      subtitle: 'Nachrichten in QR-Codes und Symbolzeichenketten verschlüsseln',
      cameraSoon: 'Kamerascan (demnächst)',
      chars: 'Zeichen',
    },

    // Settings
    settings: {
      title: 'Einstellungen',
      theme: 'Design',
      dark: 'Dunkel',
      light: 'Hell',
      language: 'Sprache',
      clipboardAutoClear: 'Zwischenablage automatisch löschen',
      clipboardTimeout: 'Zeitlimit (Sekunden)',
      about: 'Über',
      version: 'Version',
    },

    // Password strength
    password: {
      weak: 'Schwach',
      fair: 'Mäßig',
      strong: 'Stark',
      excellent: 'Ausgezeichnet',
      unbreakable: 'Unknackbar',
      entropy: 'Entropie',
      bits: 'Bits',
      crackTime: 'Knackzeit',
    },

    // Status
    status: {
      ready: 'Bereit',
      processing: 'Verarbeitung...',
      complete: 'Abgeschlossen',
      error: 'Fehler',
    },

    // File info
    fileInfo: {
      name: 'Name',
      size: 'Größe',
      type: 'Typ',
      dimensions: 'Abmessungen',
      capacity: 'Kapazität',
      usage: 'Auslastung',
      overCapacity: 'Datei ist zu groß für diesen Container',
    },

    // Common
    common: {
      cancel: 'Abbrechen',
      confirm: 'Bestätigen',
      close: 'Schließen',
      back: 'Zurück',
    },
  },

  be: {
    // App
    appName: 'GuardCrypt',
    appVersion: 'v1.0',
    appTagline: 'Хавай на бачным месцы.',

    // Navigation
    nav: {
      seal: 'Запячатаць',
      extract: 'Здабыць',
      qrVault: 'QR Сейф',
      cipher: 'Шыфр',
      features: 'Галоўная',
      settings: 'Налады',
    },

    // Home/Features page
    home: {
      title: 'Вітаем у GuardCrypt',
      subtitle: 'Ваш асабісты інструмент для прыватнай сувязі',
      description:
        'GuardCrypt дазваляе хаваць зашыфраваныя паведамленні і файлы ўнутры звычайных файлаў. Выявы, аўдыё, PDF — усё выглядае і працуе як звычайна, але нясе ваш сакрэт унутры. Толькі той, хто мае правільны ключ, зможа яго раскрыць.',

      purposeTitle: 'Для чаго гэта?',
      purposeItems: [
        {
          title: 'Прыватныя паведамленні',
          desc: 'Адпраўляйце канфідэнцыяльную інфармацыю, схаваную ўнутры звычайных фатаграфій або дакументаў. Ніхто не даведаецца, што файл нясе сакрэт.',
        },
        {
          title: 'Бяспечнае захоўванне',
          desc: 'Захоўвайце важныя файлы, замаскіраваныя пад звычайныя выявы або аўдыё. Нават калі хтосьці атрымае доступ да вашага дыска, ён не знойдзе нічога падазронага.',
        },
        {
          title: 'Шыфраванне QR-кодаў',
          desc: 'Стварайце зашыфраваныя QR-коды, якія можа прачытаць толькі ваш атрымальнік. Ідэальна для перадачы пароляў або даных пры асабістай сустрэчы.',
        },
      ],

      howItWorksTitle: 'Як гэта працуе',
      howItWorksSteps: [
        {
          step: '1',
          title: 'Абярыце кантэйнер',
          desc: 'Вазьміце любы звычайны файл — фота, аўдыёзапіс або дакумент.',
        },
        {
          step: '2',
          title: 'Дадайце сакрэт',
          desc: 'Увядзіце паведамленне або абярыце файл, які хочаце схаваць.',
        },
        {
          step: '3',
          title: 'Задайце пароль',
          desc: 'Стварыце надзейны пароль для абароны дадзеных.',
        },
        {
          step: '4',
          title: 'Гатова',
          desc: 'Файл выглядае сапраўды гэтак жа, але цяпер нясе схаванае паведамленне ўнутры.',
        },
      ],

      securityTitle: 'Бяспека і прыватнасць',
      securityItems: [
        '100% афлайн — вашы дадзеныя ніколі не пакідаюць ваш камп\'ютар',
        'Шыфраванне ваеннага ўзроўню (AES-256, ChaCha20)',
        'Паролі нідзе не захоўваюцца',
        'Буфер абмену аўтаматычна ачышчаецца праз 30 секунд',
        'Без аналітыкі, без адсочвання, без тэлеметрыі',
      ],

      levelsTitle: 'Узроўні абароны',
      levels: {
        standard: {
          name: 'Стандартны',
          desc: 'Шыфраванне AES-256. Хутка і надзейна для штодзённага выкарыстання.',
        },
        hardened: {
          name: 'Узмоцнены',
          desc: 'Двухслойнае шыфраванне з ін\'екцыяй шуму. Для канфідэнцыяльных дакументаў.',
        },
        paranoid: {
          name: 'Параноідальны',
          desc: 'Трохслойнае шыфраванне з ілжывымі паведамленнямі. Максімальная абарона.',
        },
      },

      formatsTitle: 'Падтрымліваемыя фарматы',
      formatCategories: {
        images: 'Выявы: PNG, JPG, BMP, TIFF',
        audio: 'Аўдыё: MP3, WAV, FLAC',
        docs: 'Дакументы: PDF',
        video: 'Відэа: MP4, AVI',
        archives: 'Архівы: ZIP',
      },
    },

    // Seal screen
    seal: {
      dropContainer: 'Перацягніце файл-кантэйнер сюды',
      orBrowse: 'або націсніце для выбару',
      secretType: 'Тып сакрэту',
      text: 'Тэкст',
      file: 'Файл',
      enterSecret: 'Увядзіце сакрэтнае паведамленне...',
      dropSecretFile: 'Перацягніце сакрэтны файл сюды',
      password: 'Пароль',
      enterPassword: 'Увядзіце пароль...',
      protection: 'Узровень абароны',
      sealButton: 'ЗАПЯЧАТАЦЬ',
      sealing: 'Запячатваю...',
      success: 'Файл паспяхова запячатаны!',
      savedTo: 'Захавана:',
      error: 'Памылка запячатвання',
      standard: 'Стандартны',
      hardened: 'Узмоцнены',
      paranoid: 'Параноідальны',
      standardDesc: 'AES-256-GCM',
      hardenedDesc: 'Двайное шыфраванне + Шум',
      paranoidDesc: 'Трайное шыфраванне + Ілжывы сакрэт',
      decoyMessage: 'Ілжывае паведамленне (паказваецца пры няправільным ключы)',
      decoyPassword: 'Пароль для ілжывага паведамлення',
    },

    // Extract screen
    extract: {
      dropFile: 'Перацягніце запячатаны файл сюды',
      orBrowse: 'або націсніце для выбару',
      password: 'Пароль',
      enterPassword: 'Увядзіце пароль...',
      extractButton: 'ЗДАБЫЦЬ',
      extracting: 'Здабываю...',
      result: 'Вынік',
      copy: 'Капіяваць',
      copied: 'Скапіявана!',
      save: 'Захаваць',
      clear: 'Ачысціць',
      autoClearing: 'Буфер ачысціцца праз',
      seconds: 'с',
      error: 'Памылка здабывання. Няправільны пароль або пашкоджаны файл.',
      saveFile: 'Захаваць здабыты файл',
      fileSaved: 'Файл паспяхова захаваны!',
    },

    // QR Vault screen
    qr: {
      createTab: 'Стварыць QR',
      scanTab: 'Сканаваць QR',
      enterMessage: 'Увядзіце паведамленне для шыфравання...',
      password: 'Пароль',
      enterPassword: 'Увядзіце пароль...',
      generateButton: 'Стварыць QR',
      generating: 'Ствараю...',
      savePNG: 'Захаваць PNG',
      saveSVG: 'Захаваць SVG',
      dropQR: 'Перацягніце выяву QR-кода сюды',
      orBrowse: 'або націсніце для выбару',
      decryptButton: 'Расшыфраваць',
      decrypting: 'Расшыфроўваю...',
      decryptedMessage: 'Расшыфраванае паведамленне',
      error: 'Не ўдалося расшыфраваць QR-код.',
      cryptoGlyph: 'CryptoGlyph',
      glyphCreate: 'Стварыць',
      glyphScan: 'Лічыць',
      fingerprint: 'Адбітак',
      fingerprintPlaceholder: 'Увядзіце сакрэтны адбітак...',
      glyphGenerate: 'Стварыць CryptoGlyph',
      glyphDecode: 'Расшыфраваць',
      glyphGenerating: 'Ствараю...',
      glyphDecrypting: 'Расшыфроўваю...',
      glyphScanError: 'Не ўдалося распазнаць CryptoGlyph',
      encryptedString: 'Зашыфраваны радок',
      pasteString: 'Устаўце зашыфраваны радок',
      copyString: 'Скапіяваць радок',
      stringCopied: 'Радок скапіяваны!',
      copyHint: 'Скапіруйце гэты радок. Ён працуе праз copy-paste, скрыншоты, месенджары — адкуль заўгодна.',
      protection: 'Узровень абароны',
      levelStandard: 'Стандартны',
      levelHardened: 'Узмоцнены',
      levelParanoid: 'Параноідальны',
      standardDesc: 'AES-256 · Хуткае кадаванне',
      hardenedDesc: 'Двайное шыфраванне · Змешаныя сімвалы',
      paranoidDesc: 'Трайное шыфраванне · Ін\'екцыя шуму',
      subtitle: 'Шыфруйце паведамленні ў QR-коды і сімвальныя радкі',
      cameraSoon: 'Камера (хутка)',
      chars: 'сімв.',
    },

    // Settings
    settings: {
      title: 'Налады',
      theme: 'Тэма',
      dark: 'Цёмная',
      light: 'Светлая',
      language: 'Мова',
      clipboardAutoClear: 'Аўтаачыстка буфера абмену',
      clipboardTimeout: 'Таймаўт (секунды)',
      about: 'Пра праграму',
      version: 'Версія',
    },

    // Password strength
    password: {
      weak: 'Слабы',
      fair: 'Сярэдні',
      strong: 'Надзейны',
      excellent: 'Выдатны',
      unbreakable: 'Непрабівальны',
      entropy: 'Энтрапія',
      bits: 'біт',
      crackTime: 'Час узлому',
    },

    // Status
    status: {
      ready: 'Гатоў',
      processing: 'Апрацоўка...',
      complete: 'Гатова',
      error: 'Памылка',
    },

    // File info
    fileInfo: {
      name: 'Імя',
      size: 'Памер',
      type: 'Тып',
      dimensions: 'Памеры',
      capacity: 'Ёмістасць',
      usage: 'Выкарыстанне',
      overCapacity: 'Файл занадта вялікі для гэтага кантэйнера',
    },

    // Common
    common: {
      cancel: 'Адмяніць',
      confirm: 'Пацвердзіць',
      close: 'Зачыніць',
      back: 'Назад',
    },
  },
} as const;

export type Language = keyof typeof translations;
export type TranslationKeys = typeof translations['en'];
