"""Official Sketchfab metadata and private asset cache. Runs in Python or Blender MCP."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from tempfile import TemporaryDirectory
from contextlib import contextmanager
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError

ROOT = Path(__file__).resolve().parent.parent
API = "https://api.sketchfab.com/v3"
LIMIT = 250 * 1024 * 1024

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None

def request(url, auth=None, limit=4*1024*1024):
    parts = urlsplit(url)
    if parts.scheme != "https" or (auth and parts.netloc != "api.sketchfab.com"):
        raise ValueError("Invalid endpoint")
    headers = {"User-Agent": "LastPerspective/1.0"}
    if auth:
        headers["Authorization"] = auth
    try:
        with build_opener(NoRedirect()).open(Request(url, headers=headers), timeout=90) as response:
            data = response.read(limit+1)
    except HTTPError as exc:
        raise RuntimeError(f"{parts.hostname}: HTTP {exc.code}") from None
    if len(data)>limit:
        raise ValueError("Asset exceeds the configured size limit")
    return data

def eligible(model):
    license_url = (model.get("license") or {}).get("url","").replace("http://","https://",1)
    allowed = {"https://creativecommons.org/publicdomain/zero/1.0/": "CC0-1.0",
               **{f"https://creativecommons.org/licenses/by/{v}/": f"CC-BY-{v}" for v in ("2.0","2.5","3.0","4.0")}}
    uid, page = model.get("uid",""), model.get("viewerUrl","")
    author = (model.get("user") or {}).get("displayName")
    if (model.get("isDownloadable") is not True
            or not re.fullmatch(r"[a-f0-9]{32}",uid) or urlsplit(page).netloc!="sketchfab.com"
            or not page.startswith("https://sketchfab.com/3d-models/") or not page.rstrip("/").endswith(uid)):
        raise ValueError("Unavailable model or invalid source")
    author=author or "uncredited"
    title=model.get("name") or uid
    return dict(provider="sketchfab", id=uid,title=title,creator=author,sourcePage=page,
                license=allowed.get(license_url) or (model.get("license") or {}).get("label") or "unspecified",licenseUrl=license_url,downloadable=True,redistribution="incorporated-only",
                sourceUpdatedAt=model.get("updatedAt") or model.get("publishedAt"),
                attribution=f'{title} — {author}, Sketchfab. {page} · {license_url}')

def verify(uid):
    if not re.fullmatch(r"[0-9a-f]{32}",uid):
        raise ValueError("Invalid model UID")
    record=eligible(json.loads(request(API+"/models/"+uid)))
    if record["id"]!=uid:
        raise ValueError("Sketchfab returned a different model")
    return record

def search(query):
    data=json.loads(request(API+"/search?"+urlencode(dict(type="models",downloadable="true",q=query,count=24))))
    def verify_row(row):
        uid=row.get("uid","")
        if not re.fullmatch(r"[0-9a-f]{32}",uid):
            return None
        try:
            return verify(uid)
        except ValueError:
            return None
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(max_workers=4) as workers:
        return [m for m in workers.map(verify_row,data["results"]) if m]

def authorization():
    try:
        import bpy
    except ImportError:
        bpy=None
    if bpy and getattr(bpy.context.scene,"blendermcp_use_sketchfab",False):
        prefs=bpy.context.preferences.addons.get("blender_mcp")
        key=(getattr(prefs.preferences,"sketchfab_api_key","") if prefs else "") or getattr(bpy.context.scene,"blendermcp_sketchfab_api_key","")
        if key:
            return "Token "+key
    token=os.environ.get("SKETCHFAB_OAUTH_ACCESS_TOKEN")
    if token:
        return "Bearer "+token
    raise ValueError("Run cache_model in the authenticated Blender MCP or supply an authorized OAuth token locally.")

@contextmanager
def import_lock(directory):
    # Both the OS lock and its owner disappear on process exit. The marker can be reused.
    with (directory/".import.lock").open("a+b") as handle:
        if os.name=="nt":
            import msvcrt
            if handle.tell()==0:
                handle.write(b"0")
                handle.flush()
            handle.seek(0)
            msvcrt.locking(handle.fileno(),msvcrt.LK_LOCK,1)
        else:
            import fcntl
            fcntl.flock(handle,fcntl.LOCK_EX)
        yield

def cache_model(uid, root=ROOT):
    model=verify(uid)
    directory=Path(root)/".cache/model-assets/sketchfab"/uid
    directory.mkdir(parents=True,exist_ok=True)
    with import_lock(directory):
        version=hashlib.sha256(json.dumps(model,sort_keys=True).encode()).hexdigest()
        target=directory/version
        if (target/"provenance.json").is_file():
            manifest=json.loads((target/"provenance.json").read_text(encoding="utf-8"))
            if hashlib.sha256((target/"asset.glb").read_bytes()).hexdigest()!=manifest["sha256"]:
                raise ValueError("Cached asset checksum mismatch")
            return {"cacheHit":True,"directory":str(target),"manifest":manifest}
        offers=json.loads(request(API+"/models/"+uid+"/download",authorization()))
        offer=offers.get("glb") or offers.get("gltf") or {}
        if not offer.get("url"):
            raise ValueError("No GLB or glTF download available")
        with TemporaryDirectory(dir=directory) as temp:
            stage=Path(temp)
            source=stage/"original"
            source.write_bytes(request(offer["url"],limit=LIMIT))
            output=stage/"ready"
            output.mkdir()
            node=os.environ.get("NODE_BINARY") or shutil.which("node")
            if not node and os.name=="nt":
                node=str(Path(os.environ["ProgramFiles"])/"nodejs/node.exe")
            prepared=subprocess.run([node,str(ROOT/"scripts/pack-model.mjs"),str(source),str(output/"asset.glb")],
                                    check=True,capture_output=True,text=True,encoding="utf-8")
            manifest={**model,"prepared":json.loads(prepared.stdout),"sha256":hashlib.sha256((output/"asset.glb").read_bytes()).hexdigest(),
                      "checkedAt":datetime.now(timezone.utc).isoformat(),"changes":"Repacked resources, normalized scene orientation, bounds and position for display."}
            (output/"provenance.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding="utf-8")
            output.rename(target)
        return {"cacheHit":False,"directory":str(target),"manifest":manifest}

if __name__=="__main__":
    command,value=sys.argv[1:3]
    commands={"search":search,"cache":cache_model,"verify":verify}
    if command not in commands:
        raise SystemExit("Choose search, verify or cache")
    print(json.dumps(commands[command](value),ensure_ascii=True,indent=2))
