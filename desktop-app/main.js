const { app, BrowserWindow, session } = require('electron');

// Opens directly to School Admin Login (no public landing page, no Super Admin).
const SCHOOL_LOGIN_URL =
  process.env.APNA_SCHOOL_LOGIN_URL ||
  'https://ais-pre-qekbyvq3do2ffyqbnzspga-1076382325466.asia-southeast1.run.app/school-login.html';

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 620,
    title: 'Apna School Admin',
    autoHideMenuBar: true,
    backgroundColor: '#0f172a',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  win.setMenuBarVisibility(false);
  win.loadURL(SCHOOL_LOGIN_URL);
}

app.whenReady().then(() => {
  // Always start with clean session storage for School Admin login security
  session.defaultSession.clearStorageData({ storages: ['cookies'] }).catch(() => {});
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
