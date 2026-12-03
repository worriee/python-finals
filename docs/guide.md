# MPB — Project Guide

**MPB (Mini Photobooth)** is a Flask web app for a Python finals project. It captures photos from a webcam, applies filters, composes them into a selected template, saves the result, and shares it through a QR code / short code.

Companion document: [Assets & Design System](./assets.md) · [Museum Taupe palette](./color-scheme.png)

---

## 1. Stack

| Layer | Technology |
|---|---|
| Runtime | Python 3, virtualenv |
| Web | Flask 3.1.3, Jinja2 templates |
| Database | SQLite (`instance/mpb.sqlite`) |
| Frontend | Vanilla JavaScript, HTML canvas, CSS |
| Camera | WebcamJS 1.0.26 (`static/js/webcam.min.js`) |
| QR | qrcodejs 1.0.0 (`static/js/qrcode.min.js`) |
| CSS base | W3.CSS vendor file + project `app.css` |
| Tests | Python stdlib `unittest` + Flask test client |

No other Python packages are used. API key/auth systems are intentionally absent.

---

## 2. Repository snapshot (`-context` / `-codebase`)

| Item | Value |
|---|---|
| Branch | `main` |
| HEAD | `17391f2 fix: minor ui fixes and session issues` |
| Recent commits | `3bb8925 feat: added entire set of features`, `68635d1 initial commit` |
| Upstream | none configured |
| Tracked files | 13 |
| Untracked | 3 (`docs/`, `static/assets/`, plus their contents) |
| Working tree | modified: `app.py`, `db.py`, `static/css/app.css`, `static/js/booth.js`, `templates/base.html`, `templates/booth.html` |

Gitignore currently excludes: `.commandcode`, `.opencode`, `AGENTS.md`, `opencode.json`, `.venv/`, `instance/`, `static/uploads/*`, `__pycache__/`, `*.pyc`, `schema.sql`, `requirements.txt`, `tests/`.

---

## 3. Getting started

```bash
cd /home/julry/repo/python-finals
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

Open `http://127.0.0.1:5000/`.

Tests:

```bash
.venv/bin/python -m unittest discover -s tests -v
```

Current suite: **9 tests**, all passing.

---

## 4. Project structure

```
python-finals/
├── app.py                  # Flask app, routes, TEMPLATES config, save logic
├── db.py                   # sqlite3 connection + session read/write
├── schema.sql              # sessions table
├── requirements.txt        # Flask==3.1.3
├── README.md
├── AGENTS.md
├── opencode.json
├── .gitignore
├── docs/
│   ├── assets.md           # design system/assets reference
│   ├── color-scheme.png    # Museum Taupe palette image
│   └── guide.md            # this document
├── instance/
│   └── mpb.sqlite          # runtime database (gitignored)
├── static/
│   ├── assets/
│   │   ├── close.png       # remove edited photo
│   │   └── fullscreen.png   # panel fullscreen
│   ├── css/
│   │   ├── app.css         # full design system
│   │   └── w3.css          # W3.CSS vendor
│   ├── js/
│   │   ├── booth.js        # all booth behavior/state
│   │   ├── qrcode.min.js
│   │   └── webcam.min.js
│   └── uploads/            # saved strip PNGs (runtime)
├── templates/
│   ├── base.html
│   ├── booth.html
│   ├── share.html
│   └── 404.html
└── tests/
    └── test_app.py
```

---

## 5. Routes and API

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/` | Booth page; injects `TEMPLATES` as `window.MPB_TEMPLATES` |
| `POST` | `/api/save` | Validate JSON, decode PNG data URL, write upload, insert DB row, return `{code, share_url}` |
| `GET` | `/s/<code>` | Share page for a saved strip |
| `GET` | `/download/<code>` | PNG attachment download (`Content-Disposition: attachment`) |
| `—` | 404 handler | Renders `404.html` |

### `/api/save` contract

Request fields:

| Field | Required | Notes |
|---|---|---|
| `template` | yes | Must exist in `TEMPLATES` |
| `orientation` | no | `portrait` / `landscape`; defaults to template value |
| `size` | no | Max 24 chars; persisted display size |
| `image` | yes | `data:image/png;base64,...` |

Validation:

- JSON body required.
- PNG base64 must decode (`validate=True`).
- Empty images rejected.
- Decoded bytes must be ≤ 12 MB.
- Total request capped at 16 MB (`MAX_CONTENT_LENGTH`).
- Code is 6 uppercase hex chars (`secrets.token_hex(3).upper()`), collision-checked.

Responses:

```json
{ "code": "A1B2C3", "share_url": "/s/A1B2C3" }
```

Errors return `{ "error": "..." }` with `400`/`500`.

---

## 6. Database

`schema.sql`:

```sql
CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    template TEXT NOT NULL,
    orientation TEXT NOT NULL,
    size TEXT NOT NULL,
    final_image TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

`db.py`:

- `connect()` sets `row_factory`, foreign keys, WAL mode.
- `init_db()` executes `schema.sql`.
- `create_session()` inserts a saved strip.
- `get_session()` looks up by code **case-insensitively** (`COLLATE NOCASE`).

The database is created on import at `instance/mpb.sqlite`.

---

## 7. Frontend behavior (`static/js/booth.js`)

### State

In-memory `state`:

| Field | Meaning |
|---|---|
| `photos` | captures: `{id, dataUrl, filter, trashed}` |
| `editedIds` | photo IDs saved into the composition |
| `selectedId` | photo currently being edited |
| `templateId` | selected template |
| `orientation` | `landscape` (default) or `portrait` |
| `sizeId` | selected size preset |
| `customWidth`, `customHeight` | custom size values |
| `filter` | live capture filter |
| `editFilter` | selected photo's filter while editing |
| `mirror` | mirrored camera/capture |
| `savedCode` | last generated code |
| `saving` | save-in-progress flag |

Persisted to `localStorage` under `mpb-state`; restored on load, including the QR for `savedCode`.

### Capture

- WebcamJS configured at 640×480 PNG.
- `MAX_PHOTOS = 4`.
- `Mirror` toggles `scaleX(-1)` on the preview and flips the stored capture via canvas.
- Filter chips apply realtime CSS filters to the camera and are stored per photo.

### Editing

- Click a photo card or `Edit` to load it into section 3.
- Per-photo filter chips update the edit preview.
- `Save` stores the filter on the photo and adds it to `editedIds`.
- Edited thumbnails have a remove (`close.png`) button that only removes from the composition.

### Templates and sizes

- Layouts: `strip`, `polaroid`, `grid`, `film`; drawn on canvas by `draw_layout()`.
- Slot count follows the number of edited photos (minimum one `PREVIEW` slot).
- `effective_template()` combines template + orientation + size preset + custom dimensions.
- `original` (640×480) is the default size.
- Collapsed section 3 shows common options; `.is-extra` options appear when maximized.
- Notice: "Open fullscreen for more templates, sizes, and filters."

### Composition and save

1. `compose_image()` loads edited photos and draws them into the effective template canvas.
2. `generate_qr()` posts the composite data URL to `/api/save`.
3. On success `show_qr()` renders a QR containing `MPB-<CODE>`.
4. `Download PNG` composes and downloads the current strip as `<code>.png`.
5. `Open` in section 4 validates a code via `HEAD /s/<CODE>` and only then reveals the share link.

### Panels

- Each panel has one top-right fullscreen icon (`fullscreen.png`).
- Clicking it maximizes the card over the whole 2×2 grid only (`is-maximized`); other panels stay in place but hidden.
- Clicking again restores the layout.

### Reset

`Reset MPB` clears local state and `localStorage`, resets photos, edits, template, orientation, size, filter, mirror, QR, and code input.

---

## 8. Templates

| ID | Label | Layout | Default orientation | Size |
|---|---|---|---|---|
| `classic-strip` | Classic Strip | strip | portrait | 2 x 6 in |
| `polaroid` | Polaroid | polaroid | portrait | 4 x 6 in |
| `grid-2x2` | Grid 2x2 | grid | portrait | 4 x 4 in |
| `film-roll` | Film Roll | film | landscape | 6 x 2 in |

Rendering:

- **Strip**: vertical slots, dynamic height.
- **Polaroid**: one large photo with a bottom band.
- **Grid**: 2 columns by default, dynamic rows.
- **Film**: horizontal slots, dynamic width.

---

## 9. Size presets

| ID | Label | Pixels | Default orientation |
|---|---|---|---|
| `original` | Original 640 x 480 | 640×480 | landscape |
| `square` | Square 1080 x 1080 | 1080×1080 | landscape |
| `portrait` | Portrait 1080 x 1350 | 1080×1350 | portrait |
| `landscape` | Landscape 1080 x 566 | 1080×566 | landscape |
| `story` | Story 1080 x 1920 | 1080×1920 | portrait |
| `fb-post` | FB Post 1200 x 630 | 1200×630 | landscape |
| `profile` | Profile 320 x 320 | 320×320 | landscape |
| `custom` | Custom... | 100–4000 px each | landscape |

Selecting a size also sets its default orientation; orientation chips can then swap the dimensions.

---

## 10. Filters

`none`, `grayscale`, `sepia`, `warm`, `cool`, `vivid` — CSS filter values defined in `CSS_FILTERS`. The first three editor filters are common; the rest appear when section 3 is maximized. Section 1 shows all six capture filters.

---

## 11. Design system

All colors, fonts, element rules, icons, and asset sizes are documented in [assets.md](./assets.md).

Quick palette:

| Token | Hex |
|---|---|
| Ink | `#2D2C2A` |
| Ink soft | `#474543` |
| Muted | `#746B63` |
| Line | `#B9AA96` |
| Paper | `#F2EDE6` |
| Background | `#B9AA96` |

Font stack: `"Segoe UI", system-ui, -apple-system, sans-serif`. No webfont dependency.

---

## 12. QR and sharing

- Saved strip gets a 6-character uppercase code and is stored at `static/uploads/<CODE>.png`.
- QR encodes text `MPB-<CODE>` — deliberately **not** a localhost URL, because another phone cannot reach `127.0.0.1`.
- A phone scan reveals the code; enter it in section 4 `Open` to load the share page on the reachable host.
- `/s/<CODE>` shows the strip and links to `/download/<CODE>` with attachment headers.
- Codes are case-insensitive on lookup.

If serving to phones is required, run Flask on a LAN-reachable host and use that host instead of localhost; this is outside the current app flow.

---

## 13. Tests

`tests/test_app.py` uses a temporary database and upload directory.

Covered:

- Booth page renders templates.
- Save writes image + DB row.
- Unknown template rejected.
- Missing/malformed/non-JSON payload rejected.
- Share page returns 200/404.
- Download route sends attachment bytes.
- Two saves get distinct codes.

Run:

```bash
.venv/bin/python -m unittest discover -s tests -v
```

---

## 14. Known limitations

- Maximum of 4 captures per session.
- No authentication; anyone with the app URL can use the booth.
- The booth is designed for a desktop webcam; phone camera is not the target.
- `localStorage` persistence may hit quota with very large images; failures are caught and only disable persistence.
- QR is a code handoff, not a network tunnel.
- Composition happens entirely in the browser; the server does not crop/compose images.
- W3.CSS is loaded but the UI is styled by `app.css`.

---

## 15. Troubleshooting

| Symptom | Check |
|---|---|
| Camera library missing | `static/js/webcam.min.js` loaded; page on `localhost`/HTTPS |
| Camera permission denied | Browser site permissions |
| QR scans but no download | Phone cannot reach localhost; use the code-entry flow or a reachable host |
| Code not found | Codes are 6 chars; lookup is case-insensitive |
| Older strip image missing | `static/uploads/<CODE>.png` must exist |
| Progress lost | Browser cleared `localStorage`; storage quota exceeded |
| Tests fail on DB | Tests use a temp DB; delete `__pycache__` if stale |

---

## 16. Design and change rules

- All colors come from CSS tokens in `:root`.
- Remove an element together with its CSS, JS refs, and asset references.
- Do not encode `localhost` into QR content.
- Download buttons must target the user's composed image.
- Keep the four-section grid layout and the top-right maximize behavior.
- Add tests for new server behavior; run the suite before committing.
