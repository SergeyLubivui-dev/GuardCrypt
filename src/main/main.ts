// ============================================================================
// GuardCrypt — Electron Main Process
//
// Creates the frameless application window, configures security policies,
// sets up the system tray, and bootstraps IPC handlers.
// ============================================================================

import {
  app,
  BrowserWindow,
  Tray,
  Menu,
  nativeImage,
  session,
  dialog,
} from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import { registerIpcHandlers } from './ipc-handlers';
import { shutdownPool } from '../crypto/worker-pool';
import { verifyIntegrity, formatIntegrityResult } from '../security/integrity';

// ── State ───────────────────────────────────────────────────────────────────

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;

const rendererIndexPath = path.join(__dirname, '..', 'renderer', 'index.html');
const isDev = !app.isPackaged && !fs.existsSync(rendererIndexPath);
const DEV_SERVER_URL = 'http://localhost:3000';

// ── Single Instance Lock ────────────────────────────────────────────────────
// Prevent multiple instances of the app from running simultaneously.

const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

// ── Window Creation ─────────────────────────────────────────────────────────

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 750,
    minWidth: 320,
    minHeight: 480,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#0A0A0F',
    show: false, // prevent white flash — show after ready-to-show
    icon: getIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false, // required for preload to use require()
      webSecurity: true,
      allowRunningInsecureContent: false,
      devTools: isDev,
    },
  });

  // Show window only after content is ready to avoid visual flash
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // Load the renderer
  if (isDev) {
    mainWindow.loadURL(DEV_SERVER_URL);
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// ── Content Security Policy ─────────────────────────────────────────────────
// Configured strictly: no eval, no inline scripts in production.

function configureCSP(): void {
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    const directives: string[] = [
      "default-src 'self'",
      isDev
        ? "script-src 'self' 'unsafe-inline'"
        : "script-src 'self'",
      // unsafe-inline for styles is needed by Tailwind/style-loader in dev
      // and for inline <style> tags used by fonts in prod
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: blob: file:",
      isDev
        ? `connect-src 'self' ${DEV_SERVER_URL} ws://localhost:3000`
        : "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ];

    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [directives.join('; ')],
      },
    });
  });
}

// ── System Tray ─────────────────────────────────────────────────────────────

function createTray(): void {
  const iconPath = getIconPath();
  let trayIcon: Electron.NativeImage;

  try {
    trayIcon = nativeImage.createFromPath(iconPath);
    if (!trayIcon.isEmpty()) {
      // Resize to 16x16 for system tray (Windows standard)
      trayIcon = trayIcon.resize({ width: 16, height: 16 });
    } else {
      // Icon file did not load — create a 16x16 fallback
      trayIcon = createFallbackIcon();
    }
  } catch {
    trayIcon = createFallbackIcon();
  }

  tray = new Tray(trayIcon);
  tray.setToolTip('GuardCrypt');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show GuardCrypt',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);

  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

/**
 * Create a minimal 16x16 icon programmatically when no icon file is available.
 * Produces a small solid-colored square in the app's accent color.
 */
function createFallbackIcon(): Electron.NativeImage {
  // 16x16 RGBA buffer: #FF3B6F accent color, fully opaque
  const size = 16;
  const buf = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    buf[i * 4 + 0] = 0xff; // R
    buf[i * 4 + 1] = 0x3b; // G
    buf[i * 4 + 2] = 0x6f; // B
    buf[i * 4 + 3] = 0xff; // A
  }
  return nativeImage.createFromBuffer(buf, { width: size, height: size });
}

// ── Icon Path ───────────────────────────────────────────────────────────────

function getIconPath(): string {
  if (isDev) {
    return path.join(__dirname, '..', '..', 'assets', 'icon.ico');
  }
  return path.join(process.resourcesPath, 'assets', 'icon.ico');
}

// ── App Lifecycle ───────────────────────────────────────────────────────────

app.whenReady().then(() => {
  // 0. Run integrity check on packaged builds (skip in dev mode)
  if (app.isPackaged) {
    const appDir = path.join(process.resourcesPath, 'app', 'dist');
    const integrityResult = verifyIntegrity(appDir);

    if (!integrityResult.valid) {
      const choice = dialog.showMessageBoxSync({
        type: 'error',
        title: 'Security Warning',
        message: 'Application integrity check failed',
        detail:
          formatIntegrityResult(integrityResult) +
          '\n\nThe application files may have been tampered with. ' +
          'Proceed with caution.',
        buttons: ['Exit', 'Continue Anyway'],
        defaultId: 0,
      });

      // Button 0 = Exit
      if (choice === 0) {
        app.quit();
        return;
      }
    }
  }

  // 1. Configure CSP headers before creating any windows
  configureCSP();

  // 2. Register all IPC handlers
  registerIpcHandlers();

  // 3. Create the main application window
  createWindow();

  // 4. Create system tray icon
  createTray();

  // macOS: re-create window when dock icon is clicked and no windows exist
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit when all windows are closed (except on macOS where apps stay in dock)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Destroy tray icon and shut down worker pool on quit
app.on('before-quit', () => {
  if (tray) {
    tray.destroy();
    tray = null;
  }
  // Shut down the crypto worker pool (fire-and-forget; pool handles graceful stop)
  shutdownPool().catch(() => {});
});

// ── Security: Prevent navigation and new window creation ────────────────────

app.on('web-contents-created', (_event, contents) => {
  // Block all navigation away from the app
  contents.on('will-navigate', (event, url) => {
    // Allow dev server reloads in development
    if (isDev && url.startsWith(DEV_SERVER_URL)) {
      return;
    }
    event.preventDefault();
  });

  // Block any attempt to open new windows (e.g., window.open, target="_blank")
  contents.setWindowOpenHandler(() => {
    return { action: 'deny' };
  });
});
