# Clear & Obvious

You are the video referee. Judge real VAR calls from three camera angles, then find out what the officials did.

- `game/` is the game: plain HTML, CSS and JavaScript with three.js. Sources and licences are in `game/ASSETS.md`.
- `website/` holds the build script, icons, link preview picture and three.js.
- `site/` is what gets published. The build makes it, so it isn't stored here.

## Going live

Cloudflare Pages watches this repository and republishes the site whenever `main` changes. Other branches get their own preview address.

| Cloudflare setting | Value |
|---|---|
| Production branch | `main` |
| Framework preset | None |
| Build command | `python3 website/build.py` |
| Build output directory | `site` |

## Try it on a computer

```
python3 website/build.py
python3 -m http.server -d site
```
