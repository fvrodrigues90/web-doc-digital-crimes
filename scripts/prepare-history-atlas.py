"""Prepare a local, calibrated Mercator plate and frame-seekable editorial layers."""
import argparse
import hashlib
import io
import json
import math
import re
import unicodedata
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image
from map_geometry import land_mask, marker_xy
from atlas_editorial import compile_styles, https, no_escape, oblique_plate

ROOT = Path(__file__).resolve().parents[1]
W, H = 1440, 1080
NE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_"
DEM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium"
ATTR = "https://raw.githubusercontent.com/tilezen/joerd/master/docs/attribution.md"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def mercator(lat):
    return (1 - math.asinh(math.tan(math.radians(max(-85.051129, min(85.051129, lat))))) / math.pi) / 2


def parts(geometry):
    kind, coords = geometry["type"], geometry["coordinates"]
    return coords if kind.startswith("Multi") else [coords]


def intersects(a, b):
    return a[0] <= b[2] and a[2] >= b[0] and a[1] <= b[3] and a[3] >= b[1]


def prepare(config, offline):
    spec = json.loads(config.read_text(encoding="utf8"))
    editorial = spec.get("editorial") is True
    fixture = spec.get("technicalFixture") is True
    profile=spec.get("visualProfile","topographic-2d" if editorial and not fixture else None)
    if profile not in (None,"topographic-2d","terrain-3d") or profile and (not editorial or fixture):
        raise ValueError("Select a production atlas profile only for a map with real terrain")
    perspective=profile=="terrain-3d"
    if perspective and not spec.get("terrain3d"):
        raise ValueError("The 3D profile needs a calibrated terrain3d camera and elevation cache")
    W,H=(1920,1080) if profile else (1440,1080)
    if fixture and not editorial:
        raise ValueError("A synthetic atlas fixture must use the editorial schema")
    render_assets = compile_styles(spec, ROOT) if editorial else {}
    ratio = spec.get("plateScale",2 if editorial else 1)
    if ratio not in (1,2):
        raise ValueError("Atlas plates support native or double resolution")
    if editorial and ratio==1 and max(spec["camera"]["startScale"],spec["camera"]["endScale"])>1:
        raise ValueError("The approved camera crop needs a double-resolution atlas plate")
    shape = (W*ratio,H*ratio)
    if editorial and not fixture and not https(spec.get("historicalSource")):
        raise ValueError("A historical atlas needs a cited GIS or archival reference")
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", spec["id"]):
        raise ValueError("Invalid atlas id")
    lon, lat = spec["center"]
    span, z = spec["spanDegrees"], spec["terrainZoom"]
    if not (0 < span <= 90 and abs(lat) < 80 and -180 < lon-span/2 < lon+span/2 < 180 and isinstance(z, int) and 0 <= z <= 15):
        raise ValueError("Use a regional extent inside a single Mercator world")
    world = W * 360 / span
    cy = mercator(lat)
    bounds_y = [cy - H/2/world, cy + H/2/world]
    if not 0 < bounds_y[0] < bounds_y[1] < 1:
        raise ValueError("Map crosses Mercator latitude limit")
    south, north = [math.degrees(math.atan(math.sinh(math.pi*(1-2*y)))) for y in reversed(bounds_y)]
    bbox = [lon-span/2, south, lon+span/2, north]
    def mercator_project(coord):
        return ((coord[0]-lon)*world/360+W/2, (mercator(coord[1])-cy)*world+H/2)
    def terrain_project(coord):
        x,y = mercator_project(coord)
        return x*ratio,y*ratio

    cache = ROOT/".cache"/"history-atlas"
    cache.mkdir(parents=True, exist_ok=True)
    inputs = {}
    def fetch(url):
        file = cache/(digest(url.encode())[:20]+"-"+url.split("/")[-1])
        if not file.exists():
            if offline:
                raise ValueError(f"Missing cached input: {url}")
            with urllib.request.urlopen(url, timeout=45) as response:
                data = response.read()
            # An interrupted transfer cannot become a successful cache entry.
            import tempfile
            with tempfile.NamedTemporaryFile(dir=cache, delete=False) as temp:
                temp.write(data)
            Path(temp.name).replace(file)
        data = file.read_bytes()
        inputs[url] = digest(data)
        return data

    size = 256 * 2**z
    x0, y0 = (bbox[0]+180)/360*size, bounds_y[0]*size
    x1, y1 = (bbox[2]+180)/360*size, bounds_y[1]*size
    left, top, right, bottom = math.floor(x0/256), math.floor(y0/256), math.ceil(x1/256), math.ceil(y1/256)
    if not (fixture or perspective) and (right-left)*(bottom-top) > 196:
        raise ValueError("Reduce terrainZoom or the geographic extent (196 tile limit)")
    if perspective:
        # The Tokyo engine supplies the terrain directly; a synthetic DEM is unnecessary.
        dem=np.zeros((1,1),dtype="f4")
    elif fixture:
        u,v=np.meshgrid(np.linspace(-1,1,shape[0]),np.linspace(-1,1,shape[1]))
        ridge=820*np.exp(-((u+.41+.18*np.sin(4*v))**2/.12+(v-.22)**2/.46))
        plateau=510*np.exp(-((u-.58)**2/.09+(v+.42)**2/.24))
        spur=(np.sin(20*u-15*v+7*np.sin(5*v))+.51*np.sin(34*v+18*u+3*np.cos(8*u)))
        detail=34*np.sin(43*u+29*v+8*np.sin(6*v+.5))+24*np.sin(38*v-21*u)
        foothills=(51+ridge*.10+plateau*.14)*spur
        dem=np.maximum(0,66+ridge+plateau+foothills+detail).astype("f4")
    else:
        mosaic = Image.new("F", ((right-left)*256, (bottom-top)*256))
        for x in range(left, right):
            for y in range(top, bottom):
                raw = fetch(f"{DEM}/{z}/{x}/{y}.png")
                tile = np.asarray(Image.open(io.BytesIO(raw)).convert("RGB"), dtype=np.float32)
                heights = tile[:,:,0]*256 + tile[:,:,1] + tile[:,:,2]/256 - 32768
                mosaic.paste(Image.fromarray(heights), ((x-left)*256,(y-top)*256))
        dem = np.asarray(mosaic.resize(shape, Image.Resampling.BILINEAR,
            box=(x0-left*256,y0-top*256,x1-left*256,y1-top*256)))
    meters_per_px = 40075016.69*math.cos(math.radians(lat))/world
    if not perspective:
        dy, dx = np.gradient(dem/(meters_per_px/ratio))
        slope=dx-dy
        if profile=="topographic-2d":
            reference=max(.013,float(np.percentile(np.abs(slope),91)))
            light=np.clip(slope/reference*.23,-.38,.31)
        elif editorial:
            reference=max(.018,float(np.percentile(np.abs(slope),94)))
            light=np.clip(slope/reference*.28,-.37,.30)
        else:
            light=np.clip(slope*1.9,-.34,.32)
    datasets = {}
    def features(dataset):
        if dataset not in datasets:
            if not re.fullmatch(r"[a-z0-9_]+",dataset):
                raise ValueError("Invalid Natural Earth dataset name")
            items = json.loads(fetch(NE+dataset+".geojson"))["features"]
            datasets[dataset] = [f for f in items if f.get("geometry") and
                                 (not f.get("bbox") or intersects(f["bbox"], bbox))]
        return datasets[dataset]
    if spec.get("landFile"):
        data = no_escape(config.parent,spec["landFile"]).read_bytes()
        inputs[spec["landSource"]] = digest(data)
        land_features = json.loads(data)["features"]
        if spec.get("landFeatureIds"):
            land_features = [f for f in land_features if f.get("id") in spec["landFeatureIds"]]
            if {f.get("id") for f in land_features} != set(spec["landFeatureIds"]):
                raise ValueError("Land feature ID not found")
    else:
        land_features = features("land")
    mask = land_mask(land_features, bbox, shape, terrain_project)
    default_palette=["#7d9680","#748b76","#647966","#a8a58d"] if profile else ["#cbb789","#b69c70","#947a59","#c9b8a1"]
    palette = spec.get("terrainColors",default_palette)
    rgb = np.array([tuple(bytes.fromhex(color.removeprefix("#"))) for color in palette])
    land = np.stack([np.interp(dem, [-100,350,1100,3000], rgb[:,i]) for i in range(3)], axis=-1)
    if "surfaceCover" in spec and not perspective:
        cover = spec["surfaceCover"]
        if not (https(cover.get("source")) and cover.get("period") and cover.get("credit")):
            raise ValueError("Surface cover needs its source, survey period and credit")
        cover_path=no_escape(config.parent,cover.get("file"))
        with Image.open(cover_path) as classes:
            if classes.mode not in ("L","P") or classes.size!=shape or not np.allclose(cover.get("bounds",[]),bbox,atol=1e-7,rtol=0):
                raise ValueError(f"Surface cover must be a class-index PNG in the same Mercator extent and {shape} size")
            tags=np.asarray(classes)
            land[tags==10]=[72,104,81]
            land[tags==50]=[151,133,108]
            land[tags==80]=[41,81,98]
        inputs[cover["source"]]=digest(cover_path.read_bytes())
    depth = np.clip(-dem/1800,0,1)
    ocean = np.stack([42-18*depth,94-41*depth,111-42*depth],axis=-1)
    is_land = np.asarray(mask)>0
    if perspective:
        from atlas3d.editorial_plate import terrain_plate
        image,project=terrain_plate(ROOT,spec["terrain3d"],shape,inputs)
        projection="perspective-terrain"
    else:
        sea=(18,38,52) if profile=="topographic-2d" else ocean
        relief=np.where(is_land[:,:,None],land*(1+light[:,:,None]),sea).astype("f4")
        projection = "hillshade" if profile else spec.get("reliefStyle","oblique" if editorial else "hillshade")
        if projection=="oblique":
            strength=spec.get("reliefStrength",.09)
            if not isinstance(strength,(int,float)) or not 0<strength<=.16:
                raise ValueError("reliefStrength must be within (0, .16]")
            relief,warp=oblique_plate(relief,np.where(is_land,dem,0),(W,H),strength)
        elif projection=="hillshade":
            warp=lambda point:point
        else:
            raise ValueError("Choose oblique or hillshade")
        image=Image.fromarray(np.uint8(np.clip(relief,0,255)))
        def project(coord):
            return warp(mercator_project(coord))
    output = ROOT/"public"/"data"/"atlas"/spec["id"]
    output.mkdir(parents=True,exist_ok=True)
    plate = output/"relief.png"
    image.save(plate)

    def path(coords, closed):
        if projection in ("oblique","perspective-terrain"):
            dense=[coords[0]]
            for a,b in zip(coords,coords[1:]):
                length=math.dist(mercator_project(a),mercator_project(b))
                segments=max(1, min(160, math.ceil(length/11)))
                dense.extend([a[0]+(b[0]-a[0])*i/segments,a[1]+(b[1]-a[1])*i/segments] for i in range(1,segments+1))
            coords=dense
        points = [project(p) for p in coords]
        return "M"+"L".join(f"{x:.1f},{y:.1f}" for x,y in points)+("Z" if closed else "")
    for layer in spec["layers"]:
        kind = layer["kind"]
        if not (0 <= layer["at"] < spec["mapSeconds"]):
            raise ValueError("Layer outside the map interval: "+layer["label"])
        if kind in ("point","ring","label","symbol"):
            layer["xy"] = marker_xy(layer["coordinate"], bbox, project, layer["label"])
            if not 0<=layer["xy"][0]<W or not 0<=layer["xy"][1]<H:
                raise ValueError(f"{layer['label']} is outside the common terrain footprint. Reframe.")
            if editorial:
                scale=spec["camera"]["endScale"]
                x,y=layer["xy"]
                lx,ly=layer.get("offset",[50,-32])
                direction=(lx>0)-(lx<0)
                # Reserve the glyph/miniature footprint and the label shelf as
                # well as the point itself. Leave final typography to review.
                text_width=sum(28 if unicodedata.east_asian_width(c) in ("F","W") else
                               19 if c.isupper() else 8 if c in " .iljft" else 15
                               for c in layer["label"])
                label_left=lx+direction*8-(text_width if direction<0 else text_width/2 if direction==0 else 0)
                model=layer.get("modelPlate")
                radius=58 if model else 28 if layer.get("iconPath") else layer.get("radius",8)
                icon_height=99 if model else 57 if layer.get("iconPath") else radius
                bounds=[(-radius,-icon_height),(radius,radius),(label_left,ly-17),(label_left+text_width,ly+17)]
                if not all(6<(x+ox-W/2)*scale+W/2<W-6 and 6<(y+oy-H/2)*scale+H/2<H-6
                           for ox,oy in bounds):
                    raise ValueError(f"{layer['label']} or its label does not fit the final camera crop. Adjust offset or reframe.")
            x, y = map(int, terrain_project(layer["coordinate"]))
            layer["surface"] = "land" if mask.getpixel((x, y)) else "water"
            if layer.get("expectedSurface") in ("land","water") and layer["surface"] != layer["expectedSurface"]:
                raise ValueError(f"{layer['label']} conflicts with the land mask. Check the source and map scale.")
            continue
        if kind not in ("river","line","region","territory","corridor","front","boundary"):
            raise ValueError("Unsupported layer: "+kind)
        if kind=="territory" and not fixture and not (layer.get("period") and layer.get("source")):
            raise ValueError("Historical territories require a period and a source")
        if "file" in layer:
            file = no_escape(config.parent,layer["file"])
            data = file.read_bytes()
            inputs[layer["file"]] = digest(data)
            selected = json.loads(data)["features"]
            if "featureIds" in layer:
                ids=set(layer["featureIds"])
                selected=[f for f in selected if f.get("id") in ids]
                if {f.get("id") for f in selected}!=ids:
                    raise ValueError(f"{layer['label']} references missing GeoJSON feature IDs")
        else:
            names = {s.casefold() for s in layer["names"]}
            selected = [f for f in features(layer["dataset"]) if any(str(v).casefold() in names
                for k,v in f["properties"].items() if k.lower() in ("name","name_en","namealt"))]
        paths = []
        for f in selected:
            geometry = f["geometry"]
            if kind in ("river","line","corridor","front","boundary") and geometry["type"] in ("LineString","MultiLineString"):
                paths.extend(path(line,False) for line in parts(geometry))
            elif kind in ("region","territory") and geometry["type"] in ("Polygon","MultiPolygon"):
                paths.extend("".join(path(ring,True) for ring in polygon) for polygon in parts(geometry))
            elif kind=="boundary":
                raise ValueError(f"{layer['label']} needs LineString or MultiLineString country borders")
        if not paths:
            raise ValueError("No matching geometry: "+layer["label"])
        layer["paths"] = paths
    attribution = b"Last Perspective: synthetic elevation and geography for render verification.\n" if fixture else fetch(ATTR)
    (output/"terrain-attribution.md").write_bytes(attribution)
    spec.update(plate=f"data/atlas/{spec['id']}/relief.png", metersPerPixel=meters_per_px,
        calibration=dict(projection={"oblique":"oblique-heightfield","perspective-terrain":"perspective-terrain"}.get(projection,"EPSG:3857"),
                         center=[lon,lat],worldSize=world,width=W,height=H,bounds=bbox))
    if editorial:
        spec.update(nativePlateSize=list(shape), renderAssets=render_assets)
    if profile:
        spec["visualProfile"]=profile
    (output/"atlas.json").write_text(json.dumps({"atlas":spec},ensure_ascii=False),encoding="utf8")
    files = {p.name:digest(p.read_bytes()) for p in [plate,output/"atlas.json",output/"terrain-attribution.md"]}
    (output/"sources.json").write_text(json.dumps(dict(inputs=inputs,outputs=files,configSha256=digest(config.read_bytes()),
        physicalSource="Last Perspective · feições fictícias" if fixture else "Natural Earth v5.1.2, 1:10m, public domain",
        terrainSource="Last Perspective · elevação sintética" if fixture else "Mapzen Terrain Tiles on AWS",
        historicalSource=spec.get("historicalSource"),landCredit=spec.get("landCredit",spec.get("landSource","Natural Earth")),
        renderAssets=render_assets,terrainStyle=projection,
        elevationRangeMeters=[float(dem.min()),float(dem.max())]),indent=2),encoding="utf8")
    print(f"{output} | {len(inputs)} inputs | {len(spec['layers'])} layers")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("config",type=Path)
    parser.add_argument("--offline",action="store_true")
    args = parser.parse_args()
    prepare(args.config,args.offline)
