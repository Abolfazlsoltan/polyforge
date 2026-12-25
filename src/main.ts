import { createViewer } from './viewer/createViewer'

const container = document.getElementById('app')

if (!container) {
  throw new Error('Root container #app not found')
}

createViewer(container)
