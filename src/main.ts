import { measurePolyhedron } from './core/measurements/measurePolyhedron'
import {
  getPlatonicSolid,
  PLATONIC_SOLIDS,
  type PlatonicSolidId,
} from './core/polyhedra/platonicSolids'
import { mountAppShell } from './ui/appShell'
import { mountMeasurementsPanel } from './ui/measurementsPanel'
import { mountNetPreview } from './ui/netPreviewPanel'
import { showViewerStartupError } from './ui/viewerStartupError'
import { createViewer } from './viewer/createViewer'

const root = document.getElementById('app')

if (!root) {
  throw new Error('Root container #app not found')
}

function isPlatonicSolidId(value: string): value is PlatonicSolidId {
  return Object.prototype.hasOwnProperty.call(PLATONIC_SOLIDS, value)
}

const initialSolidId: PlatonicSolidId = 'tetrahedron'
const initialSolid = getPlatonicSolid(initialSolidId)
const app = mountAppShell(root)
app.solidSelector.value = initialSolidId

let viewer: ReturnType<typeof createViewer> | null = null
let netPreview: ReturnType<typeof mountNetPreview> | null = null

try {
  viewer = createViewer(app.viewerHost, (faceIndex) => {
    netPreview?.setSelectedFace(faceIndex)
  })
} catch (error) {
  console.error('PolyForge could not initialize its WebGL viewer.', error)
  showViewerStartupError(app)
}

netPreview = mountNetPreview(app.netPreviewHost, initialSolid, (faceIndex) => {
  viewer?.setFaceSelection(faceIndex)
})

if (viewer) {
  const measurementsPanel = mountMeasurementsPanel(
    document.body,
    initialSolid.name,
    measurePolyhedron(initialSolid),
  )

  app.solidSelector.addEventListener('change', () => {
    const selectedId = app.solidSelector.value
    if (!isPlatonicSolidId(selectedId)) return

    const solid = getPlatonicSolid(selectedId)
    const measurements = measurePolyhedron(solid)
    viewer?.setSolid(solid.id)
    netPreview?.setSolid(solid)
    measurementsPanel.update(solid.name, measurements)
  })
}
