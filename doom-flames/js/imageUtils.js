function getUint32Color(hex, colorCache) {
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

function updateMatrixPixelsAndCreateImgBuffer(matrix, imgData) {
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
			buf32[rowOffset + colIndex] = getUint32Color(hexColor, colorCache)
		}
	}
}

function drawImgBufferOnCanvas(matrix, bufferCanvas) {
	// 1. Create a small offscreen canvas at 1/4th resolution (1 cell = 1 pixel)
	const rows = matrix.length
	const cols = matrix[0].length

	bufferCanvas.width = cols
	bufferCanvas.height = rows

	const bufferCtx = bufferCanvas.getContext('2d')
	const imgData = bufferCtx.createImageData(cols, rows)

	const buff32 = updateMatrixPixelsAndCreateImgBuffer(matrix, imgData)

	//Upload the 1x buffer to the small offscreen canvas
	// bufferCtx.putImageData(buff32, 0, 0)
	bufferCtx.putImageData(imgData, 0, 0)

	return bufferCanvas
}

export { getUint32Color, updateMatrixPixelsAndCreateImgBuffer, drawImgBufferOnCanvas }
