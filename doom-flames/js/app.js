import { Utils, FlameOptions, Pixel, FlameSystem } from './flameObjects.js'

const canvas = document.getElementById('c')
const flameSystem = new FlameSystem(canvas, {})
flameSystem.start()

// input.addEventListener('input', (e) => system.set(key, Number(e.target.value)))
