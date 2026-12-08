# Tactile Controls

Tactile 3D controls for Home Assistant dashboards. Every card is a small physical object you turn, slide and press – in two styles:

- **Machined** – a satin, clear-coated slab with milled pockets and a metal puck with a ribbed rim, a glass lid with a ripple when you tap it, and a light seam that glows when something is on. Follows day and night.
- **Gel** – a light clay slab with translucent gel that glows from white to orange. The slab gets brighter the more is on.

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://hacs.xyz/docs/faq/custom_repositories)
[**Live demo**](https://romanm78.github.io/tactile-controls/)

| Machined (night) | Machined (day) | Gel |
|---|---|---|
| ![Machined night](docs/images/machined-night.jpg) | ![Machined day](docs/images/machined-day.jpg) | ![Gel](docs/images/gel.jpg) |

## Cards

| Card | For | Interaction |
|---|---|---|
| `custom:tactile-dial-card` | `climate`, `media_player` (volume), `number`, `input_number` | Turn to set the value, tap to switch on/off |
| `custom:tactile-switch-card` | anything that can be turned on/off (`switch`, `light`, `input_boolean`, `fan`, …) | Tap or slide |
| `custom:tactile-slider-card` | `light` (brightness), `fan` (percentage) | Drag or tap a position, tap the puck / left end to switch |
| `custom:tactile-cover-card` | `cover` – roller shutters and venetian blinds (with slat tilt) | Drag or tap a position, tap the puck to start/stop; blinds get a second slider for the slat angle |
| `custom:tactile-buttons-card` | up to five `scene`, `script`, `button`, `input_button` | Tap; the last activated one glows |

## Installation

### HACS (recommended)

1. HACS → three dots → **Custom repositories** → add `https://github.com/RomanM78/tactile-controls`, type **Dashboard**.
2. Search for **Tactile Controls**, download, reload the browser.

### Manual

1. Download `dist/tactile-controls.js` into `config/www/`.
2. Settings → Dashboards → three dots → **Resources** → add `/local/tactile-controls.js` as **JavaScript module**.

## Configuration

All cards have a visual editor: add a card, search for **Tactile**, pick the entity and the style. YAML works as well.

Common options for all cards:

| Option | Default | Description |
|---|---|---|
| `style` | `machined` | `machined` or `gel` |
| `theme` | `auto` | Machined only: `auto` (follows `sun.sun`, or dark mode when the *Tactile Machined* theme is active), `system` (follows dark mode), `day` or `night` |
| `name` | friendly name | Card title |
| `height` | depends on card | Height of the 3D area in pixels |
| `compact` | `false` | Hide the title and the card frame, e.g. to embed the control in another card or stack |

Card specific options: `variant: shutter | blind` (cover; default: `blind` when the cover supports tilt), `show_tilt` (cover; `false` removes the slat angle slider, default `true`), `tilt_entity` (cover; a separate `cover`, `number` or `input_number` entity for the slat angle, for blinds whose tilt is exposed as its own entity; if that entity is missing or unavailable, the slat slider is shown disabled and sends nothing), `step` (dial), `on_text` / `off_text` (switch, dial), `sub_text` (slider), `entities` with optional `name` per entry (buttons).

```yaml
type: custom:tactile-dial-card
entity: climate.living_room
style: machined
```

```yaml
type: custom:tactile-dial-card
entity: media_player.soundbar
style: gel
```

```yaml
type: custom:tactile-switch-card
entity: switch.garden_lights
style: machined
on_text: "ON"
off_text: "OFF"
```

```yaml
type: custom:tactile-slider-card
entity: light.dining_room
style: gel
```

```yaml
type: custom:tactile-cover-card
entity: cover.patio_door
style: machined
height: 200
```

```yaml
type: custom:tactile-cover-card
entity: cover.office_blind
variant: blind
tilt_entity: number.office_blind_slat_angle
```

```yaml
type: custom:tactile-buttons-card
name: Scenes
style: gel
entities:
  - scene.movie
  - entity: scene.dinner
    name: Dinner
  - script.good_night
```

Labels follow the language of your Home Assistant user (English and German).

## Themes for the whole dashboard

The cards bring their own look. For a matching background, matching standard cards and sidebar, the repository contains two Home Assistant themes in [`themes/tactile.yaml`](themes/tactile.yaml):

- **Tactile Machined** – clear-coated anthracite slab in dark mode, satin light grey in light mode. Machined cards switch between night and day together with the theme.
- **Tactile Gel** – light clay with a clear-coat sheen and soft raised cards.

Installation:

1. Copy `themes/tactile.yaml` to `config/themes/`.
2. Make sure `configuration.yaml` contains
   ```yaml
   frontend:
     themes: !include_dir_merge_named themes
   ```
3. Restart Home Assistant (or call `frontend.reload_themes`) and select the theme in your profile or for a single dashboard view.

Themes cannot be installed through HACS from the same repository as the cards, so this step is manual.

## Good to know

- All cards share one WebGL renderer and only render while something moves, so many cards on one view are fine. Very old tablets may still feel it during animations.
- Commands are sent when you let go, not continuously while dragging.
- No external requests: three.js and the Oswald font are bundled in the file.
- Keyboard: focus a card, then use arrow keys and Enter/Space.

## Credits and licenses

- Code: MIT License, © 2026 RomanM78. Written from scratch for this project.
- [three.js](https://threejs.org) r149, MIT License – bundled.
- [Oswald](https://github.com/googlefonts/OswaldFont) font, SIL Open Font License 1.1 – bundled.

Details in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

---

## Deutsch (Kurzfassung)

Fühlbare 3D-Bedienelemente für Home-Assistant-Dashboards in zwei Stilen: **Machined** (gefräste Platte mit Metall-Puck, Glasdeckel und Lichtfuge, folgt Tag und Nacht) und **Gel** (helle Tonplatte mit leuchtendem Gelee). Installation über HACS als benutzerdefiniertes Repository vom Typ **Dashboard**, Konfiguration wie oben mit `style: machined` oder `style: gel`. Die Beschriftungen erscheinen auf Deutsch, wenn dein Home-Assistant-Benutzer auf Deutsch eingestellt ist. Alle Karten lassen sich auch ohne YAML im visuellen Editor einrichten. Rollläden und Jalousien (mit Lamellenwinkel) laufen über die Cover-Karte; den Lamellen-Regler kann man im Editor oder mit `show_tilt: false` ausblenden. Für den passenden Hintergrund gibt es die Themes *Tactile Machined* und *Tactile Gel* in `themes/tactile.yaml` (Installation siehe oben).
