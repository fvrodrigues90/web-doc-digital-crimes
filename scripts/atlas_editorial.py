"""Compile cited editorial symbols and a fixed, geographically registered relief view."""
from datetime import date
from hashlib import sha256
import json
import math
import re
from urllib.parse import urlparse

import numpy as np
from PIL import Image


EDITORIAL_KINDS = {"symbol", "corridor", "front", "territory", "boundary"}


def https(value):
    return isinstance(value, str) and urlparse(value).scheme == "https" and bool(urlparse(value).netloc)


def no_escape(directory, relative):
    if not isinstance(relative, str):
        raise ValueError("Expected a relative asset path")
    path = (directory / relative).resolve()
    if not path.is_relative_to(directory.resolve()):
        raise ValueError(f"Asset must be inside {directory}: {relative}")
    return path


def sample(grid, x, y):
    x = np.clip(x, 0, grid.shape[1]-1)
    y = np.clip(y, 0, grid.shape[0]-1)
    ix = np.minimum(x.astype(int),grid.shape[1]-2)
    iy = np.minimum(y.astype(int),grid.shape[0]-2)
    a, b = x-ix, y-iy
    top = grid[iy,ix]*(1-a)+grid[iy,ix+1]*a
    bottom = grid[iy+1,ix]*(1-a)+grid[iy+1,ix+1]*a
    return top*(1-b)+bottom*b


def oblique_plate(rgb, height, plate_size, strength):
    """Project a fixed elevation surface, cropping to the shared valid footprint."""
    w, h = plate_size
    rows, columns = height.shape
    elev = np.maximum(height, 0)
    scale = max(75.0, float(np.percentile(elev, 98)))
    # Bound extreme peaks while retaining depth on low-lying terrain.
    lift = np.minimum(elev / scale, 1.4).astype("f4") * strength
    # Limit vertical compression so each column has one inverse and steep
    # ridges cannot fold over or create phantom repeated bands in the plate.
    max_gradient=float(np.max(np.diff(lift,axis=0)))*(rows-1)
    if max_gradient>.72:
        lift*=.72/max_gradient
    top, bottom = float(-lift[0].min())+.002, float(1-lift[-1].max())-.002
    if bottom-top < .7:
        raise ValueError("Oblique height projection needs overscan or lower reliefStrength")
    raw_y = np.linspace(0,1,rows,dtype="f4")
    v = np.linspace(top,bottom,rows,dtype="f4")
    projected_y = raw_y[:,None]-lift
    x = np.linspace(0,columns-1,columns,dtype="f4")[None,:]
    py = np.column_stack([np.interp(v,column,raw_y) for column in projected_y.T]).astype("f4")
    pixels = np.stack([sample(rgb[:,:,i],x,py*(rows-1)) for i in range(3)],axis=2)

    def warp(point):
        px,py = point
        if not (0 <= px <= w and 0 <= py <= h):
            return px, ((py/h)-top)*h/(bottom-top)
        z = sample(lift,np.asarray(px/w*(columns-1)),np.asarray(py/h*(rows-1)))
        return px, (py/h-float(z)-top)*h/(bottom-top)

    return pixels, warp


def compile_styles(spec, root):
    style_dir = root/"public/vendor/documentary-icons"
    palette = json.loads((root/"config/atlas-editorial.json").read_text(encoding="utf8"))
    icons = {i["id"]:i for i in json.loads((style_dir/"assets.json").read_text(encoding="utf8"))["icons"]}
    frame_rate = spec.setdefault("fps", 30)
    fixture = spec.get("technicalFixture") is True
    if frame_rate not in (24,30,60):
        raise ValueError("Use a documentary FPS of 24, 30, or 60")
    if not all(math.isfinite(spec[name]) and spec[name]>=0 and
               abs(spec[name]*frame_rate-round(spec[name]*frame_rate))<1e-7
               for name in ("globeSeconds","mapSeconds")) or spec["mapSeconds"]<3:
        raise ValueError("Editorial atlas durations must land on frames and allow at least three seconds for the map")
    final = round(spec["mapSeconds"]*frame_rate)
    cam = spec.get("camera", {"settleFrame":0,"startScale":1,"endScale":1})
    if not isinstance(cam.get("settleFrame"),int) or isinstance(cam["settleFrame"],bool) or not 0<=cam["settleFrame"]<final:
        raise ValueError("Invalid atlas camera settleFrame")
    if not all(isinstance(cam.get(k),(int,float)) and math.isfinite(cam[k]) and 1<=cam[k]<=1.35
               for k in ("startScale","endScale")):
        raise ValueError("Use a camera crop scale from 1 to 1.35")
    if cam["startScale"]!=cam["endScale"] and cam["settleFrame"]<2:
        raise ValueError("A moving camera needs a defined frame interval before the map holds")
    spec["camera"]=cam
    sources = {}
    ids = set()
    for layer in spec["layers"]:
        layer_id,kind = layer.get("id"),layer.get("kind")
        if not isinstance(layer_id,str) or not re.fullmatch(r"[a-z][a-z0-9-]{0,50}",layer_id) or layer_id in ids:
            raise ValueError("Every editorial layer needs a unique ID")
        ids.add(layer_id)
        at = layer["at"]*frame_rate
        if not math.isfinite(at) or abs(at-round(at))>1e-7:
            raise ValueError(f"{layer_id}: at must land on a frame")
        begin = round(at)
        until = layer.get("untilFrame",final)
        reveal = layer.get("revealFrames",palette["defaultRevealFrames"])
        if not all(isinstance(v,int) and not isinstance(v,bool) for v in (until,reveal)) or not 0<reveal<=until-begin or not cam["settleFrame"]<=begin<until<=final:
            raise ValueError(f"{layer_id}: time outside the fixed camera/reading window")
        layer.update(atFrame=begin,untilFrame=until,revealFrames=reveal)
        if kind not in EDITORIAL_KINDS and kind not in {"point","ring","label","region","river","line"}:
            raise ValueError(f"{layer_id}: unknown map layer")
        cue = layer.get("narrationCue")
        if not fixture and not (https(layer.get("source")) and
                               isinstance(layer.get("period"),str) and layer["period"].strip() and
                               isinstance(cue,str) and cue.strip()):
            raise ValueError(f"{layer_id}: cite the source, period, and narrationCue")
        offset=layer.get("narrationOffsetFrames",0)
        if not isinstance(offset,int) or isinstance(offset,bool) or not 0<=offset<=3*frame_rate or offset and not layer.get("offsetReason"):
            raise ValueError(f"{layer_id}: a delayed narration cue needs a frame offset and editorial reason")
        if kind in EDITORIAL_KINDS:
            if layer.get("status") not in {"documented","approximate","schematic"}:
                raise ValueError(f"{layer_id}: define the geographic precision in status")
            if not isinstance(layer.get("legend"),str) or not layer["legend"].strip():
                raise ValueError(f"{layer_id}: missing legend")
            if kind in {"front","territory","boundary"} and not layer.get("file"):
                raise ValueError(f"{layer_id}: control, fronts and borders require explicit source geometry")
        if kind=="boundary":
            snapshot=layer.get("boundaryDate","")
            if not isinstance(snapshot,str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}",snapshot):
                raise ValueError(f"{layer_id}: supply the border snapshot as boundaryDate (YYYY-MM-DD)")
            try:
                date.fromisoformat(snapshot)
            except ValueError as error:
                raise ValueError(f"{layer_id}: invalid boundaryDate") from error
            if layer.get("boundaryBasis") not in {"legal","reference"}:
                raise ValueError(f"{layer_id}: boundaryBasis must be legal or reference")
            if layer["status"]=="schematic":
                raise ValueError(f"{layer_id}: country borders need documented or approximate geometry")
            if snapshot[:4] not in layer["legend"]:
                raise ValueError(f"{layer_id}: include the border snapshot year in the visible legend")
        if kind=="symbol":
            style = palette["symbols"].get(layer.get("symbol"))
            if not style:
                raise ValueError(f"{layer_id}: select a symbol from config/atlas-editorial.json")
            team = layer.get("side","civil" if style["domain"]=="civil" else "neutral")
            if team not in palette["colors"]:
                raise ValueError(f"{layer_id}: unknown symbol side")
            if not fixture and style["domain"]=="military" and team=="civil":
                raise ValueError(f"{layer_id}: use a military or neutral affiliation")
            layer["color"]=palette["colors"][team]
            icon=icons[style["icon"]]
            mask=style_dir/"mask"/f'{icon["id"]}.png'
            key=f'vendor/documentary-icons/mask/{icon["id"]}.png'
            raw=mask.read_bytes()
            if sha256(raw).hexdigest()!=icon["pngSha256"]:
                raise ValueError(f"{layer_id}: icon hash changed. Rebuild the icon library.")
            sources[key]={"sha256":icon["pngSha256"],"source":icon["url"],
                          "credit":icon["authoredBy"],"license":icon["license"],
                          "licenseUrl":icon["licenseUrl"]}
            layer["iconPath"]=key
            if "modelPlate" in layer:
                model=layer["modelPlate"]
                if not (isinstance(model,dict) and https(model.get("source")) and model.get("credit") and model.get("license")):
                    raise ValueError(f"{layer_id}: a 3D render needs a source, credit and license")
                asset=no_escape(root/"public",model.get("path"))
                with Image.open(asset) as image:
                    if image.format!="PNG" or "A" not in image.getbands() or image.getchannel("A").getextrema()!=(0,255):
                        raise ValueError(f"{layer_id}: 3D symbol must be an RGBA PNG with an actual transparent background")
                entry={**model,"path":asset.relative_to(root/"public").as_posix(),"sha256":sha256(asset.read_bytes()).hexdigest()}
                layer["modelPlate"]=entry
                sources[entry["path"]]=entry
        elif kind in {"corridor","front","boundary"}:
            style=palette["lines"].get(layer.get("corridor") if kind=="corridor" else kind)
            if not style or kind=="corridor" and layer.get("corridor") in {"front","boundary"}:
                raise ValueError(f"{layer_id}: unknown corridor type")
            layer.update(color=style["color"],strokeWidth=style["width"],dash=style["dash"])
        elif kind=="territory":
            if layer.get("side") not in ("side-a","side-b","contested","neutral"):
                raise ValueError(f"{layer_id}: select a side and name it in the legend")
            layer.update(color=palette["colors"][layer["side"]], dash="8 6" if
                         layer["status"]!="documented" or layer["side"]=="contested" else "")
            layer["pattern"]=layer["side"]
    for frame in sorted({layer["atFrame"] for layer in spec["layers"]}):
        legends={layer["legend"] for layer in spec["layers"] if layer.get("legend") and layer["atFrame"]<=frame<layer["untilFrame"]}
        if len(legends)>12:
            raise ValueError(f"Too many simultaneous legend entries at frame {frame}. Group them or use another view.")
    return sources
