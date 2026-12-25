import { measurePolyhedron } from './core/measurements/measurePolyhedron'
import { getPlatonicSolid } from './core/polyhedra/platonicSolids'
import { mountMeasurementsPanel } from './ui/measurementsPanel'
import { createViewer } from './viewer/createViewer'

const container = document.getElementById('app')

if (!container) {
  throw new Error('Root container #app not found')
}

const solid = getPlatonicSolid('tetrahedron')

createViewer(container)
mountMeasurementsPanel(document.body, solid.name, measurePolyhedron(solid))
