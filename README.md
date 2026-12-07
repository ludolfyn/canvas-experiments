# [Project Name]

Procedural pixel-art flames on an HTML canvas, based on the DOOM PSX / DOOM 64 fire algorithm.

![Demo](docs/demo.gif)

[Live demo](https://your-username.github.io/your-repo/)

## How it works

The flame is a grid of cells. Each cell holds an index into a colour gradient that runs from white (hottest) through the flame colour to black (coldest). On every update, a cell reads the cell below it, which is randomly shifted one column left, right or not at all. It then takes that cell's index and adds a random decay. Heat therefore rises, cools and flickers, with no particle system or physics.

This is the technique used for the fire effect in the DOOM PSX and DOOM 64 ports, described in detail in Fabien Sanglard's article "How DOOM fire was done".

### What this project adds

- **Edge tapering.** The sides of the flame cool faster, giving it a pointed, natural outline.
- **Wind.** Heat is carried sideways, which bends the flame.
- **Live settings.** Colour, decay, wind and taper change while the flame is burning, without restarting it.
- **Movable flames.** When a flame is moved or resized, the old flame keeps burning out where it was, so it leaves a trail of sparks.
- **Any colour.** The gradient is generated from a single hex colour, so the same code produces orange, blue or green fire.
- **Fast rendering.** Each frame is written into a one-pixel-per-cell buffer and scaled onto the canvas with image smoothing disabled.

## Usage

```html
<canvas id="c" width="800" height="400"></canvas>

<style>
	canvas {
		transform: rotate(180deg); /* the source row is the top row, so the canvas is flipped */
	}
</style>

<script type="module">
	import { FlameSystem } from './flames.js'

	const system = new FlameSystem(document.getElementById('c'), {
		pxSize: 3,
		posX: 224,
		posY: 0,
		width: 192,
		height: 180,
		color: '#ffa500'
	})

	system.start()

	system.set('color', '#3399ff') // applies mid-burn
	system.set('posX', 300) // moves the flame, the old one burns out
</script>
```

Because the canvas is rotated 180°, `posX` and `posY` are measured from the bottom-right corner of the canvas as displayed.

## Options

| Option                      | Description                                                      |
| --------------------------- | ---------------------------------------------------------------- |
| `pxSize`                    | Size of one flame cell in canvas pixels                          |
| `posX`, `posY`              | Position of the flame on the canvas                              |
| `width`, `height`           | Size of the flame in cells                                       |
| `color`                     | Flame colour as a hex string                                     |
| `decayRate`                 | How fast heat is lost per row. Higher values give shorter flames |
| `fps`                       | Frame rate cap. `0` runs at the display refresh rate             |
| `wind`, `windSpeed`         | Enables sideways drift                                           |
| `taperSize`, `taperSizeMax` | How strongly the flame edges taper                               |
| `flickeringFlame`           | Updates every cell every frame instead of a random subset        |
| `showMatrix`                | Draws the cell grid                                              |

## API

- `new FlameSystem(canvas, options)` creates a flame on the given canvas.
- `system.start()` and `system.stop()` control the animation loop.
- `system.set(key, value)` changes an option. Changing `width`, `height`, `posX`, `posY` or `pxSize` regenerates the grid. Changing `width`, `height`, `posX` or `posY` also keeps the previous flame burning out.

## Planned

- Core simulation without any DOM dependency, so it can be used as a texture source in game engines
- Spritesheet and GIF export
- Presets (campfire, torch, candle)
- Custom gradient palettes

## Credits

The base algorithm comes from the DOOM PSX / DOOM 64 fire effect. See Fabien Sanglard's write-up, "How DOOM fire was done".

## License

[MIT](LICENSE)
