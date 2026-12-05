import { FlameSystem } from './flameObjects.js'
import { initModalDrag, setControls, resetControls, initFlameDrag } from './controls.js'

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
		const inputElem = event.currentTarget
		const value = inputElem.type === 'checkbox' ? inputElem.checked : inputElem.value
		const computedValue = isNaN(value) ? value : Number(value)

		flameSystem.set(key, computedValue)

		if (key === 'flickeringFlame') {
			flameSystem.set('fps', value ? 10 : 0)
		}

		setControls(flameSystem)
	})

	// input.addEventListener('input', (event) => {
	// 	const labelAmount = input.closest('.input-wrap').querySelector('label span')
	// 	labelAmount.innerText = input.value
	// })
})
