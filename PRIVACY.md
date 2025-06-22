# Privacy policy

Pixel Picker does not collect, transmit or sell any data. There is no analytics, no tracking,
no account and no server.

## What is stored, and where

The extension saves the following **on your device only**, using `chrome.storage.local`:

- the color you last picked,
- your recent colors (up to 18),
- palettes you chose to save,
- your settings (theme, default copy format, auto-copy).

You can erase all of it from the **Settings** tab ("Clear recent colors", "Delete saved
palettes") or by removing the extension.

## Permissions, and why

| Permission     | Why it is needed                                                                                                                                                            |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activeTab`    | Lets the extension run the eyedropper and scan colors on the tab you are looking at, only after you click the toolbar icon, press the shortcut or use the right-click menu. |
| `scripting`    | Injects the eyedropper and the page color scan into that tab, on demand.                                                                                                    |
| `storage`      | Saves your colors, palettes and settings locally.                                                                                                                           |
| `contextMenus` | Adds the "Pick color from page" right-click item.                                                                                                                           |

Pixel Picker has **no** permission to read your browsing history or to access sites in the
background, and it does not run on any page until you ask it to.

## Page colors

"Scan this page" reads the computed colors of the elements on the tab you are viewing and shows
them in the popup. The result is not stored unless you save it as a palette, and it is never sent
anywhere.
