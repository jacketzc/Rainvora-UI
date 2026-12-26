"""Build the offline review copy. Python standard library only."""
from pathlib import Path
from base64 import b64encode
import json
import re
R = Path(__file__).resolve().parent
def read(path):
    return (R / path).read_text(encoding="utf-8")
bundle = R / "assets/Rainvora-Icons"
def svg_uri(path):
    return "data:image/svg+xml;base64," + b64encode((bundle / path).read_bytes()).decode("ascii")

manifest = json.loads((bundle / "tools/manifest.json").read_text(encoding="utf-8"))
app = svg_uri("brand/svg/rainvora-app.svg")
images = {"home": app}
for key in ("ssh", "web", "edit", "db"):
    images[key] = svg_uri("tools/" + manifest["tools"][key]["svg"])
brand_css = [
    f'.rv-icon[data-app="{key}"]{{background-image:url("{uri}")}}'
    for key, uri in images.items()
]
for theme in ("bright", "light", "dark", "darker"):
    for variant in ("logo", "wordmark"):
        asset_theme = "light" if theme in ("bright", "light") else "dark"
        uri = svg_uri(f"brand/svg/rainvora-{variant}-on-{asset_theme}.svg")
        brand_css.append(f':root[data-theme="{theme}"] .rv-{variant}{{background-image:url("{uri}")}}')

icons = json.loads(read("assets/icons.json"))
code = "\n".join(read("src/"+n+".js") for n in ["marks","model","locale","splits","shell","covers","workspace","terminal","browser","editor","database","settings","agent","guide","files","ssh","transfer","profile-archive","terminal-input","sql","sql-hints","sql-popup","backup","update","tray","review","events"])
translations = {}
for group in ("shell", "tools", "general"):
    for key, value in json.loads(read("src/en-"+group+".json")).items():
        if key in translations or not value or sorted(re.findall(r"\{\d+\}", key)) != sorted(re.findall(r"\{\d+\}", value)):
            raise ValueError(f"Invalid or duplicate translation in {group}: {key}")
        translations[key] = value
code = code.replace("/*ENGLISH*/{}", json.dumps(translations, ensure_ascii=False, separators=(",", ":")))
styles = "\n".join(read("src/"+n+".css") for n in ["base","shell","gallery","tools","components","mcp","guide","responsive","files","ssh","transfer","database","sql","sql-popup","backup","update","tray"])
styles += "\n" + "\n".join(brand_css)
font = b64encode((R/"assets/inter-ui.woff2").read_bytes()).decode("ascii")
styles += '\n@font-face{font-family:"RV Inter";font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,'+font+') format("woff2")}'
licenses = read("assets/LICENSE-lucide.txt")+"\n\nInter Variable (Latin subset)\n"+read("assets/LICENSE-Inter.txt")
html = read("src/shell.html").replace("/*FAVICON*/",app).replace("/*STYLES*/",styles).replace("/*JS*/",code).replace("/*ICONS*/",json.dumps(icons,ensure_ascii=False)).replace("<!--LIC-->", "<!--\n"+licenses.replace("--","—")+"\n-->")
(R/"index.html").write_bytes(html.encode("utf-8"))
print("index.html",len(html.encode()),"bytes")
