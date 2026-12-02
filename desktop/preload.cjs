const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('petDesktop', {
  onCursorPosition(callback) {
    ipcRenderer.on('cursor-position', (_event, point) => callback(point));
  },
  onState(callback) {
    ipcRenderer.on('pet-state', (_event, state) => callback(state));
  },
  startDrag() { ipcRenderer.send('pet-drag-start'); },
  endDrag() { ipcRenderer.send('pet-drag-end'); },
  click() { ipcRenderer.send('pet-click'); }
});
