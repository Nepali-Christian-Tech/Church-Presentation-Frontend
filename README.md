# Church Presentation

Shows Nepali hymns (bhajan) and Bible passages on a projector during a church
service. An operator builds the **service order** on a laptop or tablet and moves
through the slides. Every connected **projector** screen follows along live.

## Screenshots

**Control screen** (`/control`): the service order on the left, the slide on
screen now in the middle, and the song and Bible library on the right.

![Control screen with a three-item service order, a hymn slide live, and the Bible picker open at John 3](docs/screenshots/control.png)

**Projector** (`/projector`): a hymn slide with romanized lines, and a Bible
verse with its reference in Nepali and English.

| Hymn | Bible verse |
|---|---|
| ![Projector showing a hymn stanza in Nepali with romanized lines below](docs/screenshots/projector-song.png) | ![Projector showing John 3:16 in Nepali with its reference](docs/screenshots/projector-verse.png) |

## Architecture

```
 ┌──────────────────────┐        GET /songs, /bible/...        ┌─────────────────────────────┐
 │ Control  /control    │ ───────────────────────────────────▶ │ API (Spring Boot)           │
 │ (operator, Angular)  │                                      │ api.nepalichristian.net/api │
 └─────────┬────────────┘                                      └─────────────────────────────┘
           │ socket.io  slideChange (SlidePayload)
           ▼
 ┌──────────────────────┐   updateSlide (SlidePayload)   ┌──────────────────────┐
 │ Socket server        │ ─────────────────────────────▶ │ Projector /projector │
 │ websocket/ (Express) │   projectorCount { count }     │ (Angular, fullscreen)│
 └──────────────────────┘                                └──────────────────────┘
```

- **App** (`projects/slideshow`): Angular 22, Material, Tailwind 4. Two screens:
  - `/control`: the operator screen with service order, live preview and controls, and the
    song/Bible library. `/` and the old `/bible-bhajan/*` routes redirect here.
  - `/projector`: a black full-screen stage that shows the live slide. The old
    `/bhajan-slide-show` route redirects here.
- **Shared library** (`projects/slideshow-lib`, imported as `@slideshow/lib`): Material
  module, spinner and the socket protocol (`SlidePayload`, `SocketEvents`).
- **Socket server** (`websocket/`): Express and Socket.IO. It relays slides from control
  clients to every other client. It remembers the last slide, so a projector that connects
  late or reloads shows the current slide straight away. It also validates payloads and
  limits access to the local network.
- **API**: the app reads `GET /songs`, `GET /bible/book-info` and
  `GET /bible/{book}/{chapter}` (chapter `0` is the book introduction).

### Slides

- Lyrics are split into stanzas on 3+ newlines. In each stanza, lines with Devanagari
  characters are the main lines. Latin lines are the romanized version, and the operator
  can show or hide them. Header lines such as `Verse 1:` or `Chorus:` are not shown. They
  become the slide label instead. A stanza without a header is labelled
  `<previous label> cont.`
- Bible passages have one verse per slide, labelled like `यूहन्ना ३:१६` with the English
  reference. Scripture HTML is turned into plain text, and heading rows (`isTitle`) are
  shown in the verse picker but not on the slides.
- The service order is saved in `localStorage`, so it survives a reload.

## Run locally

Requirements: Node 22.22.3+, 24.15+ or 26+ (Angular 22 minimum; 26 LTS recommended). The socket server alone still runs on Node 20+.

```bash
# 1. App (http://localhost:4200)
npm ci
npm start

# 2. Socket server (port 3000)
cd websocket
cp .env.example .env   # optional, then edit
npm ci
npm start
```

Open `http://<laptop-ip>:4200/control` on the operator device. Open
`http://<laptop-ip>:4200/projector` on the projector computer and press the full-screen
button. The app connects to the socket server at the **same host on port 3000**. To use
another server, set `websocketUrl` in `projects/slideshow/src/environments/environment*.ts`.

### One process on the church laptop

Build the app once. The socket server can then serve it, so only one process runs:

```bash
npx ng build slideshow
cd websocket && STATIC_DIR=../dist/slideshow/browser PORT=3000 npm start
# then open http://<laptop-ip>:3000/control and http://<laptop-ip>:3000/projector
```

## Socket server environment variables

| Variable         | Default                                   | Meaning |
|------------------|-------------------------------------------|---------|
| `SERVER_HOST`    | `0.0.0.0`                                 | Interface to listen on. |
| `PORT`           | `3000`                                    | Port to listen on. |
| `CLIENT_ORIGINS` | (any origin)                              | Comma-separated CORS origins, e.g. `http://192.168.1.10:4200`. |
| `ALLOWED_CIDRS`  | this machine's private subnets + loopback | Comma-separated CIDRs allowed to connect, e.g. `192.168.1.0/24,127.0.0.0/8,::1/128`. IPv4-mapped IPv6 addresses are handled. |
| `ROOM_PIN`       | (none)                                    | If set, control screens must enter this PIN. Projectors don't need it. |
| `STATIC_DIR`     | (none)                                    | Serve the built app from this folder, with SPA fallback. |

The server also has `GET /health`, which returns `{ status, projectors, hasSlide }`.

Socket protocol (names are the same in `websocket/utils/constant.js` and
`projects/slideshow-lib/src/lib/slides/slide-protocol.ts`):

- Clients send `{ role: 'control' | 'projector', pin? }` in the handshake `auth`.
- control → server: `slideChange` with a `SlidePayload`. Only control clients may send it.
  Invalid payloads (wrong shape, too long, over 20 KB) are dropped.
- server → clients: `updateSlide` with the `SlidePayload`, and `projectorCount` with `{ count }`.

## Keyboard shortcuts (control screen)

| Key            | Action |
|----------------|--------|
| `→`            | Next slide. On an item's last slide, the next item starts. |
| `←`            | Previous slide |
| `B`            | Blank the screen, or show it again |
| `1` – `9`      | Jump to that slide of the live item |
| `PageDown`     | Next item in the service order |

Shortcuts are ignored while you type in a text field. Any navigation also clears a blank
screen.

## Docker

```bash
# App only (nginx serving the production build on port 80)
docker build -t church-presentation .
docker run -p 8080:80 church-presentation

# App + socket server
docker compose up --build
# app:    http://<host-ip>:8080/control  and  /projector
# socket: port 3000
```

Docker NAT makes clients appear to come from the bridge gateway. Set `ALLOWED_CIDRS` to
match your network, and consider setting `ROOM_PIN`.

## Tests

```bash
npm run test:ci                # Angular unit tests in headless Chrome (set CHROME_BIN if needed)
cd websocket && npm test       # node --test: payload validation, subnet checks, socket relay
```

CI (`.github/workflows/ci.yml`) builds the app and runs both test suites on every pull
request.
