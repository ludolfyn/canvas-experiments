import { initModalDrag, setControls, resetControls, initFlameDrag } from './controls.js'
import { Flame, DecayCollector, genMatrix, initCanvas, runGameLoop } from './flames.js'

// --- Flames ---
window.dyingMatrices = []
window.flame = new Flame()
window.matrix = genMatrix(window.flame) // Light fire
const canvas = initCanvas(window.matrix, window.flame) // Burn
initFlameDrag(canvas, genMatrix, initCanvas)

// Decay collector
// window.decay = new DecayCollector(canvas)
// window.decayMatrix = genMatrix(window.decay)
// initCanvas(window.decayMatrix, window.decay) // Burn

// --- App ---
const controls = setControls(window.flame)
const resetBtn = controls.querySelector('#reset-controls')
const controlsInputs = controls.querySelectorAll('input')

initModalDrag(controls)

controlsInputs.forEach((input) => {
	const key = input.dataset.key
	const valueElem = input.closest('.input-wrap').querySelector('label span')

	input.addEventListener('input', (event) => {
		const inputElem = event.currentTarget
		const value = inputElem.type === 'checkbox' ? inputElem.checked : inputElem.value
		const computedValue = isNaN(value) ? value : Number(value)

		window.flame.set(key, computedValue)
		window.matrix = genMatrix(window.flame)
		initCanvas(window.matrix, window.flame)

		if (inputElem.dataset.key === 'flickeringFlame') {
			value ? (window.flame.fps = 10) : (window.flame.fps = 0)
		}

		setControls(window.flame)
	})
	// input.addEventListener('change', (event) => {
	// 	if (['flameWidth', 'flameHeight', 'flamePosX', 'flamePosY'].includes(key)) {
	// 		value ? (window.flame.fps = 10) : (window.flame.fps = 0)
	// 	}
	// 	window.dyingMatrices
	// })
})

resetBtn.addEventListener('click', (event) => {
	resetControls(genMatrix)
})
