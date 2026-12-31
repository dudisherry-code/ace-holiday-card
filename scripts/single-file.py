"""Builds one self-contained HTML file from dist/: code, styles, fonts and images inlined.
Usage: python3 -I scripts/single-file.py dist out.html"""
import base64, json, pathlib, re, sys

dist, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
MIME = {'.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.mp4': 'video/mp4', '.webm': 'video/webm'}
data = lambda p: f"data:{MIME[p.suffix]};base64,{base64.b64encode(p.read_bytes()).decode()}"

html = (dist / 'index.html').read_text()
js_path = dist / re.search(r'src="\./(assets/[^"]+\.js)"', html).group(1)
css_path = dist / re.search(r'href="\./(assets/[^"]+\.css)"', html).group(1)

css = css_path.read_text()
css = re.sub(r'url\(\.?/?(?:assets/)?([^)]+\.woff2)\)', lambda m: f'url({data(dist / "assets" / m.group(1))})', css)
css = re.sub(r'url\([^)]*\.woff\)\s*format\("woff"\),?', '', css)  # woff2 is enough

assets = {f"{d}/{p.name}": data(p) for d in ('photos', 'media') for p in sorted((dist / d).iterdir()) if p.suffix in MIME}
js = js_path.read_text().replace('</script', '<\\/script')
inlined = 0
# Images imported from code (effects, bonus) are referenced as new URL(`name`, import.meta.url): inline them.
for p in sorted((dist / 'assets').iterdir()):
    if p.suffix in ('.webp', '.png', '.jpg') and p.name in js:
        js = re.sub(r'new URL\(`' + re.escape(p.name) + r'`,\s*import\.meta\.url\)\.href', '`' + data(p) + '`', js)
        js = js.replace(f'"./{p.name}"', f'"{data(p)}"').replace(f'`{p.name}`', f'`{data(p)}`')
        inlined += 1


page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Ace</title>
<link rel="icon" type="image/svg+xml" href="{data(dist / 'favicon.svg')}" />
<style>{css}</style>
<script>window.__ASSETS = {json.dumps(assets)};</script>
</head>
<body>
<div id="root"></div>
<script type="module">{js}</script>
</body>
</html>
"""
out.write_text(page)
print(f"{out} {out.stat().st_size / 1e6:.1f} MB, {len(assets) + inlined} images embedded")
