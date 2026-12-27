<div align="center">
  <img src="assets/brand/logo-primary.svg" alt="Jeeto Box! Logo" width="320" />
  <h1>Jeeto Box! — Har Box Mein Ek Naya Surprise!</h1>
  <p>
    A lively Pakistani comic-book multiplayer mystery-box party game where your laptop or TV is the main stage and every player joins from their smartphone by scanning a QR code.
  </p>
  <p>
    <a href="https://jeeto-box.netlify.app/"><strong>Play Live on Netlify</strong></a> •
    <a href="#how-to-play">How to Play</a> •
    <a href="#local-wi-fi-setup">Local Setup</a> •
    <a href="#deployment">Deployment</a>
  </p>
</div>

---

## What Is Jeeto Box?

Inspired by classic Pakistani TV game shows, **Jeeto Box!** turns any living room into a comic-book game stage:

- **TV / Laptop Stage (`index.html`)** — Displays the 30 textured mystery boxes, live top-right leaderboard, active-turn banner, animated hosts (**Donkey** & **Sheru Bhai**) with live Roman Urdu speech bubbles, and the 5-mascot finale.
- **Smartphone Remote Controller (`controller.html`)** — Players scan the QR code on the TV to join, receive a randomly assigned animal mascot (**Panda**, **Fox**, **Monkey**, **Rabbit**, or **Bear**), and pick boxes directly from their phone with automatic server-enforced turn locking.

---

## Key Features

- **QR-Code Room Joining:** Scan the QR code on the start screen to open the mobile controller — no app install required. Supports 2–5 players (remote phones, local couch players, or a mix of both).
- **Authoritative Real-Time Multiplayer:** Built on **Express + Socket.IO** (`server/game-server.js`). Turn permissions, box availability, scoring, and session reconnection tokens are validated on the server.
- **30 Tactile Mystery Boxes & Cinematic Reveals:** Five comic-book textures (`wood`, `card`, `stripe`, `fabric`, `crate`), 3-stage selection/opening/object-zoom reveal, and **Pixelfx** pre-rendered sprite-sheet VFX (`assets/vfx/`).
- **Pakistani Hosts & Value-Based Reactions:** **Donkey** and **Sheru Bhai** react dynamically in Roman Urdu to jackpots, small wins, empty boxes, penalties (*Purana Joota!*, *Gadha Mubarak!*, *Ek Murghi!*), and leaderboard overtakes (*"BAAZI PALAT GAYI!"*).
- **Sheru Bhai's "SOCH LO" Interruption:** ~25% chance on box selection for Sheru Bhai to interrupt with *"OYE! SOCH LO... ANDAR KUCH BHI HO SAKTA HAI!"*, requiring confirmation on the active player's phone before revealing.
- **Dedicated Winner Celebration:** Remaining unopened boxes are revealed one by one (*"YEH THAY WOH BOXES JO AAP MISS KAR GAYE!"*), followed by a spotlighted mascot lineup with randomized victory emotes and confetti.
- **Zero Heavy Frontend Frameworks:** Pure **HTML5, CSS3, and Vanilla JavaScript** with shared design tokens (`css/tokens.css`), Web Audio synth fallbacks (`js/audio.js`), PWA manifest (`manifest.webmanifest`), and `prefers-reduced-motion` support.

---

## How to Play

Every game has **30 mystery boxes** and dynamically balances picks so every player gets the exact same number of turns and no more than 8 boxes remain unopened:

| Players | Picks per Player | Total Boxes Opened | Remaining Reveal |
| :---: | :---: | :---: | :---: |
| **2** | 11 | 22 | 8 |
| **3** | 8 | 24 | 6 |
| **4** | 6 | 24 | 6 |
| **5** | 5 | 25 | 5 |

1. Open the main screen on a laptop/TV and have 2–5 players scan the QR code (or add local players with `+`).
2. Click **Chalo Shuru Karein!** to assign unique mascots and start the round-robin turns.
3. On your turn, tap an unopened box on your phone and confirm — watch the reveal on the TV!
4. After all picks are used, missed boxes are revealed and the highest-scoring champion takes center stage.

---

## Local Wi-Fi Setup

Run the authoritative Node.js + Socket.IO server locally so phones on the same Wi-Fi network can scan and play:

```bash
git clone https://github.com/AnasAbbasii/jeeto-box.git
cd jeeto-box
npm install
npm start
```

- **TV / Host Display:** `http://localhost:8000`
- **Mobile Controller:** Scan the QR code shown on the TV screen from any phone on the same Wi-Fi network.
- **Optional IP Override:** Set `HOST_IP=192.168.x.x` in your environment if your machine has multiple network adapters (e.g. VPN/WSL/VMware).

---

## Deployment

### Netlify (Frontend + Netlify Server)

The project is configured in `netlify.toml` and `netlify/server/index.mjs` to deploy both the static frontend and Socket.IO backend in one Netlify site:

- **Build command:** `npm run build` (runs `scripts/build.mjs` -> `dist/`)
- **Publish directory:** `dist`
- **Node version:** `24` (set in `netlify.toml`)
- **Live URL:** [https://jeeto-box.netlify.app/](https://jeeto-box.netlify.app/)

> **Note:** Active rooms are stored in memory. If the server restarts or a new deploy rolls out, any in-progress room resets and the TV generates a fresh QR code.

### Separate Persistent Node Host (Optional)

You can also host `node server.js` on a persistent Node.js provider (a `render.yaml` Blueprint is included) and point the Netlify build to it via `.env.example` variables:

| Variable | Where | Purpose |
| :--- | :--- | :--- |
| `BACKEND_URL` | Netlify build env | Public HTTPS URL of your external Socket.IO server (defaults to same origin if unset) |
| `PUBLIC_APP_URL` | Netlify / Backend env | Public frontend URL embedded in QR codes |
| `ALLOWED_ORIGIN` | Backend env | Allowed CORS origin(s) for Socket.IO |
| `PORT` | Backend env | Server port (default `8000`) |

---

## Project Structure

```text
jeeto-box/
├── index.html               # TV / Host display (Start, Gameplay, Celebration)
├── controller.html          # Mobile remote controller UI
├── 404.html                 # Custom comic-book 404 page
├── server.js                # Local & standalone Express + Socket.IO entry
├── server/
│   └── game-server.js       # Shared room, QR, turn & Socket.IO authority
├── netlify/
│   └── server/index.mjs     # Netlify Server adapter
├── scripts/
│   └── build.mjs            # Static dist/ builder & runtime config generator
├── css/
│   ├── tokens.css           # Design tokens, focus rings & reduced-motion rules
│   ├── style.css            # TV display & celebration styles
│   └── controller.css       # Mobile-first controller styles
├── js/
│   ├── config.js            # Runtime backend/public URL config
│   ├── game.js              # Pure 30-box rules, setup & ranking engine
│   ├── mascots.js           # 5 illustrated SVG player mascots
│   ├── reactions.js         # Value-based Pakistani host commentary engine
│   ├── vfx.js               # Event-driven Pixelfx sprite-sheet player
│   ├── audio.js             # Web Audio API synth & audio clip manager
│   ├── main.js              # TV client & Socket.IO state sync
│   └── controller.js        # Mobile controller client & session recovery
├── assets/
│   ├── brand/               # Primary/secondary/mono logos, icons & OG banner
│   └── vfx/                 # Pre-rendered Pixelfx sprite sheets & atlases
├── netlify.toml             # Netlify build, redirects & cache headers
├── render.yaml              # Optional Render backend Blueprint
└── manifest.webmanifest     # PWA installability manifest
```

---

## License

Licensed under the [MIT License](LICENSE).
