# Miso Desktop Pet

Miso is an animated cat that lives in a transparent Windows desktop window. It stays above other windows, strolls between the edges of the current monitor, can be dragged around the desktop, and waves when clicked.

## Get the app

The repository includes a portable Windows executable and a per-user setup package in `dist/`:

- `dist/MisoDesktopPet.exe` — run Miso directly. The sprite frames are embedded in the executable, so it does not need the project folder, Node.js, or npm at runtime.
- `dist/Miso-Desktop-Pet-Setup.exe` — install Miso for the current Windows account. Setup creates Desktop and Start Menu shortcuts and registers an uninstaller in **Settings > Apps > Installed apps**.

The setup installs to `%LOCALAPPDATA%\Programs\Miso Desktop Pet`. It does not need administrator access. The executable and installer are unsigned; Windows may show an unknown-publisher or SmartScreen notice.

## Controls and behavior

| Action | Control |
| --- | --- |
| Move Miso | Hold the left mouse button on the cat and drag |
| Make Miso wave | Click the cat without dragging |
| Hide or show Miso | `Ctrl + Shift + H` |
| Quit Miso | `Ctrl + Shift + Q`, or right-click Miso and choose **Quit Miso** |

Miso pauses for a random interval between walks. It moves toward the opposite edge of the current monitor and settles at the bottom of the work area. After a drag, it waits briefly before walking again. Its idle and wave states animate while the pointer response makes it lean toward the cursor. Clicks pass through the transparent portions outside the cat's image.

## Build the Windows executable and setup package

On Windows, run `build-installer.cmd` from the project folder. The script compiles the native Windows Forms app, embeds its sprite frames, and creates both files in `dist/`:

```text
dist/MisoDesktopPet.exe
dist/Miso-Desktop-Pet-Setup.exe
```

This build uses the .NET Framework C# compiler and Windows IExpress. `build-native.ps1` builds only the portable executable. The sprite assets must be present at `.pet-work/miso/qa/frames/` when building.

## Run the Electron development version

The repository also contains the Electron source. With Node.js and npm installed, run:

```powershell
npm install
npm start
```

To build the Electron NSIS installer instead, run `npm run build:win`. That build downloads Electron and electron-builder the first time dependencies are installed and writes its output under `dist/`.

## Browser collection page

Open `index.html` in a browser to view the responsive pet collection page, preview Miso's moods, and open the pet files. The page uses preview and atlas files under `.pet-work/miso/`; keep those assets in place if you want to use the page.

## Project layout

```text
.
├── index.html                  # Responsive pet collection page
├── styles.css                  # Collection page styling
├── app.js                      # Collection page interactions
├── package.json                # Electron app and NSIS packaging configuration
├── build-installer.cmd         # Build the native EXE and setup package
├── build-native.ps1            # Build the native portable EXE
├── native/MisoDesktopPet.cs    # Native desktop pet implementation
├── installer/                  # Per-user setup script and IExpress packaging
├── desktop/                    # Electron desktop pet implementation
└── .pet-work/miso/qa/frames/   # PNG animation frames
```

The native executable embeds the frames it uses from these directories:

- `idle/`
- `waving/`
- `running-left/`
- `running-right/`

The Electron build uses the frame assets from the same `qa/frames/` tree.
