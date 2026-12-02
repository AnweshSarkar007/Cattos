from pathlib import Path
from PIL import Image

root = Path('.pet-work/miso')
atlas = Image.open(root / 'final/spritesheet-final.png').convert('RGBA')
states = [
    ('idle', 6), ('running-right', 8), ('running-left', 8), ('waving', 4),
    ('jumping', 5), ('failed', 8), ('waiting', 6), ('running', 6),
    ('review', 6), ('look-row-9', 8), ('look-row-10', 8),
]
for row, (name, count) in enumerate(states):
    folder = root / 'qa/final-frames' / name
    folder.mkdir(parents=True, exist_ok=True)
    for column in range(count):
        cell = atlas.crop((column * 192, row * 208, (column + 1) * 192, (row + 1) * 208))
        cell.save(folder / f'{column:02d}.png')
