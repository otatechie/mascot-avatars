# Mascot Avatars

![40 generated avatars](assets/wall.svg)

Procedural SVG mascot avatars following the design rules of [ip-as-logo-skill](https://github.com/s1dashu/ip-as-logo-skill): one cute, bold silhouette built from 4–7 large rounded shapes, two character colors on one solid, gently muted background, a tiny optional mouth, barely-there internal shading, and the character emerging from the lower-left corner filling 85–95% of the canvas. Deterministic: the same seed always produces the same avatar. Zero dependencies, no AI, works in Node and the browser.

This repository is a fork of the original skill, and [SKILL.md](SKILL.md) is kept in sync with upstream. The upstream skill is an instruction document for AI agents with top-tier image models, and it deliberately never falls back to SVG. This package is an independent, hand-coded take on the same visual rules for cases where you want instant, deterministic, dependency-free avatars instead. To install the AI skill itself, run `npx skills@latest add s1dashu/ip-as-logo-skill`.

## Usage

### Node

```js
const { renderAvatar } = require("mascot-avatars");

const svg = renderAvatar({ seed: "ada@example.com" });
require("fs").writeFileSync("avatar.svg", svg);
```

### Browser

```html
<script src="avatar.js"></script>
<script>
  const svg = MascotAvatar.renderAvatar({ seed: "ada" });
  document.getElementById("avatar").innerHTML = svg;
</script>
```

## API

### `renderAvatar(opts)` → SVG string (512×512 viewBox)

| Option    | Default    | Values |
|-----------|------------|--------|
| `seed`    | `"avatar"` | any string; same seed → same avatar |
| `species` | `"auto"`   | `ghost`, `cat`, `bear`, `bunny`, `robot`, `blob`, `bird`, `dog`, `frog`, `penguin`, `alien`, `mouse`, or `"auto"` (picked from seed) |
| `palette` | `"auto"`   | a palette name from `PALETTES`, or `"auto"` |
| `mode`    | `"two"`    | `"two"` (two-color) or `"mono"` (monochrome) |
| `corner`  | `"left"`   | `"left"` (lower-left, per the rules), `"right"` (explicit opt-in), or `"auto"` (alias for `"left"`) |

Also exported: `PALETTES` (array of `{ name, bg, p, s }`), `SPECIES_NAMES`, `SIZE`.

Each seed also picks face-trait variants (oval vs. round eyes; a tiny oval mouth, a tiny smile, or no mouth at all) and small per-species jitters, so avatars vary beyond the species × palette grid: about 480 distinct trait combinations before jitter.

### Upgrading from 0.2

0.3.0 follows the updated upstream rules, so every avatar re-renders. Each seed keeps its species, palette and eye style, but:

- **Corner:** characters now always emerge from the lower-left. `"auto"` no longer picks a side at random. Pass `corner: "right"` if you want the old right-side placement.
- **Size:** characters are larger (85–95% fill instead of 75–85%) and pushed into the corner, so the torso crops at the left edge.
- **Mouth:** about 30% of seeds now have no mouth, and the remaining mouths are smaller.
- **Colors:** the Coral Pop, Sunny and Tangerine backgrounds are slightly muted. Slate is now a slate blue instead of near-gray.
- **Corner errors:** an unknown `corner` value now throws, like unknown `species` and `palette` values already did.

## Species

![All 12 species](assets/species.svg)

## Palettes

The same character across all ten palettes:

![All 10 palettes](assets/palettes.svg)

## Legible at 32px

The design rules exist so avatars survive icon sizes — these are rendered at actual 32px:

![32px avatars](assets/tiny.svg)

## Monochrome mode

Two character colors are the default. `mode: "mono"` is an explicit opt-in that collapses the accent color into the body, with facial features cut out in the background color:

![Monochrome examples](assets/mono.svg)

## Demo

Open `index.html` in a browser for an interactive playground — seed input, all controls, live 64px/32px previews, and SVG/PNG export. (Regenerate the images above with `node tools/showcase.js`.)

## License

MIT — see [LICENSE](LICENSE). Original skill by [s1dashu](https://github.com/s1dashu).
