# Clear & Obvious

**You are the video referee. Wind the replay, switch cameras, make the call, then find out what the officials did.**

### [Play it: clearandobvious.pages.dev](https://clearandobvious.pages.dev)

It runs in the browser on a phone or a computer, with nothing to install. A game takes a few minutes.

| | | |
|---|---|---|
| ![The home screen: a slide tackle under floodlights, with buttons to play real calls or a made-up match](docs/home.jpg) | ![A goal-line replay: the ball beside the post, three camera angles, a jog wheel and the buttons Goal and No goal](docs/replay.jpg) | ![The results as the back page of an invented newspaper, the Daily Groan](docs/back-page.jpg) |

## The game

- **Play real calls:** five a game, from a pool of 45 that really happened, from the 2002 World Cup to this season. Each verdict says what the officials gave and links to a published report.
- **Play a made-up match:** two invented clubs and five calls, different every time.
- **Six kinds of decision:** goal line, offside, handball, tackles, whether a foul was in the box, and whether the ball went out. There is also one beach ball.
- **The result** is the back page of a tabloid, or a teletext page if you prefer.

The clubs, players and sponsors are fictional, and the real calls are restaged with them. Where no measurement was published, the positions and margins are estimates, and the game says so.

## How it was made

I made this with [Claude](https://claude.com/claude-code) over a few days in December 2026. I chose the idea, set the design direction, and played it and sent it back until it felt right. Claude wrote the code, drew the artwork in code and researched the calls.

## Built with

| Part | Built with |
|---|---|
| Design and direction | Me, by playing it and sending it back |
| Code, artwork and research | [Claude](https://claude.com/claude-code) |
| Game | Plain JavaScript, HTML and CSS, with no framework |
| 3D graphics | [three.js](https://threejs.org) r128 on WebGL, with custom shaders |
| Players | [MakeHuman](https://github.com/makehumancommunity/makehuman) bodies, moved by [Carnegie Mellon](https://mocap.cs.cmu.edu) motion capture |
| Moving shirts | Cloth simulated beforehand, played back by a small neural network |
| Kits, crests, newspaper and teletext | Drawn in code with Canvas and SVG |
| Sound | Real crowd recordings from [Freesound](https://freesound.org), and a whistle made with the Web Audio API |
| Lettering | [Google Fonts](https://fonts.google.com) and [Bedstead](https://bjh21.me.uk/bedstead/) |
| Data and build scripts | Python |
| Checks | [Playwright](https://playwright.dev), playing the game in a real browser |
| Hosting | [Cloudflare Pages](https://pages.cloudflare.com), republished from this repository on every change |

## How it works

It is plain HTML, CSS and JavaScript with [three.js](https://threejs.org). There is no framework and no server: the published site is a folder of files.

- **The answer is measured from the scene.** For a goal-line call, the game places the ball and the line in 3D and measures the gap, so the picture and the verdict always agree.
- **Every replay is repeatable.** Each scene is a function of time and a seed, so you can wind it back and forth a frame at a time and always see the same thing.
- **The shirts move like cloth.** Folds were simulated beforehand. A small neural network turns each player's pose into folds as you play, and the graphics chip blends them. It changes only the drawing, never the measurement.
- **The artwork is code.** Kits, crests, sponsors, boots, the newspaper and the teletext page are all drawn by the game.
- **It is built for phones.** Player data is packed small, and slower phones get a softer picture while things move and a sharp one when they stop.

The code is in [`game/js/`](game/js), one subject to a file. Good places to start:

| File | What it does |
|---|---|
| [`incidents.js`](game/js/incidents.js) | How each kind of call is staged |
| [`judging.js`](game/js/judging.js) | The judge: measures the scene and gives the answer |
| [`real-calls.js`](game/js/real-calls.js) | The 45 real calls, with what the officials gave and the source |
| [`play.js`](game/js/play.js), [`game.js`](game/js/game.js) | One call from start to finish, and which calls are dealt |
| [`player.js`](game/js/player.js), [`poses.js`](game/js/poses.js), [`moves.js`](game/js/moves.js) | The players' bodies and how they move |
| [`cloth.js`](game/js/cloth.js) | The moving shirts |
| [`stadium.js`](game/js/stadium.js), [`lighting.js`](game/js/lighting.js), [`drawing.js`](game/js/drawing.js) | The ground, the light, and drawing each frame |
| [`clubs.js`](game/js/clubs.js), [`crests.js`](game/js/crests.js), [`kits.js`](game/js/kits.js) | The invented clubs, sponsors, badges and shirts |
| [`newspaper.js`](game/js/newspaper.js), [`teletext.js`](game/js/teletext.js) | The two results pages |

[`website/build.py`](website/build.py) turns `game/` into the published site, and [`tools/`](tools) holds the scripts that prepared the packed data, the crowd sound and the loading pictures.

## Run it yourself

You need Python 3 and an internet connection for the fonts.

```
python3 website/build.py
python3 -m http.server -d site
```

Then open http://localhost:8000.

Cloudflare Pages runs the same build whenever `main` changes and publishes the `site` folder.

## Checks

The checks play the game in a real browser. With Node 18 or later:

```
cd tests
npm install
npx playwright install chromium
npm test
```

- **`answers.js`** stages all 45 real calls and 200 made-up ones, measures each, and compares every answer and margin with the saved ones.
- **`games.js`** plays a full game of each kind with real clicks and tries every control.
- **`layout.js`** shows every real call at seven screen sizes and looks for anything cut off.
- **`screens.js`** saves pictures of the main screens, to compare before and after a change.

## Credits and reuse

Crowd sound is by [Quistard](https://freesound.org/people/Quistard/) (CC BY 3.0, edited) and [Sandermotions](https://freesound.org/people/Sandermotions/) (CC0), on Freesound. The players are built from [MakeHuman](https://github.com/makehumancommunity/makehuman) (CC0) and move with motion capture from [Carnegie Mellon University](https://mocap.cs.cmu.edu). The full list, with licences, is in [`game/ASSETS.md`](game/ASSETS.md).

You are welcome to read the code and learn from it. It has no open licence, so please ask before reusing it. Third-party parts keep their own licences.

This is an unofficial fan project, not connected to any club, league, governing body or broadcaster.
