"""Expose the Tokyo terrain renderer and its ground projection to the atlas."""
import hashlib
import re

import numpy as np
from PIL import Image

from atlas_editorial import no_escape


def terrain_plate(root, scene, shape, inputs):
    from atlas3d.engine import Engine

    cache = no_escape(root/".cache", scene["cache"])
    regions = scene["regions"]
    names = list(regions)
    if not 1 <= len(names) <= 3:
        raise ValueError("Use one to three terrain levels, in order from regional to local")
    for name, profile in regions.items():
        if not re.fullmatch(r"[a-z0-9-]+", name) or len(profile)!=5 or profile[2]<=0:
            raise ValueError("Invalid calibrated terrain level")
        for suffix in (".npy","-water.png"):
            path=cache/(name+suffix)
            with path.open("rb") as source:
                inputs[path.relative_to(root).as_posix()] = hashlib.file_digest(source,"sha256").hexdigest()
    focus=scene["focus"]
    distance,pitch,bearing=(scene[k] for k in ("distanceKm","pitch","bearing"))
    if (len(focus)!=2 or not np.isfinite([*focus,distance,pitch,bearing]).all()
        or abs(focus[0])>180 or abs(focus[1])>=80 or distance<=0 or not 18<=pitch<=85):
        raise ValueError("Invalid perspective camera for the terrain")
    engine=Engine(shape,regions,cache)
    engine.fb.clear(.067,.16,.21,1,depth=1)
    engine.paint_terrain(names,focus,distance,pitch,bearing)
    image=Image.frombytes("RGB",shape,engine.fb.read(components=3)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)

    def project(coord):
        x,y=engine.xy(*coord[:2])
        z=engine.surface.height(x,y)
        px,py=engine.project((x,y,z))
        if px==-9999 or not np.isfinite([px,py]).all():
            raise ValueError("Geometry falls behind the perspective camera. Trim it to the scene.")
        return px,py

    return image,project
