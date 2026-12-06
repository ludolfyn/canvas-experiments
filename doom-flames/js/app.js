import { FlameSystem } from './flameObjects.js'
import { initModalDrag, setControls, resetControls, initFlameDrag, updateFlameSystem } from './controls.js'

// Flame
const canvas = document.getElementById('c')
const flameSystem = new FlameSystem(canvas, {})
flameSystem.start()

// UI
const controls = setControls(flameSystem)
initModalDrag(controls)
initFlameDrag(flameSystem)

// Reset flame settings
const resetBtn = controls.querySelector('#reset-controls')
resetBtn.addEventListener('click', (event) => {
	resetControls()
})

// Update flame on input
const controlsInputs = controls.querySelectorAll('input')
controlsInputs.forEach((input) => {
	const key = input.dataset.key

	input.addEventListener('input', (event) => {
		updateFlameSystem(flameSystem, key, event)
		setControls(flameSystem)
	})
})
