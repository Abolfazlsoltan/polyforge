import { measurePolyhedron } from './core/measurements/measurePolyhedron'
import { getPlatonicSolid } from './core/polyhedra/platonicSolids'
import { mountAppShell } from './ui/appShell'
import { mountMeasurementsPanel } from './ui/measurementsPanel'
import { createViewer } from './viewer/createViewer'

const root = document.getElementById('app')

if (!root) {
  throw new Error('Root container #app not found')
}

const solid = getPlatonicSolid('tetrahedron')
const app = mountAppShell(root)

createViewer(app.viewerHost)
mountMeasurementsPanel(document.body, solid.name, measurePolyhedron(solid))
