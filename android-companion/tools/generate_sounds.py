"""Generate two original, non-musical LiLuc UI signals (PCM mono WAV)."""
import argparse
import math
import struct
import wave
from pathlib import Path

RATE = 24000
DEST = Path(__file__).resolve().parents[1] / 'app/src/main/res/raw'

def signal(duration, pulses):
    out = [0.0] * round(RATE * duration)
    for start, length, center, sweep, richness in pulses:
        n = round(length * RATE)
        off = round(start * RATE)
        for k in range(n):
            t = k / RATE
            # Smooth on/off ramps; slight downward glide, no recognizable melody.
            attack = min(1.0, t / .012)
            release = min(1.0, (length-t) / .045)
            env = math.sin(math.pi / 2 * max(0, attack))**2 * math.sin(math.pi / 2 * max(0, release))**2
            env *= math.exp(-t * 3.5)
            phase = 2 * math.pi * (center*t + sweep*t*t/2)
            v = math.sin(phase) + richness*math.sin(phase*1.72 + .3)
            out[off+k] += v*env
    peak = max(abs(v) for v in out)
    # Conservatively normalized, no clipping. Actual volume is set by Android.
    return struct.pack('<'+'h'*len(out), *(int(v / peak * 17500) for v in out))

SIGNALS = {
    'liluc_normal': signal(.44, [(0.01,.16,925,-310,.20),(.20,.20,925,-310,.14)]),
    'liluc_urgent': signal(1.02, [(0.01,.22,1150,-500,.27),(.29,.22,1150,-500,.27),(.57,.36,1150,-500,.27)]),
}

def validate():
    for name, pcm in SIGNALS.items():
        p=DEST/(name+'.wav')
        with wave.open(str(p),'rb') as f:
            assert f.getnchannels()==1 and f.getsampwidth()==2 and f.getframerate()==RATE
            assert f.readframes(f.getnframes())==pcm, p
        assert max(abs(v) for v in struct.unpack('<'+'h'*(len(pcm)//2),pcm))<=17500
    assert SIGNALS['liluc_normal']!=SIGNALS['liluc_urgent']
    print('LiLuc: 2 distinct original notification effects verified')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--check',action='store_true')
    if not parser.parse_args().check:
        DEST.mkdir(parents=True,exist_ok=True)
        for name, pcm in SIGNALS.items():
            with wave.open(str(DEST/(name+'.wav')),'wb') as f:
                f.setnchannels(1); f.setsampwidth(2); f.setframerate(RATE); f.writeframes(pcm)
    validate()
