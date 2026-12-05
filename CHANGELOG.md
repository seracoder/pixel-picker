# Changelog

## 2026.12.6

### Changed

- The default keyboard shortcut is now `Ctrl+Shift+Y` (was `Alt+Shift+P`), which the Windows
  screenshot tool grabs on some systems before Chrome can see it. If your shortcut doesn't
  follow, set it yourself at `chrome://extensions/shortcuts`.

## 2026.12.5

### Fixed

- The right-click "Pick color from page" menu item and the keyboard shortcut did nothing on
  Chrome builds that don't expose the EyeDropper API to content scripts (they only flashed a
  "!" badge). The eyedropper now runs in the page's main world, where the API always exists.

## 2026.12.3

### Added

- Keyboard shortcut (`Alt+Shift+P`) and a right-click "Pick color from page" menu item.
- Picking now runs inside the page, so it keeps working after the popup closes.
- Palettes generated from the color you picked: monochromatic, analogous, complementary,
  split complementary, triadic, tetradic, shades and tints. Save the ones you like.
- Export palettes as CSS variables, SCSS, Tailwind v4 `@theme`, Tailwind v3 config, JSON or a list.
- Contrast checker with WCAG AA/AAA results and a suggested fix.
- "Page" tab: scan the current tab for its most prominent colors.
- HSV, HWB and OKLCH formats, plus the closest CSS color name.
- Type or paste any color (hex, `rgb()`, `hsl()`, `oklch()` or a CSS name).
- Remove single recent colors or clear the history.
- Dark mode (follows the system, or choose), and a Settings tab.
- Unit tests (Vitest), CI and a release workflow.

### Changed

- Rebuilt on Svelte 5 (runes), Vite 8 and Tailwind CSS 4.
- The last picked color is remembered between sessions.
- The popup has a fixed size, keyboard-navigable tabs and screen-reader labels.
- Icons are now exact 16/32/48/128 px files; the unused 1.4 MB source image no longer ships.

### Fixed

- HSL values were copied without the `hsl()` wrapper.
- `npm run check` reported type errors.
- Removed the always-on content script (it ran on every page, did nothing, and made Chrome warn
  that the extension could "read and change all your data on all websites").

### Removed

- Random, unrelated palette names and palettes that regenerated on every tab switch.
