"""Render the original soundtrack with Python, NumPy and FFmpeg."""
from pathlib import Path
import subprocess
import numpy as np

ROOT = Path(__file__).resolve().parent
RATE = 44100
# Each bar pairs a voicing with a melody. Zero leaves the note ringing.
filename = 'assets/paper-stars.mp3'
step, instrument = 0.4, 'piano'
bars = [
    ([50,57,61,66], [69,0,73,74,0,0,73,0]),
    ([47,54,57,62], [69,0,0,66,0,0,0,64]),
    ([43,50,59,62], [66,0,67,0,71,0,69,0]),
    ([45,52,57,61], [64,0,0,0,0,61,64,0]),
    ([50,57,61,66], [69,0,73,74,0,76,78,0]),
    ([47,54,57,62], [76,0,74,0,73,0,69,0]),
    ([43,50,59,62], [71,0,69,67,0,0,66,0]),
    ([45,52,57,62], [64,0,0,62,0,0,0,0]),
]
length = round(RATE * step * sum(len(m) for _, m in bars))
mix = np.zeros((length, 2))

def note(at, midi, volume, pan, kind):
    t = np.arange(round(RATE * 4.5)) / RATE
    phase = 2 * np.pi * 440 * 2**((midi - 69)/12) * t
    if kind == 'pad':
        wave = np.sin(phase) + 0.55*np.sin(1.003*phase) + 0.25*np.sin(2*phase)
        wave *= (1 - np.exp(-4*t)) * np.exp(-1.1*t)
    else:
        bright = 0.32 if kind == 'harp' else 0.16
        wave = (np.sin(phase) + 0.34*np.sin(1.0009*phase)
                + 0.29*np.sin(2.001*phase)*np.exp(-1.7*t)
                + bright*np.sin(3.004*phase)*np.exp(-4*t)
                + 0.08*np.sin(5.012*phase)*np.exp(-7*t))
        wave *= (1 - np.exp(-250*t)) * np.exp(-t*(1.28 + (midi-48)/47))
    wave *= volume * np.clip((4.5-t)*6, 0, 1)
    voice = wave[:,None] * np.sqrt([1-pan,pan])
    start = round(RATE * at) % length
    cut = min(length-start,len(t))
    mix[start:start+cut] += voice[:cut]
    mix[:len(t)-cut] += voice[cut:]

for i,(chord,melody) in enumerate(bars):
    bar = i * step * len(melody)
    for pitch in chord[:3]:
        note(bar, pitch, .17, .5, 'pad')
    for j,lead in enumerate(melody):
        time = bar + step*j
        pick = (0,1,2,3,2,1,3,2)[j]
        note(time+.012, chord[pick], .28 if j else .49, .22+pick*.15, instrument)
        if lead:
            note(time,lead,.57 if j else .69,.52,instrument)

# Circular stereo echoes let the last bar sustain into the first.
dry = mix.copy()
for n in range(1, 10):
    mix += (0.54**n)*0.5*np.roll(dry[:,::-1] if n%2 else dry,round(RATE*.31*n),axis=0)
mix = np.tanh(mix * 1.35 / np.abs(mix).max()) * .93
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(RATE),
                '-ac','2','-i','-','-codec:a','libmp3lame','-b:a','160k',str(ROOT / filename)],
               input=mix.astype('<f4').tobytes(),check=True)

