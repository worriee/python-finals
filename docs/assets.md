# MPB — Assets & Design System

Reference for every visual asset, color, font, and UI element in the project.

**Color scheme reference:** ![Museum Taupe palette](./color-scheme.png)

---

## 1. Color palette — Museum Taupe

Defined as CSS custom properties in `static/css/app.css` under `:root`.

| Token | Hex | Role |
|---|---|---|
| `--ink` | `#2D2C2A` | Primary text, active chips, camera/photo/editor backgrounds |
| `--ink-soft` | `#474543` | Photo action bars, secondary dark surfaces |
| `--muted` | `#746B63` | Secondary text, panel headings, notices, scrollbar hover |
| `--line` | `#B9AA96` | Borders, dividers, dashed QR frame |
| `--paper` | `#F2EDE6` | Cards, buttons, chips, inputs, QR/preview surfaces, light text on dark |
| `--bg` | `#B9AA96` | Page background |
| `--accent` | `#474543` | Primary buttons, SNAP button |
| `--accent-dark` | `#2D2C2A` | Primary button hover |

### Derived colors (not tokens)

| Value | Usage |
|---|---|
| `rgba(45, 44, 42, 0.85)` | Trashed badge, remove (`×`) button background |
| `rgba(45, 44, 42, 0.14)` | Section divider lines |
| `rgba(242, 237, 230, 0.94)` | Photo-card mini-button background |
| `rgba(0, 0, 0, 0.12)` | Maximized panel shadow |
| `rgba(0, 0, 0, 0.08)` | Preview canvas shadow |
| `#B9AA96` / `#F2EDE6` | Browser `theme-color` (`templates/base.html`) |

### Scrollbar

| Part | Value |
|---|---|
| Width / height | `12px` |
| Track / corner | `#F2EDE6` |
| Thumb | `#B9AA96`, `3px` cream inset border, radius `999px` |
| Thumb hover | `#746B63` |
| Firefox | `scrollbar-width: thin`; `scrollbar-color: #B9AA96 #F2EDE6` |

---

## 2. Typography

No webfont is loaded. The app uses the operating-system UI stack.

| Context | Font | Size | Weight / spacing |
|---|---|---|---|
| Body | `"Segoe UI", system-ui, -apple-system, sans-serif` | browser default (16px) | normal |
| Header `h1` (MPB) | same stack | `26px` | `letter-spacing: 0.18em` |
| Header subtitle | same stack | `12px` | uppercase, `0.14em` |
| Panel heading `h2` | same stack | `12px` | uppercase, `0.14em`, centered |
| Buttons | inherited | `13px` | normal; primary/SNAP `600` |
| Chips | inherited | `12px` | normal |
| Inputs / selects | inherited (`font: inherit`) | `12px` | normal |
| Muted / meta / link | inherited | `12px` | normal |
| Notice | inherited | `11px` | normal |
| Photo mini-buttons | inherited | `11px` | normal |
| Badge | inherited | `10px` | uppercase, `0.08em` |
| Canvas labels (`PREVIEW`) | `sans-serif` | `slot width / 10` px | `600` |
| Small `×` glyph | inherited | `15px` | line-height `1` |

`static/css/w3.css` is loaded in `base.html` for the requested W3.CSS stack, but all project styling lives in `app.css`.

---

## 3. Layout system

| Element | Rule |
|---|---|
| `.mpb-shell` | `max-width: 1440px`, centered, padding `18px 22px 24px` |
| `.mpb-header` | flex, centered, gap `12px`, bottom margin `14px` |
| `.mpb-grid` | 2×2 CSS grid, gap `16px`, height `calc(100vh - 104px)`, min-height `660px`, `position: relative` |
| `.mpb-panel` | flex column, gap `10px`, padding `14px 16px`, cream background, `1px` border, radius `10px`, overflow hidden |
| Panel heading | `12px`, centered, horizontal padding `26px` |
| Breakpoint | `max-width: 980px` → single-column grid, auto height, panels `min-height: 420px` |

### Layer / overlay behavior

| Class | Effect |
|---|---|
| `.mpb-panel.is-maximized` | `position: absolute; inset: 0`, `z-index: 10`, covers the full 2×2 grid only (not browser fullscreen) |
| `.mpb-panel.is-hidden` | `visibility: hidden`; keeps the panel's grid slot so nothing reflows |
| `.mpb-panel-editor.is-maximized` | reveals `.is-extra` chips and hides `.mpb-notice` |

Z-index: panel buttons `3`; remove buttons `2`; maximized panel `10`.

---

## 4. UI elements

### Header

| Selector | Description |
|---|---|
| `.mpb-header` | Title row: brand left, Reset right |
| `.mpb-brand` | `MPB` + `Mini Photobooth` baseline-aligned |
| `.mpb-reset` | `margin-left: auto`; Reset MPB button |
| `.mpb-header h1` | `MPB`, 26px, tracked |
| `.mpb-header span` | Uppercase subtitle |

### Panels

| Selector | Description |
|---|---|
| `.mpb-panel` | Section card |
| `.mpb-panel h2` | Numbered section heading (`1 · Camera`, `3 · Template & Size`, `2 · Captured Photos`, `4 · Download`) |
| `.mpb-panel-btn` | 24×24 icon button, absolute top |
| `.mpb-panel-btn-right` | Fullscreen icon, `right: 8px` |
| `.mpb-panel-btn img` | Icon image 16×16, `object-fit: contain` |
| `.mpb-panel-editor` | Scrollable section 3 panel (`overflow-y: auto`) |

### Camera

| Selector | Description |
|---|---|
| `.mpb-camera` | Dark preview frame, flex-fill, radius `8px` |
| `#camera`, `#camera video` | `100%` fill, `object-fit: cover` |
| `#camera-wrap.is-mirrored video` | `scaleX(-1)` mirror mode |

### Chips (filters, templates, orientation, sizes)

| Selector | Rule |
|---|---|
| `.mpb-chips` | flex wrap, gap `6px` |
| `.mpb-chip` | cream pill, `5px 11px`, 12px, border, radius `999px` |
| `.mpb-chip.is-active` | cream text, dark `--ink` fill |
| `.mpb-panel-editor .is-extra` | hidden by default |
| `.mpb-panel-editor.is-maximized .is-extra` | shown when section 3 is maximized |

### Buttons

| Selector | Rule |
|---|---|
| `.mpb-btn` | cream, `8px 16px`, 13px, radius `6px`, border |
| `.mpb-btn:hover` | dark border |
| `.mpb-btn:disabled` | opacity `0.45`, not-allowed |
| `.mpb-primary`, `.mpb-snap` | dark taupe fill, cream text, weight `600` |
| `.mpb-primary:hover`, `.mpb-snap:hover` | darkest taupe |
| `.mpb-snap` | flex-fill, `0.1em` letter spacing |
| `.mpb-row` | flex row, gap `10px` |
| `.mpb-actions` | centered row, top divider, gap `10px` |

### Text helpers

| Selector | Rule |
|---|---|
| `.mpb-muted` | muted 12px |
| `.mpb-empty` | centered muted empty state |
| `.mpb-notice` | muted 11px fullscreen hint |
| `.mpb-meta` | size summary row, space-between |
| `.mpb-meta strong` | dark, weight `600` |
| `.mpb-link` | 12px, centered, word-break |

### Captured photos (section 2)

| Selector | Description |
|---|---|
| `.mpb-photos` | 2-column grid, `grid-auto-rows: max-content`, gap `8px`, scrolls |
| `.mpb-photo` | dark card, flex column, radius `6px` |
| `.mpb-photo img` | full width, `4/3`, `object-fit: cover` |
| `.mpb-photo.is-trashed img` | 35% opacity, grayscale |
| `.mpb-photo-badge` | `TRASHED` pill, absolute top-left, 10px uppercase |
| `.mpb-photo-actions` | dark-soft toolbar under image, gap `4px` |
| `.mpb-mini` | cream mini action button, 11px, radius `4px` |
| `.mpb-x` | 22×22 circular remove button, top-right of edited thumbnails |
| `.mpb-x img` | close icon 12×12 |

### Editor and preview (section 3)

| Selector | Description |
|---|---|
| `.mpb-editor-grid` | 2-column grid: edit preview | template preview; top divider |
| `.mpb-editor-col` | flex column, right divider |
| `#edit-image` | full width, `4/3`, `object-fit: contain`, dark background |
| `.mpb-editor-col .mpb-chips` | filter chips inside editor |
| `.mpb-preview-wrap` | centered flex, min-height `150px` |
| `#preview` | composed template canvas, cream surface, border, shadow, `cursor: zoom-in` |
| `.mpb-edited-list` | horizontal 56px thumbnail strip, top divider, scroll-x |
| `.mpb-edited` | 56×56 slot, relative |
| `.mpb-edited img` | cover, radius `4px` |
| `.mpb-custom-size` | width/height inputs + Apply |
| `.mpb-custom-size input` | 72px wide, cream, 12px |
| `.mpb-select` | cream select styling (legacy; current UI uses chips) |

### Download / QR (section 4)

| Selector | Description |
|---|---|
| `.mpb-qr` | centered scroll column, dashed 2px frame, radius `10px` |
| `#qr` | cream QR holder, padding `8px` |
| `#qr img`, `#qr canvas` | block, max-width `200px` |
| `.mpb-code-row` | code input + Open button |
| `.mpb-code-row input` | cream input, 12px |

### Viewer, share, 404

| Selector | Description |
|---|---|
| `.mpb-viewer` | `<dialog>` cream panel, radius `12px`, max `92vw/92vh` |
| `.mpb-viewer img` | max `88vw/78vh`, `object-fit: contain` |
| `.mpb-share` | centered column, max-width `760px`, padding `28px 20px` |
| `.mpb-share-image` | cream frame around saved strip, border, radius `8px`, max-height `68vh` |
| `.mpb-share-actions` | flex row of Download / Take another |
| 404 page | reuses `.mpb-share` + `.mpb-empty` styles |

---

## 5. Filter presets

Defined in `static/js/booth.js` as `CSS_FILTERS`.

| Name | CSS value |
|---|---|
| None | `none` |
| Grayscale | `grayscale(1)` |
| Sepia | `sepia(0.85)` |
| Warm | `saturate(1.2) hue-rotate(-12deg) brightness(1.05)` |
| Cool | `saturate(1.1) hue-rotate(12deg) brightness(1.05)` |
| Vivid | `saturate(1.5) contrast(1.1)` |

Collapsed section 3 shows the first three editor filters; the rest are `.is-extra` until maximized.

---

## 6. Size presets

Defined in `static/js/booth.js` as `SIZES`.

| ID | Label | Pixels | Default orientation | Common (collapsed) |
|---|---|---|---|---|
| `original` | Original 640 x 480 | 640×480 | landscape | yes |
| `square` | Square 1080 x 1080 | 1080×1080 | landscape | yes |
| `portrait` | Portrait 1080 x 1350 | 1080×1350 | portrait | no |
| `landscape` | Landscape 1080 x 566 | 1080×566 | landscape | no |
| `story` | Story 1080 x 1920 | 1080×1920 | portrait | yes |
| `fb-post` | FB Post 1200 x 630 | 1200×630 | landscape | no |
| `profile` | Profile 320 x 320 | 320×320 | landscape | no |
| `custom` | Custom... | user 100–4000 px | landscape | no |

`original` is the default output size, matching the 640×480 webcam capture.

---

## 7. Template presets

Defined in `app.py` as `TEMPLATES` and shared with the browser via `window.MPB_TEMPLATES`.

| ID | Label | Layout | Orientation | Print size | Canvas |
|---|---|---|---|---|---|
| `classic-strip` | Classic Strip | `strip` | portrait | 2 x 6 in | 600×1800 |
| `polaroid` | Polaroid | `polaroid` | portrait | 4 x 6 in | 1200×1800 |
| `grid-2x2` | Grid 2x2 | `grid` | portrait | 4 x 4 in | 1200×1200 |
| `film-roll` | Film Roll | `film` | landscape | 6 x 2 in | 1800×600 |

Collapsed section 3 shows `classic-strip`, `polaroid`, `grid-2x2`; `film-roll` is `.is-extra`.

---

## 8. Image and icon assets

| Path | Type | Dimensions | Use |
|---|---|---|---|
| `docs/color-scheme.png` | PNG RGB | 833×807 | Palette reference in this document |
| `static/assets/fullscreen.png` | PNG RGBA | 512×512 | Panel maximize/fullscreen button, displayed 16×16 |
| `static/assets/close.png` | PNG RGBA | 512×512 | Remove edited thumbnail, displayed 12×12 |
| `static/css/w3.css` | CSS | — | W3.CSS vendor stylesheet |
| `static/js/webcam.min.js` | JS | — | WebcamJS 1.0.26 capture |
| `static/js/qrcode.min.js` | JS | — | qrcodejs 1.0.0 QR generation |
| `static/uploads/` | runtime PNGs | template resolution | Saved final strips |

`static/assets/expand.png` was deleted and its markup/styles removed.

---

## 9. File map for styling

```
static/
├── assets/
│   ├── close.png
│   └── fullscreen.png
├── css/
│   ├── app.css          # All project styles and palette
│   └── w3.css           # W3.CSS vendor
├── js/
│   ├── booth.js         # UI behavior, canvas composition, state
│   ├── qrcode.min.js
│   └── webcam.min.js
└── uploads/             # Runtime saved strips
```
