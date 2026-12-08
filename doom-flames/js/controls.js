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

function initFlameDrag(flameSystem) {
	const flame = flameSystem.flame
	const canvas = flameSystem.canvas
	let dragging = false
	let framePending = false
	let pointer = { x: 0, y: 0 }

	const viewportHeight = window.innerHeight

	let rect = canvas.getBoundingClientRect()
	let canvasPosX = rect.left
	let canvasPosY = rect.top
	let flameHalfX = (flame.width * flame.pxSize) / 2

	canvas.addEventListener('mousedown', (e) => {
		const clickedOnFlameX =
			e.clientX - canvasPosX >= flame.posX && e.clientX - canvasPosX <= flame.posX + flame.width * flame.pxSize
		const mouseY = viewportHeight - e.clientY - canvasPosY
		const clickedOnFlameY = mouseY >= flame.posY && mouseY <= flame.posY + flame.height * flame.pxSize

		if (!clickedOnFlameX || !clickedOnFlameY) return

		rect = canvas.getBoundingClientRect()
		canvasPosX = rect.left
		canvasPosY = rect.top
		flameHalfX = (flame.width * flame.pxSize) / 2

		dragging = true
		canvas.classList.add('dragging')
	})

	function applyDrag() {
		framePending = false
		if (!dragging) return

		const newPosX = Math.round(pointer.x - canvasPosX - flameHalfX)
		const newPosY = Math.round(viewportHeight - pointer.y - canvasPosY - 20)

		// Nothing to do if the flame did not move
		if (newPosX === flame.posX && newPosY === flame.posY) return

		// Old matrix becomes a dying matrix before it is replaced
		// initDyingSparks('posX', window.matrix)

		flameSystem.set('posX', newPosX)
		flameSystem.set('posY', newPosY)

		setControls(flameSystem)
	}

	document.addEventListener('mousemove', (e) => {
		if (!dragging) return

		pointer = { x: e.clientX, y: e.clientY }

		// At most one new matrix per animation frame
		if (framePending) return
		framePending = true
		requestAnimationFrame(applyDrag)
	})

	document.addEventListener('mouseup', () => {
		dragging = false
		canvas.classList.remove('dragging')
	})
}

function setControls(flameSystem) {
	const { canvas, flame, sparksCollector } = flameSystem
	const controls = document.querySelector('.controls')
	const inputBlocks = controls.querySelectorAll('.input-wrap')

	inputBlocks.forEach((block) => {
		const labelAmount = block.querySelector('label span')
		const input = block.querySelector('input')
		const dataKey = input.dataset.key
		let dataSource = dataKey === 'maxOperations' ? sparksCollector : flame

		labelAmount.innerText = dataSource[dataKey]

		if (input.type === 'checkbox') {
			if (dataKey === 'blendMode') {
				const val = dataSource[dataKey] === 'screen' ? true : false
				input.checked = val
			} else {
				input.checked = dataSource[dataKey] ? true : false
			}
		} else {
			input.value = dataSource[dataKey]
		}

		if (dataKey === 'width') {
			input.setAttribute('max', (canvas.width - flame.posX) / flame.pxSize)
		}
		if (dataKey === 'height') {
			input.setAttribute('max', (canvas.height - flame.posY) / flame.pxSize)
		}
		if (dataKey === 'posX') {
			input.setAttribute('max', canvas.width - flame.width * flame.pxSize)
		}
		if (dataKey === 'posY') {
			input.setAttribute('max', canvas.height - flame.height * flame.pxSize)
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

function updateFlameSystem(flameSystem, key, event) {
	const inputElem = event.currentTarget
	const value = inputElem.type === 'checkbox' ? inputElem.checked : inputElem.value
	let computedValue = typeof value === 'boolean' || isNaN(Number(value)) ? value : Number(value)

	if (key === 'flickeringFlame') {
		flameSystem.set('fps', value ? 10 : 0)
	}

	if (key === 'blendMode') {
		computedValue = computedValue ? 'screen' : 'opaque'
	}

	flameSystem.set(key, computedValue)
}

export { initModalDrag, setControls, resetControls, initFlameDrag, updateFlameSystem }
