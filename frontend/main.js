import { app, BrowserWindow } from 'electron';
import path from 'path';
import isDev from 'electron-is-dev';

import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1000,
    height: 800,
    autoHideMenuBar: true,
    webPreferences: {
      // Es una buena práctica usar un script de precarga (preload)
      // para exponer APIs de Node.js de forma segura al renderizador.
      // Por ahora, lo dejamos comentado a menos que lo necesites.
      // preload: path.join(__dirname, 'preload.js'), 
      
      // La seguridad es clave. Deshabilita nodeIntegration si no es estrictamente necesario
      // y asegúrate de que contextIsolation esté habilitado.
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const appURL = isDev
    ? 'http://localhost:3001' // Puerto de Next.js en desarrollo
    : `file://${path.join(__dirname, '.next', 'out', 'index.html')}`; // Carga el build en producción

  mainWindow.loadURL(appURL);

  if (isDev) {
    mainWindow.webContents.openDevTools();
  }
}

app.whenReady().then(createWindow);

// Manejar los eventos del ciclo de vida de la aplicación
app.on('window-all-closed', () => {
  // En macOS es común que las apps se mantengan activas
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  // En macOS es común recrear una ventana si el dock icon es clickeado
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});