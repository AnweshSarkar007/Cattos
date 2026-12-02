from pathlib import Path
from PIL import Image
import imageio_ffmpeg

root = Path('.pet-work/miso/qa/final-frames')
out = Path('.pet-work/miso/qa/final-previews')
out.mkdir(parents=True, exist_ok=True)
standard = ['idle', 'running-right', 'running-left', 'waving', 'jumping', 'failed', 'waiting', 'running', 'review']

def frames_for(state):
    return [Image.open(p).convert('RGBA') for p in sorted((root / state).glob('*.png'))]

def save_gif(name, frames, duration=140):
    frames[0].save(out / name, save_all=True, append_images=frames[1:], duration=duration, loop=0, disposal=2, optimize=False)

all_frames = [frame for state in standard for frame in frames_for(state)]
save_gif('all-states.gif', all_frames, 140)
save_gif('idle-jump-idle.gif', frames_for('idle') + frames_for('jumping') + frames_for('idle'), 140)
save_gif('look-loop.gif', frames_for('look-row-9') + frames_for('look-row-10'), 125)

mp4 = out / 'all-states.mp4'
writer = imageio_ffmpeg.write_frames(str(mp4), size=(192, 208), fps=8, codec='libx264', pix_fmt_in='rgb24', pix_fmt_out='yuv420p', quality=8)
writer.send(None)
for frame in all_frames:
    writer.send(frame.convert('RGB').tobytes())
writer.close()
print({'all_states_gif': str(out / 'all-states.gif'), 'idle_jump_idle_gif': str(out / 'idle-jump-idle.gif'), 'look_loop_gif': str(out / 'look-loop.gif'), 'all_states_mp4': str(mp4)})
