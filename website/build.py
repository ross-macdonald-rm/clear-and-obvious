"""Makes the published website from the game's source.

Cloudflare Pages runs "python3 website/build.py" after every change to main and publishes the "site" folder.
By hand: python3 website/build.py [source folder] [output folder] [address]
"""

import hashlib
import os
import re
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

ASSETS = [
    "style.css",
    "people.json",
    "cloth.json",
    "grass.jpg",
    "crowd.webp",
    "home-tall.webp",
    "home-wide.webp",
    "crowd.mp3",
    "cheer.mp3",
    "groan.mp3",
]
WEBSITE_FILES = ["preview.jpg", "favicon.svg", "icon.png", "three.min.js"]

# the files asked for by the page, and the ones the game downloads itself
MARKED_IN_PAGE = [
    "people.json",
    "cloth.json",
    "home-tall.webp",
    "home-wide.webp",
    "style.css",
    "three.min.js",
]
MARKED_IN_GAME = ["people.json", "cloth.json", "grass.jpg", "crowd.webp"]

DESCRIPTION = (
    "You are the video referee. Judge 45 real calls from three camera angles, "
    "then find out what the officials did."
)

# the shared link is wherever the game is being played, so a new address needs no change here.
# A single upload's own address is swapped for the main one
SOURCE_LINK = "const GAME_LINK = 'https://claude.ai/artifact/9nc7b9jRagVXE1H1Q4QqML';"
SITE_LINK = (
    "const GAME_LINK =\n"
    "  'https://' + location.host.replace(/^[0-9a-f]{8}\\.(?=[^.]+\\.pages\\.dev$)/, '') + '/';"
)

NOT_FOUND_PAGE = (
    '<!DOCTYPE html><html lang="en"><meta charset="utf-8">'
    '<meta name="viewport" content="width=device-width"><title>Page not found</title>'
    '<body style="margin:0;display:grid;place-content:center;min-height:100vh;background:#050d28;'
    'color:#fff;font:18px/1.5 system-ui;text-align:center"><p>That page is offside.</p>'
    '<p><a style="color:#fff" href="/">Play Clear &amp; Obvious</a></p>'
)

# Browsers keep each file but ask whether it has changed, which takes one short round trip. Do not let them
# keep files for good without asking: for a few seconds after an update Cloudflare can send an old file at a
# new address, and a browser that kept it would be stuck with it
HEADERS = """/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
""" + "".join(
    f"/*.{kind}\n  Cache-Control: public, max-age=0, must-revalidate\n"
    for kind in ("js", "css", "json", "webp")
)


def read(path):
    with open(path, encoding="utf-8") as file:
        return file.read()


def write(path, text):
    with open(path, "w", encoding="utf-8") as file:
        file.write(text)


def fingerprint(path, length):
    with open(path, "rb") as file:
        return hashlib.sha256(file.read()).hexdigest()[:length]


def swap(text, old, new):
    """Replaces the one place where old appears, and stops the build if there is not exactly one."""
    assert text.count(old) == 1, (old, text.count(old))
    return text.replace(old, new)


def site_address():
    # Cloudflare gives each upload its own address, https://1a2b3c4d.name.pages.dev.
    # The main one is without the first part
    address = os.environ.get("CF_PAGES_URL") or "https://clearandobvious.pages.dev"
    return re.sub(r"//[0-9a-f]{8}\.(?=[^./]+\.pages\.dev)", "//", address)


def head_tags(address, picture):
    title = "<title>Clear &amp; Obvious</title>"
    return f"""{title}
    <meta name="description" content="{DESCRIPTION}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Clear &amp; Obvious">
    <meta property="og:title" content="Clear &amp; Obvious: can you beat the VAR?">
    <meta property="og:description" content="{DESCRIPTION}">
    <!-- THE ADDRESS: if the site is not at {address}, change it on these two lines -->
    <meta property="og:url" content="{address}/">
    <meta property="og:image" content="{address}/{picture}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="A striker in black and white stripes meets a slide tackle under the floodlights, beside the words Clear and Obvious">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="theme-color" content="#050d28">
    <link rel="icon" href="favicon.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="icon.png">"""


def build(source, out, address):
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(out)
    for name in ASSETS:
        shutil.copyfile(f"{source}/{name}", f"{out}/{name}")
    for name in WEBSITE_FILES:
        shutil.copyfile(f"{HERE}/{name}", f"{out}/{name}")
    shutil.copytree(f"{source}/js", f"{out}/js")

    # each file is asked for by a mark made from its contents, so a changed file is never confused with an old one
    def marked(name):
        return f"{name}?f={fingerprint(f'{out}/{name}', 10)}"

    write(f"{out}/js/sharing.js", swap(read(f"{out}/js/sharing.js"), SOURCE_LINK, SITE_LINK))
    start = read(f"{out}/js/start.js")
    for name in MARKED_IN_GAME:
        start = swap(start, f"download('{name}'", f"download('{marked(name)}'")
    write(f"{out}/js/start.js", start)

    # LinkedIn and others keep the first picture they see at an address, so a changed picture gets a new name.
    # preview.jpg stays for links already shared
    picture = f"preview-{fingerprint(f'{HERE}/preview.jpg', 8)}.jpg"
    shutil.copyfile(f"{HERE}/preview.jpg", f"{out}/{picture}")

    page = read(f"{source}/index.html")
    page = re.sub(r'\s*<meta\s+name="claude:search"[^>]*>', "", page)
    page = swap(page, "<title>Clear &amp; Obvious</title>", head_tags(address, picture))
    page = swap(page, "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js", "three.min.js")
    scripts = re.findall(r'<script src="(js/[^"]+)"', page)
    missing = {f"js/{name}" for name in os.listdir(f"{out}/js")} ^ set(scripts)
    assert not missing, f"in only one of index.html and the js folder: {missing}"
    for name in MARKED_IN_PAGE + scripts:
        page = swap(page, f'"{name}"', f'"{marked(name)}"')
    write(f"{out}/index.html", page)
    write(f"{out}/404.html", NOT_FOUND_PAGE)
    write(f"{out}/_headers", HEADERS)

    files = [os.path.join(folder, name) for folder, _, names in os.walk(out) for name in names]
    largest = max(os.path.getsize(file) for file in files)
    assert largest < 25 * 1024 * 1024, "Cloudflare Pages refuses files over 25 MB"
    print(f"{len(files)} files for {address}; largest {largest // 1024} KB")


if __name__ == "__main__":
    given = sys.argv[1:]
    build(
        given[0] if given else f"{ROOT}/game",
        given[1] if len(given) > 1 else f"{ROOT}/site",
        (given[2] if len(given) > 2 else site_address()).rstrip("/"),
    )
