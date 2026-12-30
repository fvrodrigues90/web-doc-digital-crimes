"""Restore the six local models from a pinned Kenney City Builder archive."""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import struct
from zipfile import ZipFile

REPOSITORY = "https://github.com/KenneyNL/Starter-Kit-City-Builder"
MODELS = ("building-small-a", "building-small-b", "building-garage",
          "road-straight", "road-corner", "grass-trees")
ROOT = Path(__file__).resolve().parents[1]


def embed_texture(data, texture):
    magic, version, size, json_size, json_type = struct.unpack_from("<4sIIII", data)
    if (magic, version, size, json_type) != (b"glTF", 2, len(data), 0x4E4F534A):
        raise ValueError("Expected a GLB 2.0 model")
    doc = json.loads(data[20:20 + json_size])
    bin_start = 20 + json_size
    if len(doc["buffers"]) != 1 or "uri" in doc["buffers"][0]:
        raise ValueError("Expected one embedded buffer")
    images = doc.get("images", [])
    if not images or any(image.get("uri") != "Textures/colormap.png" for image in images):
        raise ValueError("Unexpected Kenney texture reference")
    bin_size, bin_type = struct.unpack_from("<II", data, bin_start)
    if bin_type != 0x004E4942 or bin_start + 8 + bin_size != len(data):
        raise ValueError("Invalid GLB binary chunk")
    binary = data[bin_start + 8:] + texture
    views = doc["bufferViews"]
    view_index = len(views)
    views.append({"buffer": 0, "byteOffset": bin_size, "byteLength": len(texture)})
    for image in images:
        del image["uri"]
        image.update({"bufferView": view_index, "mimeType": "image/png"})
    doc["buffers"][0]["byteLength"] = len(binary)

    encoded = json.dumps(doc, separators=(",", ":")).encode()
    encoded += b" " * (-len(encoded) % 4)
    binary += b"\0" * (-len(binary) % 4)
    chunks = (struct.pack("<II", len(encoded), 0x4E4F534A) + encoded
              + struct.pack("<II", len(binary), 0x004E4942) + binary)
    return struct.pack("<4sII", magic, version, len(chunks) + 12) + chunks


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("commit")
    args = parser.parse_args()
    if not re.fullmatch("[0-9a-f]{40}", args.commit):
        parser.error("The commit must be a full Git SHA")
    prefix = f"Starter-Kit-City-Builder-{args.commit}/"
    with ZipFile(args.archive) as archive:
        readme = archive.read(prefix + "README.md")
        if b"CC0 licensed" not in readme:
            raise ValueError("CC0 license evidence is absent in the upstream README")
        texture = archive.read(prefix + "models/Textures/colormap.png")
        models = []
        for name in MODELS:
            source = archive.read(prefix + "models/" + name + ".glb")
            models.append((name, sha256(source).hexdigest(), embed_texture(source, texture)))

    output = ROOT / "public" / "assets3d" / "kenney-city"
    output.mkdir(parents=True, exist_ok=True)
    (output / "README.md").write_bytes(readme)
    assets = []
    for name, original_hash, model in models:
        filename = name + ".glb"
        (output / filename).write_bytes(model)
        assets.append({"id": "kenney-" + name, "path": "assets3d/kenney-city/" + filename,
                       "originalSha256": original_hash, "sha256": sha256(model).hexdigest()})
    manifest = {"repository": REPOSITORY, "commit": args.commit, "assetLicense": "CC0-1.0",
                "sourceTextureSha256": sha256(texture).hexdigest(), "assets": assets}
    (output / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"{len(assets)} modelos com textura incorporada")


if __name__ == "__main__":
    main()
