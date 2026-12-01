import { genMatrix } from './flames'

const GEOMETRY_KEYS = ['flameWidth', 'flameHeight', 'posX', 'posY']

class Utils {
	constructor() {}

	getUint32Color(hex, colorCache) {
		let val = colorCache.get(hex)
		if (val !== undefined) return val

		const clean = hex.replace('#', '')
		const r = parseInt(clean.substring(0, 2), 16)
		const g = parseInt(clean.substring(2, 4), 16)
		const b = parseInt(clean.substring(4, 6), 16)
		// Little-endian ABGR format with full alpha (0xFF)
		val = (255 << 24) | (b << 16) | (g << 8) | r
		colorCache.set(hex, val >>> 0)
		return val >>> 0
	}

	updateMatrixPixelsAndCreateImgBuffer(matrix, imgData) {
		// TODO: this can be created and updated outside of the frame loop <---
		const buf32 = new Uint32Array(imgData.data.buffer)
		const colorCache = new Map()

		// Clear the entire buffer to transparent/black
		buf32.fill(0)

		// 4. Write 1 integer per cell instead of calling fillRect()
		for (let rowIndex = 0; rowIndex < matrix.length; rowIndex++) {
			const row = matrix[rowIndex]
			const rowOffset = rowIndex * row.length

			for (let colIndex = 0; colIndex < row.length; colIndex++) {
				const px = row[colIndex]

				// Update px color
				px.updateColor(matrix)

				// Push px color to 32bit arr
				const hexColor = px.currentColor
				buf32[rowOffset + colIndex] = this.getUint32Color(hexColor, colorCache)
			}
		}
	}

	drawImgBufferOnCanvas(matrix, bufferCanvas) {
		// 1. Create a small offscreen canvas at 1/4th resolution (1 cell = 1 pixel)
		const rows = matrix.length
		const cols = matrix[0].length

		bufferCanvas.width = cols
		bufferCanvas.height = rows

		const bufferCtx = bufferCanvas.getContext('2d')
		const imgData = bufferCtx.createImageData(cols, rows)

		const buff32 = this.updateMatrixPixelsAndCreateImgBuffer(matrix, imgData)

		//Upload the 1x buffer to the small offscreen canvas
		// bufferCtx.putImageData(buff32, 0, 0)
		bufferCtx.putImageData(imgData, 0, 0)

		return bufferCanvas
	}
}

class FlameOptions {
	// Basic
	fps = 0
	pxSize = 4
	posX = 50
	posY = 0
	height = 100
	width = 150
	decayRate = 2.15
	color = '#ffa500'

	// Wind
	windSpeed = 0
	wind = false
	showMatrix = false

	// Taper on sides
	taperSides = true
	taperSize = 22
	taperSizeMax = 30

	// Flicker
	flickeringFlame = false

	constructor(options) {
		options = options ?? {}
		Object.assign(this, options)

		this.initNewGradient()

		console.log(this)
	}

	set(key, val) {
		this[key] = val

		if (['flameHeight', 'color'].includes(key)) {
			this.initNewGradient()
		}
	}

	initNewGradient() {
		const gradientStepsAmount = Math.max(
			3, // Minimum 3 steps
			Math.floor(this.decayRate * (this.flameHeight / this.decayRate / this.decayRate)) // Little steps calculation
		)
		this.colorGradient = this.genGradient(this.color, gradientStepsAmount)
	}

	// genGradient(colorHex, stepsAmount) {
	// 	const hex = colorHex.replace('#', '')
	// 	const full =
	// 		hex.length === 3
	// 			? hex
	// 					.split('')
	// 					.map((c) => c + c)
	// 					.join('')
	// 			: hex

	// 	const r = parseInt(full.slice(0, 2), 16)
	// 	const g = parseInt(full.slice(2, 4), 16)
	// 	const b = parseInt(full.slice(4, 6), 16)

	// 	const toHex = (n) => Math.round(n).toString(16).padStart(2, '0')
	// 	const rgbToHex = (r, g, b) => `#${toHex(r)}${toHex(g)}${toHex(b)}`
	// 	const lerp = (from, to, t) => from + (to - from) * t

	// 	const whiteSteps = Math.ceil(stepsAmount / 2)
	// 	const blackSteps = stepsAmount - whiteSteps

	// 	const gradient = []

	// 	// White to full color (includes both endpoints)
	// 	for (let i = 0; i < whiteSteps; i++) {
	// 		const t = i / (whiteSteps - 1)
	// 		gradient.push(rgbToHex(lerp(255, r, t), lerp(255, g, t), lerp(255, b, t)))
	// 	}

	// 	// Full color to black (excludes the full color, includes black)
	// 	for (let i = 1; i <= blackSteps; i++) {
	// 		const t = i / blackSteps
	// 		gradient.push(rgbToHex(lerp(r, 0, t), lerp(g, 0, t), lerp(b, 0, t)))
	// 	}

	// 	return gradient
	// }

	genGradient(hex, steps) {
		if (steps < 1) return []
		if (steps === 1) return [hex]

		// Clean and expand 3-digit hex codes to 6-digit
		let cleanHex = hex.replace('#', '')
		if (cleanHex.length === 3) {
			cleanHex = cleanHex
				.split('')
				.map((char) => char + char)
				.join('')
		}

		// Convert target hex to RGB
		const target = {
			r: parseInt(cleanHex.substring(0, 2), 16),
			g: parseInt(cleanHex.substring(2, 4), 16),
			b: parseInt(cleanHex.substring(4, 6), 16)
		}

		const white = { r: 255, g: 255, b: 255 }
		const black = { r: 0, g: 0, b: 0 }

		// Helper to blend two RGB colors based on a factor (0 to 1)
		const interpolate = (c1, c2, factor) => ({
			r: Math.round(c1.r + (c2.r - c1.r) * factor),
			g: Math.round(c1.g + (c2.g - c1.g) * factor),
			b: Math.round(c1.b + (c2.b - c1.b) * factor)
		})

		// Helper to convert RGB back to a 6-digit hex string
		const toHex = ({ r, g, b }) => '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')

		const scale = []
		const midPoint = (steps - 1) / 2

		for (let i = 0; i < steps; i++) {
			let color
			if (i <= midPoint) {
				// First half: White -> Target Color
				const factor = midPoint === 0 ? 0 : i / midPoint
				color = interpolate(white, target, factor)
			} else {
				// Second half: Target Color -> Black
				const factor = (i - midPoint) / (steps - 1 - midPoint)
				color = interpolate(target, black, factor)
			}
			scale.push(toHex(color))
		}

		return scale
	}
}

class FlameSystem {
	constructor(canvas, options = {}) {
		this.canvas = canvas
		this.ctx = canvas.getContext('2d')
		this.ctx.imageSmoothingEnabled = false
		this.flameBufferCanvas = document.createElement('canvas')
		this.sparksCollectorBufferCanvas = document.createElement('canvas')

		this.flame = new FlameOptions(options)
		this.matrix = genMatrix(this.flame)
		this.sparksCollector = new FlameOptions({
			...options,
			width: this.canvas.width,
			height: this.canvas.height
		})
		this.sparksCollectorMatrix = genMatrix(this.sparksCollector)
		this.loopId = null

		this.utils = new Utils()
	}

	set(key, value) {
		this.flame.set(key, value)

		if (GEOMETRY_KEYS.includes(key)) {
			this.matrix = genMatrix(this.flame)
		}
	}

	start() {
		let lastTime = 0
		const frame = () => {
			this.loopId = requestAnimationFrame(frame)
			// if (this.sparksCollectorIsActive) {
			// 	// drawSparksCollector(lastTime)
			// }
			lastTime = this.#draw(lastTime)
		}
		this.loopId = requestAnimationFrame(frame)
	}

	stop() {
		cancelAnimationFrame(this.loopId)
		this.loopId = null
	}

	#draw(lastTime) {
		const { ctx, canvas, matrix, flame } = this

		const fps = flame.fps || 0
		const interval = fps ? 1000 / fps : 0

		// Throttle frames
		const delta = timestamp - lastTime
		if (delta < interval) return
		lastTime = interval ? timestamp - (delta % interval) : timestamp

		// Scale it onto the main canvas on the GPU in one single draw call
		const bufferCanvas = this.utils.drawImgBufferOnCanvas(this.matrix, this.flameBufferCanvas)
		ctx.clearRect(0, 0, canvas.width, canvas.height)
		ctx.drawImage(bufferCanvas, flame.posX, flame.posY, flame.width * flame.pxSize, flame.height * flame.pxSize)

		// border (active matrix only)
		if (flame.showMatrix) {
			ctx.strokeStyle = '#ffffff'
			ctx.lineWidth = 0.2
			for (let rowIndex = 0; rowIndex < matrix.length; rowIndex++) {
				const row = matrix[rowIndex]
				for (let colIndex = 0; colIndex < row.length; colIndex++) {
					const px = row[colIndex]
					ctx.strokeRect(px.posX + 0.5, px.posY + 0.5, px.width - 1, px.height - 1)
				}
			}
		}

		return lastTime
	}

	#drawSparksCollector(lastTime) {
		const { ctx, canvas, matrix, flame } = this

		const fps = flame.fps || 0
		const interval = fps ? 1000 / fps : 0

		// Throttle frames
		const delta = timestamp - lastTime
		if (delta < interval) return
		lastTime = interval ? timestamp - (delta % interval) : timestamp

		// Scale it onto the main canvas on the GPU in one single draw call
		const bufferCanvas = this.utils.drawImgBufferOnCanvas(
			this.sparksCollectorMatrix,
			this.sparksCollectorBufferCanvas
		)
		ctx.clearRect(0, 0, canvas.width, canvas.height)
		ctx.drawImage(bufferCanvas, 0, 0, bufferCanvas.width * flame.pxSize, bufferCanvas.height * flame.pxSize)

		return lastTime
	}
}
