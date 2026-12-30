"""Measure stationary terrain in a decoded MP4. ROI coordinates are fractions."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import subprocess
import numpy as np


def binary(name):
    local = Path(__file__).resolve().parents[1]/".cache"/"bin"/(name+".exe")
    return str(local) if local.is_file() else name


def audit(video, windows):
    info = json.loads(subprocess.check_output([binary("ffprobe"), "-v", "error", "-select_streams",
        "v:0", "-show_entries", "stream=width,height,r_frame_rate", "-of", "json", video]))["streams"][0]
    num, den = map(int, info["r_frame_rate"].split("/"))
    width, height = 480, round(480*info["height"]/info["width"])
    if not windows:
        raise ValueError("Provide at least one map hold")
    for w in windows:
        a, b = w["fromFrame"], w["toFrame"]
        l, t, r, d = w["roi"]
        if not (isinstance(a,int) and isinstance(b,int) and 0 <= a < b-1 and 0 <= l < r <= 1 and 0 <= t < d <= 1):
            raise ValueError(f"Invalid hold or crop in {w['id']}")
        w["box"] = [int(l*width), int(t*height), math.ceil(r*width), math.ceil(d*height)]
    end = max(w["toFrame"] for w in windows)
    refs, rows = {}, []
    for w in windows:
        rows.append({**w, "maxMeanRgb":0.0, "peakFrame":w["fromFrame"]})
    command = [binary("ffmpeg"), "-nostdin", "-v", "error", "-xerror", "-i", video, "-map", "0:v:0",
               "-vf", f"scale={width}:{height},format=rgb24", "-fps_mode", "passthrough",
               "-frames:v", str(end), "-f", "rawvideo", "pipe:1"]
    with subprocess.Popen(command, stdout=subprocess.PIPE) as proc:
        try:
            for f in range(end):
                raw = proc.stdout.read(width*height*3)
                if len(raw) != width*height*3:
                    raise ValueError(f"Missing video frame {f}")
                for i,w in enumerate(rows):
                    if not w["fromFrame"] <= f < w["toFrame"]:
                        continue
                    x,y,u,v = w["box"]
                    crop = np.frombuffer(raw,dtype="u1").reshape(height,width,3)[y:v,x:u].astype("i2")
                    if f == w["fromFrame"]:
                        refs[i] = crop
                        w["referenceContrast"] = round(float(crop.mean(axis=2).std()), 3)
                    delta = float(np.abs(crop-refs[i]).mean())
                    if delta > w["maxMeanRgb"]:
                        w.update(maxMeanRgb=delta,peakFrame=f)
        except BaseException:
            proc.kill()
            raise
        if proc.wait():
            raise ValueError("Video decoding failed")
    for w in rows:
        w["review"] = w["maxMeanRgb"] > w.get("threshold",.55) or w["referenceContrast"] < 3
        w["peakSec"] = round(w["peakFrame"]*den/num,3)
    with video.open("rb") as stream:
        return dict(candidateSha256=hashlib.file_digest(stream,"sha256").hexdigest(),
                    fps=info["r_frame_rate"], sampleSize=[width,height], holds=rows)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video",type=Path)
    parser.add_argument("windows",type=Path)
    args = parser.parse_args()
    result = audit(args.video,json.loads(args.windows.read_text(encoding="utf-8-sig")))
    report = args.video.with_suffix(".map-holds.json")
    report.write_text(json.dumps(result,indent=2,ensure_ascii=False)+"\n",encoding="utf8")
    print(report)
    for row in result["holds"]:
        if row["review"]:
            print("Review terrain change or low contrast",row["id"],row["peakSec"])
