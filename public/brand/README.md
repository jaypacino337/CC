# Brand assets

These are placeholders. Drop the real artwork in with the same filenames and
nothing else needs to change.

| File | Used by | Notes |
| --- | --- | --- |
| `logo.svg` | favicon + header mark | Square. Renders at 22px in the header, so keep it legible small. |
| `banner.svg` | Open Graph / Twitter card | 1200×630. Swap for `banner.png` and update the two `og:image` / `twitter:image` tags in `index.html` if you ship a raster. |

The header mark is rendered by `src/components/Logo.tsx`, which draws the cat
inline so it inherits the terminal's colours. If you want the header to use the
image file instead, replace the `<Logo />` element in `src/components/TopBar.tsx`
with `<img src="/brand/logo.svg" alt="" />`.

Palette the artwork should sit against:

```
bg      #06070A   near-black desk
blue    #3B82F6   primary signal
cyan    #22D3EE   secondary signal
red     #FF4D4D   claw / alerts
green   #35D6A0   filled / operational
amber   #F2B83C   watch / pro
```
