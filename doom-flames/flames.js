class Flame {
	pxSize = 4
	flamePosX = 50
	flamePosY = 0
	flameHeight = 100
	flameWidth = 150
	fps = 0
	windSpeed = 0
	wind = false
	color = '#ffa500'
	decayRate = 2.15
	showMatrix = false
	flickeringFlame = false
	flameEdgeLeft = this.flamePosX
	flameEdgeRight = this.flamePosX + this.flameWidth
	middleOfFlame = this.flamePosX + Math.floor(this.flameWidth / 2)
	taperSides = true
	taperSize = 22
	taperSizeMax = 30

	constructor(options) {
		options = options ?? {}

		Object.assign(this, options)

		this.updateEdges()
		this.initNewGradient()
		console.log(this)
	}

	set(key, val) {
		this[key] = val

		if (['flameHeight', 'decayRate', 'color'].includes(key)) {
			this.initNewGradient()
		}

		if (['flamePosX', 'flameWidth'].includes(key)) {
			this.updateEdges()
		}

		console.log(key, val)
	}

	updateEdges() {
		this.flameEdgeLeft = this.flamePosX
		this.flameEdgeRight = this.flamePosX + this.flameWidth
		this.middleOfFlame = this.flamePosX + Math.floor(this.flameWidth / 2)
	}

	initNewGradient() {
		const gradientStepsAmount = Math.max(
			3,
			Math.floor(this.decayRate * (this.flameHeight / this.decayRate / this.decayRate))
		)
		this.colorGradient = this.genGradient(this.color, gradientStepsAmount)
	}

	genGradient(colorHex, stepsAmount) {
		const hex = colorHex.replace('#', '')
		const full =
			hex.length === 3
				? hex
						.split('')
						.map((c) => c + c)
						.join('')
				: hex

		const r = parseInt(full.slice(0, 2), 16)
		const g = parseInt(full.slice(2, 4), 16)
		const b = parseInt(full.slice(4, 6), 16)

		const toHex = (n) => Math.round(n).toString(16).padStart(2, '0')
		const rgbToHex = (r, g, b) => `#${toHex(r)}${toHex(g)}${toHex(b)}`
		const lerp = (from, to, t) => from + (to - from) * t

		const whiteSteps = Math.ceil(stepsAmount / 2)
		const blackSteps = stepsAmount - whiteSteps

		const gradient = []

		// White to full color (includes both endpoints)
		for (let i = 0; i < whiteSteps; i++) {
			const t = i / (whiteSteps - 1)
			gradient.push(rgbToHex(lerp(255, r, t), lerp(255, g, t), lerp(255, b, t)))
		}

		// Full color to black (excludes the full color, includes black)
		for (let i = 1; i <= blackSteps; i++) {
			const t = i / blackSteps
			gradient.push(rgbToHex(lerp(r, 0, t), lerp(g, 0, t), lerp(b, 0, t)))
		}

		return gradient
	}

	genGradient2(hex, steps) {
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

class Pixel {
	posX = 0
	posY = 0
	height = 16
	width = 16
	opacity = 100
	currentRow = 1
	currentCol = 1
	rowsAmount = 1
	colsAmount = 1
	isDying = false

	constructor({ flame, pxSize, posX, posY, rowIndex, colIndex, rowsAmount, colsAmount }) {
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

		this.gradientLength = flame.colorGradient.length
		this.colorIndex = this.gradientLength - 1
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

	// Keeps the relative temperature when the gradient length changes
	syncGradient() {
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

		// 1/3 chance for the pixel to update
		// to make flame grow slower and create sparks
		const shouldUpdate = Math.random() < 1 / 3

		if (!this.flame.flickeringFlame && !shouldUpdate) {
			return
		}

		const last = this.colorGradient.length - 1

		// Dying matrix: no heat source, no tapering, only decay from below
		if (this.isDying) {
			this.colorIndex = Math.min(this.grabColorIndexFromBelow(matrix), last)
			return
		}

		const flameOffsetForWindOverReach = (this.flame.flameWidth / 4) * this.windSpeed

		if (this.currentCol > this.colsAmount - flameOffsetForWindOverReach) {
			// Offset on side of matrix: black if no wind, otherwise continuation of flame
			this.colorIndex = this.windSpeed ? Math.min(this.grabColorIndexFromBelow(matrix), last) : last
		} else if (this.currentRow === 1) {
			// First row (bottom): slight flicker at the source
			this.colorIndex = Math.floor(Math.random() * 3)
		} else {
			// Wind effect (applies windSpeed)
			this.colorIndex = Math.min(this.grabColorIndexFromBelow(matrix), last)
		}

		if (this.flame.taperSides) {
			this.colorIndex = this.taperFlameEdgePixels()
		}
	}

	grabColorIndexFromBelow(matrix) {
		const last = this.colorGradient.length - 1
		const onInThreeChanceHit = Math.random() < 1 / 3
		const offsetRange = onInThreeChanceHit ? 3 : Math.max(0, 3 - this.windSpeed)

		const decay = Math.floor(Math.random() * this.flame.decayRate)
		const offset = Math.floor(Math.random() * offsetRange) - 1
		const below = matrix[this.currentRow - 2]?.[this.currentCol - 1 + offset]

		return (below?.colorIndex ?? last) + decay
	}

	taperFlameEdgePixels() {
		const { taperSize, taperSizeMax, flameWidth } = this.flame

		if (!(taperSize > 0)) return this.colorIndex

		const last = this.colorGradient.length - 1
		const iterations = 4
		let flameEdge = taperSizeMax - taperSize
		let randomness = 3
		let colorIndex = this.colorIndex

		for (let i = 0; i < iterations; i++) {
			flameEdge = i ? flameEdge * 2 : flameEdge
			randomness = i ? randomness / 2 : randomness

			if (this.currentCol - 1 < flameWidth / flameEdge && Math.random() < 1 / randomness) {
				colorIndex = Math.min(this.colorIndex + 1, last)
				if (this.currentRow === 1) {
					this.colorIndex = Math.min(this.colorIndex + 9, last)
				}
			}
			if (this.currentCol - 1 > flameWidth - flameWidth / flameEdge && Math.random() < 1 / randomness) {
				colorIndex = Math.min(this.colorIndex + 1, last)
				if (this.currentRow === 1) {
					this.colorIndex = Math.min(this.colorIndex + 9, last)
				}
			}
		}

		return colorIndex
	}
}

class DecayCollector extends Flame {
	constructor(canvas) {
		super()
		// options = options ?? {}
		// Object.assign(this, options)

		this.flameWidth = canvas.width / this.pxSize
		this.flameHeight = canvas.height / this.pxSize
	}

	set(key, val) {
		this[key] = val
		if (['flameHeight', 'decayRate', 'color'].includes(key)) {
			this.initNewGradient()
		}
	}
}

// Matrices of previous flames that are burning out. Survives initCanvas calls.
const dyingMatrices = []
const MAX_DYING_MATRICES = 12

// Used only to convert any CSS color string to RGBA
const colorCtx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
colorCtx.canvas.width = 1
colorCtx.canvas.height = 1
const colorCache = new Map()

function toUint32(color) {
	let value = colorCache.get(color)
	if (value === undefined) {
		colorCtx.clearRect(0, 0, 1, 1)
		colorCtx.fillStyle = color
		colorCtx.fillRect(0, 0, 1, 1)
		const [r, g, b, a] = colorCtx.getImageData(0, 0, 1, 1).data
		// Little-endian ABGR
		value = ((a << 24) | (b << 16) | (g << 8) | r) >>> 0
		colorCache.set(color, value)
	}
	return value
}

// Each matrix gets its own renderer, because buffer size and origin differ per matrix
function createRenderer() {
	const offscreen = document.createElement('canvas')
	const offscreenCtx = offscreen.getContext('2d')
	let imageData = null
	let buffer32 = null
	let rowsAmount = 0
	let colsAmount = 0

	return function render(matrix, ctx, transparentCold) {
		// (Re)create the buffer if the matrix size changed
		if (matrix.length !== rowsAmount || matrix[0].length !== colsAmount) {
			rowsAmount = matrix.length
			colsAmount = matrix[0].length
			offscreen.width = colsAmount
			offscreen.height = rowsAmount
			imageData = offscreenCtx.createImageData(colsAmount, rowsAmount)
			buffer32 = new Uint32Array(imageData.data.buffer)
		}

		// Top-left pixel is always the minimum. Read every frame so position changes are picked up.
		const first = matrix[0][0]
		const originX = first.posX
		const originY = first.posY

		for (let rowIndex = 0; rowIndex < matrix.length; rowIndex++) {
			const row = matrix[rowIndex]
			for (let colIndex = 0; colIndex < row.length; colIndex++) {
				const px = row[colIndex]

				// Update px color
				px.updateColor(matrix)

				// One buffer pixel per matrix pixel
				const x = Math.round((px.posX - originX) / px.width)
				const y = Math.round((px.posY - originY) / px.height)
				const isCold = px.colorIndex >= px.colorGradient.length - 1
				buffer32[y * colsAmount + x] = transparentCold && isCold ? 0 : toUint32(px.currentColor)
			}
		}

		offscreenCtx.putImageData(imageData, 0, 0)
		ctx.drawImage(offscreen, originX, originY, colsAmount * first.width, rowsAmount * first.height)
	}
}

function isBurntOut(matrix) {
	return matrix.every((row) => row.every((px) => px.colorIndex >= px.colorGradient.length - 1))
}

function runGameLoop(canvas, getMatrix, getFlameOptions) {
	const ctx = canvas.getContext('2d')
	ctx.imageSmoothingEnabled = false

	const renderActive = createRenderer()
	let lastTime = 0

	function frame(timestamp) {
		window.gameLoopId = requestAnimationFrame(frame)

		const flameOptions = getFlameOptions()
		const fps = flameOptions.fps || 0
		const interval = fps ? 1000 / fps : 0

		// Throttle frames
		const delta = timestamp - lastTime
		if (delta < interval) return
		lastTime = interval ? timestamp - (delta % interval) : timestamp

		const matrix = getMatrix()

		// Clear once per frame
		ctx.clearRect(0, 0, canvas.width, canvas.height)

		// Dying matrices first, active flame on top
		for (const dying of dyingMatrices) {
			dying.render(dying.matrix, ctx, true)
		}
		renderActive(matrix, ctx, dyingMatrices.length > 0)

		// Remove burnt out matrices
		for (let i = dyingMatrices.length - 1; i >= 0; i--) {
			if (isBurntOut(dyingMatrices[i].matrix)) dyingMatrices.splice(i, 1)
		}

		// border (active matrix only)
		if (flameOptions.showMatrix) {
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

	window.gameLoopId = requestAnimationFrame(frame)
}

function stopGameLoop() {
	if (window.gameLoopId) {
		cancelAnimationFrame(window.gameLoopId)
		window.gameLoopId = null
	}
}

function genMatrix(flame) {
	const matrix = []
	const { pxSize, flamePosX, flamePosY, flameWidth, flameHeight } = flame
	const colsAmount = Math.floor(flameWidth)
	const rowsAmount = Math.floor(flameHeight)

	for (let rowIndex = 0; rowIndex < rowsAmount; rowIndex++) {
		const row = []
		for (let colIndex = 0; colIndex < colsAmount; colIndex++) {
			const pixel = new Pixel({
				flame,
				pxSize,
				posX: pxSize * colIndex + flamePosX,
				posY: pxSize * rowIndex + flamePosY,
				rowIndex,
				colIndex,
				rowsAmount,
				colsAmount
			})

			row.push(pixel)
		}
		matrix.push(row)
	}
	return matrix
}

function initCanvas(matrix, flameOptions) {
	stopGameLoop()

	const canvas = document.getElementById('c')
	const ctx = canvas.getContext('2d')
	ctx.imageSmoothingEnabled = false

	runGameLoop(
		canvas,
		() => matrix,
		() => flameOptions
	)

	return canvas
}

// Call BEFORE generating the new matrix, passing the current (old) matrix
function initDyingSparks(inputKey, oldMatrix) {
	if (!['flameWidth', 'flameHeight', 'flamePosX', 'flamePosY'].includes(inputKey)) return
	if (!oldMatrix?.length) return

	// Freeze the settings the old flame had. The shallow copy keeps the old colorGradient array.
	const frozenFlame = { ...oldMatrix[0][0].flame }

	for (const row of oldMatrix) {
		for (const px of row) {
			px.flame = frozenFlame
			px.isDying = true
		}
	}

	dyingMatrices.push({ matrix: oldMatrix, render: createRenderer() })

	// Drop the oldest if too many are alive at once (for example while dragging a slider)
	while (dyingMatrices.length > MAX_DYING_MATRICES) dyingMatrices.shift()
}

export { Flame, Pixel, DecayCollector, genMatrix, initCanvas, runGameLoop, stopGameLoop, initDyingSparks }
