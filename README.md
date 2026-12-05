# Pixel Picker

A Chrome extension for picking, converting and comparing colors. Click the toolbar icon (or press
`Ctrl+Shift+Y`), pick any pixel on screen, and copy it in the CSS color format you need.

Built with Svelte 5, TypeScript, Vite 8 and Tailwind CSS 4. Manifest V3.

## Features

- **Eyedropper** for any pixel on screen, from the popup, a keyboard shortcut or the right-click menu
- **Six color formats**, all copy-ready for CSS, plus the closest CSS color name
- **Type or paste any color** (`#1e90ff`, `rgb(30 144 255)`, `hsl(210 100% 56%)`, `oklch(...)`, `tomato`)
- **Palettes from your color**: monochromatic, analogous, complementary, split complementary,
  triadic, tetradic, shades and tints. Save favorites
- **Export palettes** as CSS variables, SCSS, Tailwind v4 `@theme`, Tailwind v3 config, JSON or a list
- **Contrast checker** with WCAG AA/AAA results and a suggested passing color
- **Page colors**: scan the current tab for its most prominent colors
- **Recent colors** that survive closing the popup
- Light, dark and system themes; keyboard navigable; screen-reader labels
- Everything stays on your device. See [PRIVACY.md](PRIVACY.md)

## Install (from source)

Requires Node 22.12 or newer and [pnpm](https://pnpm.io) (npm works too).

```bash
pnpm install
pnpm build
```

Then in Chrome open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked**, and
select the **`dist`** folder (not the project root).

Requires Chrome 110 or newer (or another Chromium browser such as Edge, Brave or Arc).
Firefox and Safari don't have the EyeDropper API.

## Development

| Command            | What it does                                                                    |
| ------------------ | ------------------------------------------------------------------------------- |
| `pnpm dev`         | Serves the popup UI at http://localhost:5173 for fast UI work (see note below)  |
| `pnpm build:watch` | Rebuilds `dist/` on every change; reload the extension in `chrome://extensions` |
| `pnpm build`       | Production build into `dist/`                                                   |
| `pnpm check`       | Type-checks TypeScript and Svelte                                               |
| `pnpm test`        | Runs the unit and component tests                                               |
| `pnpm format`      | Formats the code with Prettier                                                  |
| `pnpm zip`         | Builds and writes `pixel-picker-v<version>.zip`, ready for the Chrome Web Store |

**About `pnpm dev`:** opened as an ordinary web page the popup has no `chrome.*` APIs, so storage
falls back to `localStorage`, and the page scan and in-page picker report that they need the real
extension. The popup's own eyedropper fallback still works. Use `build:watch` to try everything.

## How it works

```
src/
  background.ts       Service worker: context menu, keyboard shortcut, saves picks, toolbar badge
  main.ts, App.svelte Popup entry and shell
  page/
    picker.ts         Injected into the page: runs the EyeDropper, shows a toast
    palette.ts        Injected into the page: ranks the colors a page uses
  lib/
    color/            Pure color math: convert, parse, format, contrast, harmony, export, names
    storage.ts        chrome.storage wrapper (falls back to localStorage in a plain browser tab)
    state.svelte.ts   Reactive app state (Svelte 5 runes)
    pick.ts           Chooses where to run the picker and the page scan
    components/       One component per tab, plus small shared pieces
```

**Why the picker runs inside the page.** An extension popup closes the moment it loses focus, which
is exactly what happens when you click a pixel on the page. So `pickColor()` injects
`pickFromPage` into the active tab with `chrome.scripting.executeScript`, the page runs the
eyedropper, and the result is sent to the service worker, which saves it. If the tab can't be
scripted (`chrome://` pages, the Web Store) it falls back to the popup's own eyedropper.
If a browser requires a user gesture the page doesn't have, a small "click to start" overlay
supplies one.

**Injected functions must be self-contained.** Chrome serialises `pickFromPage` and
`extractPagePalette` to text and evaluates them in the page, so they cannot use imports or
module-level values. The tests run them exactly that way to enforce it.

**Permissions.** `activeTab`, `scripting`, `storage`, `contextMenus`. There are no host permissions
and no content scripts, so the extension does nothing on a page until you ask it to.

## Releasing

1. Bump `version` in `package.json` **and** `public/manifest.json` (a test checks they match).
2. Add an entry to `CHANGELOG.md`.
3. `git tag v2.0.0 && git push --tags`. The release workflow builds the zip and attaches it to a
   GitHub release. Upload the same zip in the Chrome Web Store developer dashboard.

The store listing also needs screenshots (1280×800 or 640×400) and a link to the privacy policy.

## License

MIT. See [LICENSE](LICENSE).
