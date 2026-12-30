"""Generate original pencil-on-paper and dry-erase friction for annotation cues."""
from pathlib import Path
import wave

import numpy as np


RATE=48000
TRACKS={
    "paper-oval": (23,2101,"paper"),
    "board-arrow": (20,2102,"board"),
    "paper-mark": (19,2103,"paper"),
    "board-underline": (21,2104,"board"),
}


def synthesize(frames,seed,texture):
    length=RATE*frames//30
    time=np.arange(length)/RATE
    random=np.random.default_rng(seed)
    spectrum=np.fft.rfft(random.normal(0,1,length))
    hz=np.fft.rfftfreq(length,1/RATE)
    low,high=(780,4900) if texture=="paper" else (1150,6600)
    filtered=spectrum*(1-np.exp(-(hz/low)**3))*np.exp(-(hz/high)**4)
    grain=np.fft.irfft(filtered,length)
    progress=np.arange(length)/length
    pressure=np.clip(np.minimum(progress/.07,(1-progress)/.15),0,1)
    friction=(.52+.24*np.sin(2*np.pi*(5*time+2*time**2))+.14*np.sin(2*np.pi*16*time))
    if texture=="board":
        phase=2*np.pi*(1340*time+120*time**2)
        grain+=.09*np.sin(phase)*np.sin(np.pi*progress)**4
    left=grain*pressure*friction
    right=np.r_[np.zeros(19),left[:-19]]*.91+left*.12
    stereo=np.stack((left,right),axis=1)
    stereo*=.68/max(.001,np.max(np.abs(stereo)))
    return np.round(stereo*32767).astype("<i2")


def main():
    folder=Path(__file__).resolve().parents[1]/"public/audio/editorial"
    folder.mkdir(parents=True,exist_ok=True)
    for title,(frames,seed,texture) in TRACKS.items():
        with wave.open(str(folder/(title+".wav")),"wb") as file:
            file.setparams((2,2,RATE,0,"NONE","not compressed"))
            file.writeframes(synthesize(frames,seed,texture).tobytes())
        print(f"{title}: {frames} frames at 30 fps")


if __name__=="__main__":
    main()

