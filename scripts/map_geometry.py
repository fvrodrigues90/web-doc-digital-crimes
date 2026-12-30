"""Geographic helpers for the atlas and offline documentary plates (WGS84)."""
import math
from PIL import Image, ImageDraw


def near(lon, center):
    return lon + 360 * math.floor((center - lon + 180) / 360)


def marker_xy(coord, bounds, project, label):
    west, south, east, north = bounds
    lon, lat = coord
    if not (-180 <= lon <= 180 and -90 <= lat <= 90):
        raise ValueError(f"{label} requires WGS84 longitude, latitude")
    lon = near(lon, (west + east) / 2)
    if not (west <= lon < east and south < lat <= north):
        raise ValueError(f"{label} outside map bounds {bounds}. Reframe the map.")
    return project((lon, lat))


def land_mask(features, bounds, size, project):
    """Draw every intersecting world copy. Preserve holes and clip at raster edges."""
    west, south, east, north = bounds
    mask = Image.new("L", size)
    draw = ImageDraw.Draw(mask)
    for feature in features:
        geo = feature["geometry"]
        if not geo or geo["type"] not in ("Polygon", "MultiPolygon"):
            continue
        polys = [geo["coordinates"]] if geo["type"] == "Polygon" else geo["coordinates"]
        for poly in polys:
            # Natural Earth cuts polygons at the date line. Shift each entire
            # polygon, never individual vertices on opposite sides of Greenwich.
            xs, ys = zip(*(p[:2] for p in poly[0]))
            if max(ys) < south or min(ys) > north:
                continue
            for world in range(math.ceil((west-max(xs))/360), math.floor((east-min(xs))/360)+1):
                for i, ring in enumerate(poly):
                    draw.polygon([project((p[0]+360*world, p[1])) for p in ring], fill=0 if i else 255)
    return mask


def flat_map(features, bounds, size, sea="#173b4b", land="#607e71"):
    """Return a cropped equirectangular map, a checked marker function and mask."""
    west, south, east, north = bounds
    if not (0 < east-west <= 360 and -90 <= south < north <= 90):
        raise ValueError("Use west, south, east, north with continuous longitudes")
    def project(coord):
        return ((coord[0]-west)*size[0]/(east-west), (north-coord[1])*size[1]/(north-south))
    mask = land_mask(features, bounds, size, project)
    image = Image.new("RGB", size, sea)
    image.paste(land, (0, 0, *size), mask)
    def marker(coord, label):
        return marker_xy(coord, bounds, project, label)
    return image, marker, mask
