#!/usr/bin/env python3
"""Embed a font inside an SVG so its <text> (CodeLanguage) renders the same everywhere, Bangla included.

The font goes into <style id="embedded-fonts"> as @font-face rules with data: URLs, so the SVG stays one
self-contained file. Running it again for the same family replaces that family's rules.

    python3 embed_font.py scene.svg --google "Hind Siliguri:600"          # every subset Google serves (Bengali, Latin...)
    python3 embed_font.py scene.svg --google "Noto Sans Bengali:400,700"
    python3 embed_font.py scene.svg --file MyFont.woff2 --family "My Font" [--weight 700]

Then use it: <text font-family="'Hind Siliguri', sans-serif" font-weight="600">...</text>
"""
import argparse, base64, re, sys, urllib.parse, urllib.request
from pathlib import Path

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"
MIME = {".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".otf": "font/otf"}


def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60) as r:
        return r.read()


def google_rules(spec):
    family, _, weights = spec.partition(":")
    q = family.strip().replace(" ", "+") + (":wght@" + ";".join(w.strip() for w in weights.split(",")) if weights else "")
    css = fetch("https://fonts.googleapis.com/css2?family=" + q + "&display=swap").decode()
    rules = []
    for block in re.findall(r"@font-face\s*{[^}]*}", css):
        url = re.search(r"url\((https://[^)]+)\)", block).group(1)
        data = base64.b64encode(fetch(url)).decode()
        block = block.replace(url, "data:font/woff2;base64," + data)
        rules.append(re.sub(r"\s+", " ", block))
    if not rules:
        sys.exit(f"Google Fonts returned no @font-face rules for {spec!r}")
    return family.strip(), rules


def file_rules(path, family, weight, style):
    p = Path(path)
    mime = MIME.get(p.suffix.lower())
    if not mime:
        sys.exit(f"unsupported font type {p.suffix}; use .woff2, .woff, .ttf or .otf")
    data = base64.b64encode(p.read_bytes()).decode()
    return family, [f"@font-face {{ font-family: '{family}'; font-style: {style}; font-weight: {weight}; "
                    f"font-display: block; src: url(data:{mime};base64,{data}); }}"]


def embed(svg_path, family, rules):
    text = Path(svg_path).read_text(encoding="utf-8")
    m = re.search(r'<style id="embedded-fonts"><!\[CDATA\[(.*?)\]\]></style>', text, re.S)
    keep = []
    if m:  # keep other families' rules, drop this family's old ones
        keep = [r for r in re.findall(r"@font-face\s*{[^}]*}", m.group(1))
                if not re.search(r"font-family:\s*['\"]?" + re.escape(family) + r"['\"]?\s*;", r)]
    body = "\n".join(keep + rules)
    block = f'<style id="embedded-fonts"><![CDATA[\n{body}\n]]></style>'
    if m:
        text = text[:m.start()] + block + text[m.end():]
    else:  # right after the opening <svg ...> tag
        open_tag = re.search(r"<svg\b[^>]*>", text)
        if not open_tag:
            sys.exit(f"{svg_path}: no <svg> root found")
        text = text[:open_tag.end()] + "\n  " + block + text[open_tag.end():]
    Path(svg_path).write_text(text, encoding="utf-8")
    size = sum(len(r) for r in rules)
    print(f"{svg_path}: embedded {family!r}, {len(rules)} @font-face rule(s), {size / 1024:.0f} KB")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("svg")
    src = ap.add_mutually_exclusive_group(required=True)
    src.add_argument("--google", metavar="'Family:wght,wght'")
    src.add_argument("--file")
    ap.add_argument("--family", help="with --file: the font-family name to use in the SVG")
    ap.add_argument("--weight", default="400")
    ap.add_argument("--style", default="normal")
    a = ap.parse_args()
    if a.google:
        family, rules = google_rules(a.google)
    else:
        if not a.family:
            ap.error("--file needs --family")
        family, rules = file_rules(a.file, a.family, a.weight, a.style)
    embed(a.svg, family, rules)


if __name__ == "__main__":
    main()
