const { app, BrowserWindow, globalShortcut, ipcMain, screen } = require('electron');
const path = require('node:path');

const PET_W = 190;
const PET_H = 205;
const FLOOR_GAP = 12;
let petWindow;
let timer;
let mode = 'idle';
let nextWalkAt = Date.now() + 1400;
let destinationX = 0;
let walkingDirection = 'right';
let dragging = false;
let dragOffset = { x: 0, y: 0 };
let lastInteractive;

function tellState(state) {
  if (petWindow && !petWindow.isDestroyed()) petWindow.webContents.send('pet-state', state);
}

function monitorArea() {
  return screen.getDisplayMatching(petWindow.getBounds()).workArea;
}

function setInteractive(value) {
  if (lastInteractive === value || !petWindow || petWindow.isDestroyed()) return;
  lastInteractive = value;
  petWindow.setIgnoreMouseEvents(!value, { forward: true });
}

function startDrag() {
  if (!petWindow || petWindow.isDestroyed()) return;
  const cursor = screen.getCursorScreenPoint();
  const bounds = petWindow.getBounds();
  dragOffset = { x: cursor.x - bounds.x, y: cursor.y - bounds.y };
  dragging = true;
  mode = 'dragging';
  tellState('idle');
  setInteractive(true);
}

function stopDrag() {
  dragging = false;
  mode = 'idle';
  nextWalkAt = Date.now() + 1700;
}

function handleClick() {
  if (dragging || !petWindow) return;
  mode = 'clicked';
  nextWalkAt = Date.now() + 1250;
  tellState('waving');
  setTimeout(() => {
    if (mode === 'clicked') {
      mode = 'idle';
      tellState('idle');
    }
  }, 850);
}

function tick() {
  if (!petWindow || petWindow.isDestroyed()) return;
  const bounds = petWindow.getBounds();
  const cursor = screen.getCursorScreenPoint();
  const withinPetWindow = cursor.x >= bounds.x && cursor.x <= bounds.x + bounds.width &&
    cursor.y >= bounds.y && cursor.y <= bounds.y + bounds.height;
  setInteractive(dragging || withinPetWindow);

  petWindow.webContents.send('cursor-position', {
    x: cursor.x - (bounds.x + bounds.width / 2),
    y: cursor.y - (bounds.y + bounds.height / 2)
  });

  if (dragging) {
    petWindow.setPosition(cursor.x - dragOffset.x, cursor.y - dragOffset.y, false);
    return;
  }

  const now = Date.now();
  if (mode === 'clicked' || now < nextWalkAt) return;
  const area = monitorArea();
  const currentX = bounds.x;
  const leftEdge = area.x + 8;
  const rightEdge = area.x + area.width - PET_W - 8;

  if (mode !== 'walking') {
    const midpoint = area.x + area.width / 2;
    destinationX = currentX < midpoint ? rightEdge : leftEdge;
    walkingDirection = destinationX >= currentX ? 'right' : 'left';
    mode = 'walking';
    tellState(walkingDirection === 'right' ? 'running-right' : 'running-left');
  }

  const dx = destinationX - currentX;
  const dy = area.y + area.height - PET_H - FLOOR_GAP - bounds.y;
  const stepX = Math.sign(dx) * Math.min(Math.abs(dx), 4.8);
  const stepY = Math.sign(dy) * Math.min(Math.abs(dy), 4.8);
  petWindow.setPosition(Math.round(currentX + stepX), Math.round(bounds.y + stepY), false);

  if (Math.abs(dx) <= 4.9 && Math.abs(dy) <= 4.9) {
    petWindow.setPosition(Math.round(destinationX), area.y + area.height - PET_H - FLOOR_GAP, false);
    mode = 'idle';
    tellState('idle');
    nextWalkAt = now + 1000 + Math.random() * 2400;
  }
}

function createPet() {
  const area = screen.getPrimaryDisplay().workArea;
  petWindow = new BrowserWindow({
    width: PET_W,
    height: PET_H,
    x: area.x + area.width - PET_W - 24,
    y: area.y + area.height - PET_H - FLOOR_GAP,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    resizable: false,
    movable: false,
    focusable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });
  petWindow.setAlwaysOnTop(true, 'screen-saver');
  petWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  petWindow.setIgnoreMouseEvents(true, { forward: true });
  petWindow.loadFile(path.join(__dirname, 'pet.html'));
  petWindow.once('ready-to-show', () => petWindow.showInactive());
  petWindow.on('closed', () => { petWindow = null; });
  timer = setInterval(tick, 35);
}

ipcMain.on('pet-drag-start', startDrag);
ipcMain.on('pet-drag-end', stopDrag);
ipcMain.on('pet-click', handleClick);

app.whenReady().then(() => {
  createPet();
  globalShortcut.register('CommandOrControl+Shift+H', () => {
    if (!petWindow) return;
    if (petWindow.isVisible()) petWindow.hide();
    else petWindow.showInactive();
  });
  globalShortcut.register('CommandOrControl+Shift+Q', () => app.quit());
});

app.on('will-quit', () => {
  clearInterval(timer);
  globalShortcut.unregisterAll();
});
