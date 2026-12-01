import { initModalDrag, setControls, resetControls, initFlameDrag } from './controls.js'
import { Flame, DecayCollector, genMatrix, initCanvas, runGameLoop, initDyingSparks } from './flames.js?v=2.0.0'

// --- Flames ---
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

const geometryKeys = ['flameWidth', 'flameHeight', 'flamePosX', 'flamePosY']

initModalDrag(controls)

controlsInputs.forEach((input) => {
	const key = input.dataset.key

	input.addEventListener('input', (event) => {
		const inputElem = event.currentTarget
		const value = inputElem.type === 'checkbox' ? inputElem.checked : inputElem.value
		const computedValue = isNaN(value) ? value : Number(value)

		if (geometryKeys.includes(key)) {
			// Old matrix must be passed in before it is replaced
			initDyingSparks(key, window.matrix)
			window.flame.set(key, computedValue)
			window.matrix = genMatrix(window.flame)
			initCanvas(window.matrix, window.flame)
		} else {
			// Existing pixels read the live settings through the flame reference
			window.flame.set(key, computedValue)
		}

		if (key === 'flickeringFlame') {
			window.flame.fps = value ? 10 : 0
		}

		setControls(window.flame)
	})
})

resetBtn.addEventListener('click', (event) => {
	resetControls()
})
