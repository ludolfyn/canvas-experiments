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
				const hexColor = px.flame.colorGradient[px.colorIndex]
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

	helper(helperName) {
		const helpers = {
			oneInNChance(n = 3) {
				return Math.random() < 1 / n
			}
		}

		return helpers[helperName]
	}
}

class FlameOptions {
	// Basic
	fps = 0
	pxSize = 4
	posX = 0
	posY = 0
	height = 100
	width = 100
	decayRate = 2.15
	color = '#ffa500'

	// Wind
	windSpeed = 0
	wind = false
	showMatrix = false

	// Taper on sides
	// taperSides = true
	taperSize = 22
	taperSizeMax = 30

	// Flicker
	flickeringFlame = false

	constructor(options) {
		options = options ?? {}
		Object.assign(this, options)

		this.initNewGradient()
		// this.colorGradient = this.genGradient(this.color, 36)
	}

	set(key, val) {
		this[key] = val

		if (['height', 'color'].includes(key)) {
			this.initNewGradient()
		}
	}

	initNewGradient() {
		const gradientStepsAmount = Math.max(
			3, // Minimum 3 steps
			Math.floor(this.decayRate * (this.height / this.decayRate / this.decayRate)) // Little steps calculation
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

class SparksCollector {
	constructor() {
		this.flames = []
		this.matrices = [] // 1D arr (matrices get flattened on entry)
		this.active = false
	}

	set(key, value) {
		this[key] = value
	}

	addFlame(flame) {
		this.flames.push(flame)
		return this
	}

	addMatrix(matrix) {
		this.matrices.push(matrix)
		console.log(this)
		return this
	}

	removeFlame(flame) {
		this.flames.pop()
		return this
	}

	removeMatrix(matrix) {
		this.matrices.pop()
		return this
	}
}

class Pixel {
	posX = 0
	posY = 0
	height = 4
	width = 4
	currentRow = 1
	currentCol = 1
	rowsAmount = 1
	colsAmount = 1
	toBeCollected = false

	constructor({ flame, pxSize, posX, posY, rowIndex, colIndex, rowsAmount, colsAmount, toBeCollected }) {
		// Live reference: settings are read from the flame on every update
		this.flame = flame
		this.posX = posX
		this.posY = posY
		this.width = pxSize
		this.height = pxSize
		this.rowsAmount = rowsAmount
		this.colsAmount = colsAmount
		this.currentRow = rowIndex + 1
		this.currentCol = colIndex + 1
		this.toBeCollected = toBeCollected ?? false

		this.gradientLength = flame.colorGradient.length
		// this.lastColorIndex = this.gradientLength - 1 // last color (black)
		this.colorIndex = this.gradientLength - 1 // last color (black)

		// Add a couple of helper funcs to handle with randomness
	}

	get colorGradient() {
		return this.flame.colorGradient
	}

	get currentColor() {
		return this.colorGradient[this.colorIndex]
	}

	get windSpeed() {
		return this.flame.wind ? 1 : 0
	}

	syncGradient() {
		// Keeps the relative temperature when the gradient length changes
		const length = this.colorGradient.length
		if (length === this.gradientLength) return

		const oldLast = this.gradientLength - 1
		const newLast = length - 1
		this.colorIndex = oldLast > 0 ? Math.round((this.colorIndex * newLast) / oldLast) : newLast
		this.colorIndex = Math.min(this.colorIndex, newLast)
		this.gradientLength = length
	}

	updateColor(matrix) {
		this.syncGradient()

		// 1/3 chance
		const shouldUpdate = this.helper('oneInNChance')(3)

		// Flickering flame requires update every frame
		// Regular flame has 1/[n] chance of updating,
		// causing slower growth and lingering sparks
		if (!shouldUpdate && !this.flame.flickeringFlame) {
			return
		}

		const lastIndex = this.colorGradient.length - 1
		let updatedIndex = this.colorIndex

		// Sparks outside of the flame matrix need to be collected and animated
		if (this.rogueSpark) {
			this.colorIndex = this.execDOOMButDifferentAlgo(matrix)
			return
		}

		const flameOffsetForWindOverReach = (this.flame.width / 4) * this.windSpeed

		// If in offset section of wind direction
		if (this.currentCol > this.colsAmount - flameOffsetForWindOverReach) {
			// Offset on side of matrix: black if no wind, otherwise continuation of flame
			updatedIndex = this.windSpeed ? this.execDOOMButDifferentAlgo(matrix) : lastIndex
			this.colorIndex = this.taperFlameSides(updatedIndex)
			return
		}

		// First row of matrix (flame source)
		if (this.currentRow === 1) {
			// Always one of the first 3 colors in the gradient
			updatedIndex = Math.floor(Math.random() * 3)
			this.colorIndex = this.taperFlameSides(updatedIndex)
			return
		}

		// Update color with decayed pixel color from below
		updatedIndex = this.execDOOMButDifferentAlgo(matrix)
		this.colorIndex = this.taperFlameSides(updatedIndex)
	}

	execDOOMButDifferentAlgo(matrix) {
		const lastIndex = this.colorGradient.length - 1
		const pixelBelow = this.getPixelBelow(matrix)
		const decayedPixelIndex = this.decayPixel(pixelBelow)

		// if the calculated index > colorGradient.length, then return last color (black)
		return Math.min(decayedPixelIndex, lastIndex)
	}

	decayPixel(pixel) {
		const lastIndex = this.colorGradient.length - 1
		const decay = Math.floor(Math.random() * this.flame.decayRate)
		const decayedPixelIndex = (pixel?.colorIndex ?? lastIndex) + decay

		return decayedPixelIndex
	}

	getPixelBelow(matrix) {
		// Get pixel below, maybe one left or right from it
		const offset = Math.floor(Math.random() * 3) - 1 // -1, 0, 1
		const pixelBelow = matrix[this.currentRow - 2]?.[this.currentCol - 1 + offset]

		return pixelBelow
	}

	taperFlameSides(colorIndex) {
		const { taperSize, taperSizeMax, width } = this.flame

		if (taperSize <= 0) return colorIndex

		const lastIndex = this.colorGradient.length - 1
		const iterations = 4
		let flameEdge = taperSizeMax - taperSize
		let randomness = 3

		for (let i = 0; i < iterations; i++) {
			flameEdge = i ? flameEdge * 2 : flameEdge
			randomness = i ? randomness / 2 : randomness

			if (this.currentCol - 1 < width / flameEdge && Math.random() < 1 / randomness) {
				colorIndex = Math.min(colorIndex + 1, lastIndex)
				if (this.currentRow === 1) {
					colorIndex = Math.min(colorIndex + 9, lastIndex)
				}
			}
			if (this.currentCol - 1 > width - width / flameEdge && Math.random() < 1 / randomness) {
				colorIndex = Math.min(colorIndex + 1, lastIndex)
				if (this.currentRow === 1) {
					colorIndex = Math.min(colorIndex + 9, lastIndex)
				}
			}
		}

		return colorIndex
	}

	helper(helperName) {
		const helpers = {
			oneInNChance(n = 3) {
				return Math.random() < 1 / n
			}
		}

		return helpers[helperName]
	}

	static from(data) {
		return new Pixel(data)
	}
}

class FlameSystem {
	constructor(canvas, options = {}) {
		this.GEOMETRY_KEYS = ['width', 'height', 'pxSize']
		this.MOVEMENT_KEYS = ['width', 'height', 'posX', 'posY']
		this.canvas = canvas
		this.ctx = canvas.getContext('2d')
		this.ctx.imageSmoothingEnabled = false
		this.flameBufferCanvas = document.createElement('canvas')
		this.sparksCollectorBufferCanvas = document.createElement('canvas')

		this.flame = new FlameOptions(options)
		this.matrix = this.#genMatrix(this.flame)
		this.sparksCollector = new SparksCollector()
		this.loopId = null

		this.utils = new Utils()

		console.log(this)
	}

	set(key, value) {
		// Check value to see if sparks will need to be collected after applied (before regening any matrices)
		const flameCache = structuredClone(this.flame)
		const matrixCache = structuredClone(this.matrix).map((row) => row.map(Pixel.from))

		// Update flame options (after checking values for collection)
		this.flame.set(key, value)

		// If flame geometry changes -> regen flame matrix
		if (this.GEOMETRY_KEYS.includes(key)) {
			// Regen flame matrix
			this.matrix = this.#genMatrix(this.flame)
		}

		if (this.MOVEMENT_KEYS.includes(key)) {
			this.#initSparksCollection(flameCache, matrixCache)
		}

		// Only if pixel size (included in GEOMETRY_KEYS) changes would the sparksCollector matrix change
		if (['pxSize'].includes(key)) {
			this.sparksCollectorMatrix = this.sparksCollectorMatrix = this.#genMatrix(this.sparksCollector.flame, {
				width: this.canvas.width / this.flame.pxSize,
				height: this.canvas.height / this.flame.pxSize
			})
		}
	}

	start() {
		let lastTime = 0
		const frame = (timestamp) => {
			// if (timestamp >= 300) {
			// 	this.stop()
			// 	return
			// }
			this.loopId = requestAnimationFrame(frame)

			// Throttle frames
			const fps = this.flame.fps || 0
			const interval = fps ? 1000 / fps : 0
			const delta = timestamp - lastTime
			if (delta < interval) return
			lastTime = interval ? timestamp - (delta % interval) : timestamp

			if (this.sparksCollector.active) {
				this.#drawSparksCollector()
			}
			this.#draw()
		}
		this.loopId = requestAnimationFrame(frame)
	}

	stop() {
		cancelAnimationFrame(this.loopId)
		this.loopId = null
	}

	#draw(timestamp = 0) {
		const { ctx, flameBufferCanvas, matrix, flame } = this

		const bufferCanvas = this.utils.drawImgBufferOnCanvas(matrix, flameBufferCanvas)

		// Scale it onto the main canvas on the GPU
		// ctx.clearRect(0, 0, canvas.width, canvas.height)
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
	}

	#drawSparksCollector(timestamp = 0) {
		const { sparksCollector, sparksCollectorBufferCanvas, ctx } = this
		const flames = sparksCollector.flames
		const matrices = sparksCollector.matrices
		// const bounds = {
		// 	imgX: [],
		// 	imgY: [],
		// 	imgW: [],
		// 	imgH: []
		// }
		// flames.forEach((flame) => {
		// 	const { posX, posY, width, height, pxSize } = flame
		// 	bounds.imgX.push(posX)
		// 	bounds.imgY.push(posY)
		// 	bounds.imgW.push(posX + width * pxSize)
		// 	bounds.imgH.push(posY + height * pxSize)
		// })
		// const imgX = Math.min(...bounds.imgX)
		// const imgY = Math.min(...bounds.imgY)
		// const imgW = Math.max(...bounds.imgW)
		// const imgH = Math.max(...bounds.imgH)

		matrices.forEach((matrix, i) => {
			const flame = flames[i]
			const bufferCanvas = this.utils.drawImgBufferOnCanvas(matrix, sparksCollectorBufferCanvas)
			ctx.drawImage(bufferCanvas, flame.posX, flame.posY, flame.width * flame.pxSize, flame.height * flame.pxSize)
		})

		// Scale it onto the main canvas on the GPU in one single draw call
		// ctx.clearRect(0, 0, canvas.width, canvas.height)
		// ctx.drawImage(bufferCanvas, imgX, imgY, imgW, imgH)
	}

	#genMatrix(flame, customSize = null) {
		const matrix = []
		const { pxSize, posX, posY, width, height } = flame
		const colsAmount = customSize ? Math.floor(customSize.width) : Math.floor(width)
		const rowsAmount = customSize ? Math.floor(customSize.height) : Math.floor(height)
		const rogueSpark = false

		for (let rowIndex = 0; rowIndex < rowsAmount; rowIndex++) {
			const row = []
			for (let colIndex = 0; colIndex < colsAmount; colIndex++) {
				const pixel = new Pixel({
					flame,
					pxSize,
					posX: pxSize * colIndex + posX,
					posY: pxSize * rowIndex + posY,
					rowIndex,
					colIndex,
					rowsAmount,
					colsAmount,
					rogueSpark
				})

				row.push(pixel)
			}
			matrix.push(row)
		}
		return matrix
	}

	#initSparksCollection(prevFlame, prevMatrix) {
		this.sparksCollector.addFlame(prevFlame).addMatrix(prevMatrix).set('active', true)
	}
}

export { Utils, FlameOptions, Pixel, FlameSystem }
