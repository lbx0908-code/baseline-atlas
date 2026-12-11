from pathlib import Path
import hashlib
import base64
import json
import os
import re
import sys
import tomllib
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DEPS = Path(os.environ.get("ATLAS_DEPS", ROOT.parent))
DIST = ROOT / "dist"
SOURCE = ROOT / "src"
SDK = DEPS / "device-input/web/src"
TARGETS = {"mac-arm":"aarch64-apple-darwin","mac-intel":"x86_64-apple-darwin","windows":"x86_64-pc-windows-msvc","handheld":"aarch64-unknown-linux-gnu","web":"wasm32-unknown-emscripten"}

def load_source():
    return "\n".join((SOURCE / name).read_text() for name in ["data.js","game.js","view.js"])

def sdk_bundle(full):
    modules = ["spec", "rules"] + (["host", "guest"] if full else [])
    parts = []
    for name in modules:
        text = (SDK / (name + ".js")).read_text()
        text = re.sub(r"^import\s*\{[^}]+\}\s*from.*?;\n", "", text, flags=re.M)
        text = re.sub(r"^export\s*\{[^}]+\};\n", "", text, flags=re.M)
        parts.append(re.sub(r"^export ", "", text, flags=re.M))
    return "\n".join(parts)

def web():
    directory = DIST / "web"
    directory.mkdir(parents=True, exist_ok=True)
    media={}
    for name in ("players.jpg","opening.jpg","stadium.jpg","signatures.png","signatures-back.png","impact.wav","bounce.wav","entrance.wav","applause.wav","game.wav","match.wav"):
        mime={".jpg":"image/jpeg",".png":"image/png",".wav":"audio/wav"}[Path(name).suffix]
        media[name]=f"data:{mime};base64,"+base64.b64encode((ROOT/"assets"/name).read_bytes()).decode()
    page = (SOURCE / "page.html").read_text().replace("__GAME__",load_source()).replace("__WEB__",(SOURCE/"browser.js").read_text()).replace("__MEDIA__",json.dumps(media))
    (directory / "index.html").write_text(page.replace("__INPUT__", 'import {guest} from "/sdk/input/1.js";'))
    license_text=(ROOT/"licenses/device-input.txt").read_text()
    (DIST/"Baseline-Atlas.html").write_text(page.replace("__INPUT__","/*\n"+license_text+"\n*/\n"+sdk_bundle(True)))

def assets():
    (ROOT/"assets/native.js").write_text(sdk_bundle(False)+"\n"+load_source()+"\n"+(SOURCE/"native.js").read_text())
    chars = sorted(set(load_source()) | {chr(value) for value in range(32,127)})
    (ROOT/"assets/glyphs.txt").write_text("".join(char for char in chars if ord(char)>=32))

def package(key):
    DIST.mkdir(parents=True, exist_ok=True)
    config=tomllib.loads((ROOT/"gizlet.toml").read_text())
    target=TARGETS[key]
    descriptor=next(item for item in config["packages"] if item["target"]==target)
    metadata={k:config[k] for k in ["id","name","names","description","descriptions","category","color","runtime","version","icon","kind"]}
    metadata.update(schema=1,**descriptor)
    entries={"manifest.json":json.dumps(metadata,ensure_ascii=False,indent=2).encode(),"store/icon.png":(ROOT/"store/icon.png").read_bytes()}
    for path in (ROOT/"licenses").iterdir(): entries["licenses/"+path.name]=path.read_bytes()
    entries["LICENSE"]=(ROOT/"LICENSE").read_bytes()
    if key=="web":
        web()
        entries["index.html"]=(DIST/"web/index.html").read_bytes()
    else:
        assets()
        for path in (ROOT/"assets").iterdir():
            if path.suffix != ".jpg" and path.name not in ("court.png","looks.png","runway.png"):entries["assets/"+path.name]=path.read_bytes()
        entries[descriptor["entry"]]=(DEPS/"atlas-build"/key/Path(descriptor["entry"]).name).read_bytes()
        if key=="windows": entries["bin/raylib.dll"]=(DEPS/"raylib-6.0_win64_mingw-w64/lib/raylib.dll").read_bytes()
    entries["CHECKSUMS"]="".join(f"{hashlib.sha256(data).hexdigest()}  {name}\n" for name,data in sorted(entries.items())).encode()
    out=DIST/f'{config["id"]}-{config["version"]}-{target}-{descriptor["tier"]}.gzl'
    with zipfile.ZipFile(out,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=8) as archive:
        for name,data in entries.items():
            item=zipfile.ZipInfo(name)
            item.create_system=3
            item.external_attr=(0o100755 if name==descriptor["entry"] else 0o100644)<<16
            item.compress_type=zipfile.ZIP_DEFLATED
            archive.writestr(item,data)
    print(out.name)

if __name__=="__main__":
    if sys.argv[1]=="web":web()
    elif sys.argv[1]=="assets":assets()
    elif sys.argv[1]=="package":
        for key in sys.argv[2:]:package(key)
