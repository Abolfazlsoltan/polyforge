import { measurePolyhedron } from './core/measurements/measurePolyhedron'
import {
  getPlatonicSolid,
  PLATONIC_SOLIDS,
  type PlatonicSolidId,
} from './core/polyhedra/platonicSolids'
import { mountAppShell } from './ui/appShell'
import { mountMeasurementsPanel } from './ui/measurementsPanel'
import { mountDrawing2DWorkspace } from './ui/drawing2d/drawing2dWorkspace'
import { mountGeometry3DWorkspace } from './ui/drawing3d/geometry3dWorkspace'
import { createGeometry3DViewer } from './viewer/createGeometry3DViewer'
import { showViewerStartupError } from './ui/viewerStartupError'
import { createViewer } from './viewer/createViewer'
import { mountNetPreviewWorkspace } from './ui/netPreview/netPreviewWorkspace'
import { ensureNetPreviewStyles } from './ui/netPreview/netPreviewStyles'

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

ensureNetPreviewStyles()
const netPreview = mountNetPreviewWorkspace(
  app.netPreviewHost,
  initialSolid,
  (faceIndex) => {
    if (faceIndex !== null) {
      app.footerStatus.textContent = `Selected face ${faceIndex + 1}`
    }
  },
)

const drawingWorkspace = mountDrawing2DWorkspace(
  app.drawingHost,
  (message) => {
    app.footerStatus.textContent = message
  },
)

const geometry3DWorkspace = mountGeometry3DWorkspace(
  app.geometry3DHost,
  (message) => {
    if (app.footerStatus) app.footerStatus.textContent = message
  },
)

let geometry3DViewer: ReturnType<typeof createGeometry3DViewer> | null = null
try {
  geometry3DViewer = createGeometry3DViewer(
    geometry3DWorkspace.sceneHost,
    (objectId) => geometry3DWorkspace.select(objectId),
  )
  geometry3DWorkspace.connectViewer(geometry3DViewer)
} catch (error) {
  const detail = error instanceof Error ? error.message : 'WebGL initialization failed'
  geometry3DWorkspace.showError('The 3D scene could not start: ' + detail)
}

let viewer: ReturnType<typeof createViewer> | null = null
let measurementsPanel: ReturnType<typeof mountMeasurementsPanel> | null = null

try {
  viewer = createViewer(app.viewerHost)
} catch (error) {
  console.error('PolyForge could not initialize its WebGL viewer.', error)
  showViewerStartupError(app)
}

if (viewer) {
  const panel = mountMeasurementsPanel(
    document.body,
    initialSolid.name,
    measurePolyhedron(initialSolid),
  )
  measurementsPanel = panel

  app.solidSelector.addEventListener('change', () => {
    const selectedId = app.solidSelector.value
    if (!isPlatonicSolidId(selectedId)) return

    const solid = getPlatonicSolid(selectedId)
    const measurements = measurePolyhedron(solid)
    viewer?.setSolid(solid.id)
    panel.update(solid.name, measurements)
    netPreview.setSolid(solid)
  })
}

app.onWorkspaceChange((mode) => {
  const isDrawing2D = mode === '2d'
  drawingWorkspace.setActive(isDrawing2D)
  geometry3DWorkspace.setActive(mode === 'geometry3d')
  geometry3DViewer?.setActive(mode === 'geometry3d')
  viewer?.setActive(mode === 'polyhedra')
  measurementsPanel?.setVisible(mode === 'polyhedra')
  netPreview.setActive(mode === 'polyhedra')
  if (isDrawing2D) app.footerStatus.textContent = drawingWorkspace.getStatus()
  else if (mode === 'geometry3d') app.footerStatus.textContent = geometry3DWorkspace.getStatus()
})
