/* Configurador MT — Carmehil · Electron (desktop)
 * Janela do configurador (v5) para notebooks: Windows, macOS e Linux.
 * Carrega www/index.html localmente (file://), sem depender do navegador.
 * O renderer não tem acesso ao Node (contextIsolation on, nodeIntegration off).
 */
const { app, BrowserWindow } = require('electron');
const path = require('path');

function iconPath() {
  const file =
    process.platform === 'win32'
      ? 'icon.ico'
      : process.platform === 'darwin'
        ? 'icon.icns'
        : 'icon.png';
  return path.join(__dirname, '..', 'assets', 'icons', file);
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'Configurador MT — Carmehil',
    icon: iconPath(),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.loadFile(path.join(__dirname, '..', 'www', 'index.html'));
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
