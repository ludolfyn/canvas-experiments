function initModalDrag(modal) {
	let dragging = false,
		offsetX = 0,
		offsetY = 0

	modal.addEventListener('mousedown', (e) => {
		if (e.target.closest('input, textarea, select, button')) return

		const rect = modal.getBoundingClientRect()

		// Convert to explicit position and remove centering transform
		modal.style.left = rect.left + 'px'
		modal.style.top = rect.top + 'px'
		modal.style.transform = 'none'

		offsetX = e.clientX - rect.left
		offsetY = e.clientY - rect.top
		dragging = true
		modal.classList.add('dragging')
	})

	document.addEventListener('mousemove', (e) => {
		if (!dragging) return
		modal.style.left = e.clientX - offsetX + 'px'
		modal.style.top = e.clientY - offsetY + 'px'
	})

	document.addEventListener('mouseup', () => {
		dragging = false
		modal.classList.remove('dragging')
	})
}

// function initFlameDrag(canvas, genMatrix, initCanvas) {
// 	const flame = window.flame
// 	let dragging = false
// 	let framePending = false
// 	let pointer = { x: 0, y: 0 }

// 	const viewportHeight = window.innerHeight

// 	let rect = canvas.getBoundingClientRect()
// 	let canvasPosX = rect.left
// 	let canvasPosY = rect.top
// 	let flameHalfX = (flame.flameWidth * flame.pxSize) / 2

// 	canvas.addEventListener('mousedown', (e) => {
// 		const clickedOnFlameX =
// 			e.clientX - canvasPosX >= flame.flamePosX &&
// 			e.clientX - canvasPosX <= flame.flamePosX + flame.flameWidth * flame.pxSize
// 		const mouseY = viewportHeight - e.clientY - canvasPosY
// 		const clickedOnFlameY =
// 			mouseY >= flame.flamePosY && mouseY <= flame.flamePosY + flame.flameHeight * flame.pxSize

// 		if (!clickedOnFlameX || !clickedOnFlameY) return

// 		rect = canvas.getBoundingClientRect()
// 		canvasPosX = rect.left
// 		canvasPosY = rect.top
// 		flameHalfX = (flame.flameWidth * flame.pxSize) / 2

// 		dragging = true
// 		canvas.classList.add('dragging')
// 	})

// 	function applyDrag() {
// 		framePending = false
// 		if (!dragging) return

// 		const newPosX = Math.round(pointer.x - canvasPosX - flameHalfX)
// 		const newPosY = Math.round(viewportHeight - pointer.y - canvasPosY - 20)

// 		// Nothing to do if the flame did not move
// 		if (newPosX === flame.flamePosX && newPosY === flame.flamePosY) return

// 		// Old matrix becomes a dying matrix before it is replaced
// 		initDyingSparks('flamePosX', window.matrix)

// 		flame.flamePosX = newPosX
// 		flame.flamePosY = newPosY
// 		flame.updateEdges()

// 		window.matrix = genMatrix(flame)
// 		initCanvas(window.matrix, flame)
// 		setControls(flame)
// 	}

// 	document.addEventListener('mousemove', (e) => {
// 		if (!dragging) return

// 		pointer = { x: e.clientX, y: e.clientY }

// 		// At most one new matrix per animation frame
// 		if (framePending) return
// 		framePending = true
// 		requestAnimationFrame(applyDrag)
// 	})

// 	document.addEventListener('mouseup', () => {
// 		dragging = false
// 		canvas.classList.remove('dragging')
// 	})
// }

function setControls(flameSystem) {
	const flame = flameSystem.flame
	const canvas = flameSystem.canvas
	const controls = document.querySelector('.controls')
	const inputBlocks = controls.querySelectorAll('.input-wrap')

	inputBlocks.forEach((block) => {
		const labelAmount = block.querySelector('label span')
		const input = block.querySelector('input')
		const dataKey = input.dataset.key

		labelAmount.innerText = flame[dataKey]

		if (input.type === 'checkbox') {
			input.checked = flame[dataKey]
		} else {
			input.value = flame[dataKey]
		}

		if (dataKey === 'flameWidth') {
			input.setAttribute('max', (canvas.width - flame.flamePosX) / flame.pxSize)
		}
		if (dataKey === 'flameHeight') {
			input.setAttribute('max', (canvas.height - flame.flamePosY) / flame.pxSize)
		}
		if (dataKey === 'flamePosX') {
			input.setAttribute('max', canvas.width - flame.flameWidth * flame.pxSize)
		}
		if (dataKey === 'flamePosY') {
			input.setAttribute('max', canvas.height - flame.flameHeight * flame.pxSize)
		}
		if (dataKey === 'taperSize') {
			input.setAttribute('max', flame.taperSizeMax)
		}
	})

	return controls
}

function resetControls() {
	// window.flame = {
	// 	pxSize: 4,
	// 	rowsAmount: 128,
	// 	colsAmount: 256,
	// 	startPos: 0,
	// 	fps: 0,
	// 	windSpeed: 2,
	// 	color: '#ffa500'
	// }
	// window.matrix = genMatrix(window.flame)
	window.location.reload()
}

export { initModalDrag, setControls, resetControls }
