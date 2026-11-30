// 悬浮文本框 - 主进程
const { app, BrowserWindow, ipcMain, screen, protocol, net, globalShortcut, session, Menu, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const ROOT = __dirname;
const SETTINGS_FILE = path.join(ROOT, 'settings.json');

const DEFAULT_SETTINGS = {
  text: '在这里输入要显示的文字。',
  fontSize: 22,
  boxWidth: 460,
  maxHeight: 400,
  opacity: 0.85,
  locked: false,     // 锁定后不能拖动，鼠标点击会穿过文本框
  x: null,
  y: null,
};

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, '')); } catch { return fallback; }
}
function writeJson(file, data) {
  try { fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8'); } catch (e) { console.error(e); }
}

// 只保留文本框需要的设置，丢掉旧版眼动追踪留下的字段
const saved = readJson(SETTINGS_FILE, {});
let settings = Object.fromEntries(Object.keys(DEFAULT_SETTINGS).map((k) => [k, saved[k] ?? DEFAULT_SETTINGS[k]]));
let overlay = null;
let control = null;
let saveTimer = null;

function saveSettingsSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => writeJson(SETTINGS_FILE, settings), 400);
}

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

function createOverlay() {
  const area = screen.getPrimaryDisplay().workArea;
  const onScreen = settings.x !== null && screen.getAllDisplays().some(({ workArea: a }) =>
    settings.x >= a.x - 50 && settings.x < a.x + a.width - 50 && settings.y >= a.y - 10 && settings.y < a.y + a.height - 30);
  overlay = new BrowserWindow({
    x: onScreen ? settings.x : Math.round(area.x + (area.width - settings.boxWidth) / 2),
    y: onScreen ? settings.y : Math.round(area.y + area.height * 0.12),
    width: settings.boxWidth, height: 120,
    transparent: true, frame: false, resizable: false, maximizable: false, minimizable: false,
    skipTaskbar: true, hasShadow: false, show: false,
    webPreferences: { preload: path.join(ROOT, 'preload.js') },
  });
  overlay.setAlwaysOnTop(true, 'screen-saver');
  overlay.setVisibleOnAllWorkspaces(true);
  overlay.setIgnoreMouseEvents(settings.locked);
  overlay.loadURL('app://local/overlay.html');
  overlay.once('ready-to-show', () => overlay.showInactive());
  overlay.on('moved', () => {
    const [x, y] = overlay.getPosition();
    settings = { ...settings, x, y };
    saveSettingsSoon();
  });
}

function createControl() {
  control = new BrowserWindow({
    width: 420, height: 620, title: '悬浮文本框 - 控制面板',
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(ROOT, 'preload.js') },
  });
  control.loadURL('app://local/control.html');
  // Electron 默认没有右键菜单，这里补上剪切/复制/粘贴
  control.webContents.on('context-menu', (_e, p) => {
    if (!p.isEditable && !p.selectionText) return;
    Menu.buildFromTemplate([
      { label: '剪切', role: 'cut', enabled: p.editFlags.canCut },
      { label: '复制', role: 'copy', enabled: p.editFlags.canCopy },
      { label: '粘贴', role: 'paste', enabled: p.editFlags.canPaste },
      { type: 'separator' },
      { label: '全选', role: 'selectAll' },
    ]).popup({ window: control });
  });
  control.on('closed', () => app.quit());
}

function broadcast(channel, data) {
  for (const w of [overlay, control]) if (w && !w.isDestroyed()) w.webContents.send(channel, data);
}

function applySettings(patch) {
  settings = { ...settings, ...patch };
  if ('locked' in patch) overlay.setIgnoreMouseEvents(settings.locked);
  saveSettingsSoon();
  broadcast('settings', settings);
}

app.whenReady().then(() => {
  protocol.handle('app', (req) => {
    const rel = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, '');
    const file = path.normalize(path.join(ROOT, rel));
    if (!file.startsWith(ROOT)) return new Response('forbidden', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });

  // 不需要摄像头、麦克风等任何权限
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, cb) => cb(false));
  session.defaultSession.setPermissionCheckHandler(() => false);

  ipcMain.handle('get-settings', () => settings);
  ipcMain.handle('read-clipboard', () => clipboard.readText());
  ipcMain.on('update-settings', (_e, patch) => applySettings(patch));
  // 文本框内容高度变化时，窗口跟着变大变小
  ipcMain.on('fit-size', (_e, { width, height }) => {
    if (!overlay || overlay.isDestroyed()) return;
    const [x, y] = overlay.getPosition();
    overlay.setBounds({ x, y, width: Math.round(width), height: Math.round(height) });
  });

  createOverlay();
  createControl();

  globalShortcut.register('Control+Alt+L', () => applySettings({ locked: !settings.locked }));
  globalShortcut.register('Control+Alt+H', () => {
    if (overlay.isVisible()) overlay.hide(); else overlay.showInactive();
  });
  globalShortcut.register('Control+Alt+Up', () => overlay.webContents.send('scroll', -1));
  globalShortcut.register('Control+Alt+Down', () => overlay.webContents.send('scroll', 1));
  globalShortcut.register('Control+Alt+Q', () => app.quit());
});

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
