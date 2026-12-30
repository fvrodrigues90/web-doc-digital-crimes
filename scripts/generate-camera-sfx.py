"""Create pitched camera cues with distinct motion contours and gentle tails."""
from pathlib import Path
import hashlib
import json
import math
import struct
import wave

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'public/audio/editorial'
RATE = 48000
SPECS = {
    'camera-push': (1.4, 120, 320, .55),
    'camera-pull': (1.4, 300, 108, .40),
    'camera-pan': (1.4, 162, 204, .48),
}

def generate():
    records = []
    for name, (duration, start_hz, end_hz, attack) in SPECS.items():
        phase = 0
        samples = []
        for i in range(round(duration * RATE)):
            p = i / (duration * RATE)
            sweep = p * p * (3 - 2 * p)
            phase += math.tau * start_hz * (end_hz / start_hz) ** sweep / RATE
            rise = math.sin(math.pi / 2 * min(1, p / attack)) ** 2
            tail = math.cos(math.pi / 2 * max(0, (p - attack) / (1 - attack))) ** 2
            body = math.sin(phase) + .23 * math.sin(2 * phase) + .10 * math.sin(3 * phase)
            accent = .17 * math.sin(phase * 1.50) * math.exp(-((p - attack) / .14) ** 2)
            samples.append((body + accent) * rise * tail)
        gain = .48 / max(abs(sample) for sample in samples)
        path = OUTPUT / f'{name}.wav'
        with wave.open(str(path), 'wb') as audio:
            audio.setparams((2, 2, RATE, 0, 'NONE', 'not compressed'))
            audio.writeframes(b''.join(struct.pack('<hh', round(sample * gain * 32767),
                                                  round(sample * gain * 32767)) for sample in samples))
        records.append(dict(id=f'editorial-{name}', path=f'audio/editorial/{path.name}',
                            channels=2, sampleRate=RATE, durationSec=duration,
                            sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
    (OUTPUT / 'camera-generation.json').write_text(json.dumps(dict(
        generator='scripts/generate-camera-sfx.py', sourceType='original',
        license='Project-Original', assets=records), indent=2)+'\n', encoding='utf8')

if __name__ == '__main__':
    generate()
