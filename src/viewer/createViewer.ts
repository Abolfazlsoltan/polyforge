import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import {
  getPlatonicSolid,
  type PlatonicSolidId,
  type PolyhedronDefinition,
} from '../core/polyhedra/platonicSolids'
import { createPolyhedronGeometry } from './createPolyhedronGeometry'
import { createTriangleToFaceMap, createUniqueEdges, type SelectionEdge } from './selectionMapping'

type SelectionKind = 'face' | 'edge' | 'vertex'

interface ElementSelection {
  readonly kind: SelectionKind
  readonly index: number
}

export interface PolyhedronViewerController {
  setSolid(solidId: PlatonicSolidId): void
  setFaceSelection(faceIndex: number | null): void
}

function sameSelection(
  first: ElementSelection | null,
  second: ElementSelection | null,
): boolean {
  return first?.kind === second?.kind && first?.index === second?.index
}

function disposeObjectResources(object: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>()
  const materials = new Set<THREE.Material>()

  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh) && !(child instanceof THREE.Line)) return
    geometries.add(child.geometry)

    const assigned = Array.isArray(child.material) ? child.material : [child.material]
    assigned.forEach((material) => materials.add(material))
  })

  geometries.forEach((geometry) => geometry.dispose())
  materials.forEach((material) => material.dispose())
}

function disposeVisual(object: THREE.Object3D | null): void {
  if (object) disposeObjectResources(object)
}

function selectionLabel(selection: ElementSelection): string {
  const name = selection.kind[0].toUpperCase() + selection.kind.slice(1)
  return name + ' ' + String(selection.index + 1)
}

/**
 * Creates the interactive viewer and exposes a small controller for switching
 * between canonical solids. Camera and controls survive model changes.
 */
export function createViewer(
  container: HTMLElement,
  onFaceSelectionChange?: (faceIndex: number | null) => void,
): PolyhedronViewerController {
  const initialWidth = Math.max(container.clientWidth, 1)
  const initialHeight = Math.max(container.clientHeight, 1)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x0b0f14)

  const camera = new THREE.PerspectiveCamera(50, initialWidth / initialHeight, 0.1, 100)
  camera.position.set(2.5, 2.0, 3.5)

  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(initialWidth, initialHeight)
  renderer.domElement.tabIndex = 0
  renderer.domElement.setAttribute('aria-label', 'Interactive Platonic solid viewer')
  renderer.domElement.style.cursor = 'grab'
  renderer.domElement.style.touchAction = 'none'
  container.appendChild(renderer.domElement)

  if (window.getComputedStyle(container).position === 'static') {
    container.style.position = 'relative'
  }

  const status = document.createElement('div')
  status.setAttribute('role', 'status')
  status.setAttribute('aria-live', 'polite')
  Object.assign(status.style, {
    position: 'absolute',
    left: '12px',
    bottom: '12px',
    zIndex: '2',
    maxWidth: 'calc(100% - 24px)',
    padding: '8px 11px',
    border: '1px solid rgba(148, 163, 184, 0.22)',
    borderRadius: '9px',
    background: 'rgba(11, 15, 20, 0.84)',
    color: '#cbd5e1',
    font: '12px/1.45 system-ui, sans-serif',
    pointerEvents: 'none',
    backdropFilter: 'blur(8px)',
  })
  container.appendChild(status)

  scene.add(new THREE.AmbientLight(0xffffff, 0.55))
  const key = new THREE.DirectionalLight(0xffffff, 1.1)
  key.position.set(5, 8, 5)
  scene.add(key)

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.target.set(0, 0, 0)

  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()

  let activeSolid: PolyhedronDefinition = getPlatonicSolid('tetrahedron')
  let modelGroup = new THREE.Group()
  let mesh!: THREE.Mesh
  let triangleToFace: number[] = []
  let uniqueEdges: SelectionEdge[] = []
  let vertexPickers: THREE.Mesh[] = []
  let edgePickers: THREE.Mesh[] = []
  let hovered: ElementSelection | null = null
  let selected: ElementSelection | null = null
  let hoverVisual: THREE.Object3D | null = null
  let selectedVisual: THREE.Object3D | null = null
  let pointerDown: { x: number; y: number } | null = null
  let notifyingFaceSelection = false
  scene.add(modelGroup)

  function notifyFaceSelection(): void {
    if (notifyingFaceSelection) return
    notifyingFaceSelection = true
    try {
      onFaceSelectionChange?.(selected?.kind === 'face' ? selected.index : null)
    } finally {
      notifyingFaceSelection = false
    }
  }

  function createSelectionVisual(
    selection: ElementSelection,
    color: number,
  ): THREE.Object3D | null {
    const highlightMaterial = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: selection.kind === 'face' ? 0.48 : 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })

    if (selection.kind === 'face') {
      const face = activeSolid.faces[selection.index]
      if (!face) {
        highlightMaterial.dispose()
        return null
      }

      const positions = new Float32Array(face.length * 3)
      face.forEach((vertexIndex, index) => {
        const [x, y, z] = activeSolid.vertices[vertexIndex]
        const offset = index * 3
        positions[offset] = x
        positions[offset + 1] = y
        positions[offset + 2] = z
      })

      const indices: number[] = []
      for (let index = 1; index < face.length - 1; index += 1) {
        indices.push(0, index, index + 1)
      }

      const faceGeometry = new THREE.BufferGeometry()
      faceGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      faceGeometry.setIndex(indices)
      faceGeometry.computeVertexNormals()

      const highlight = new THREE.Mesh(faceGeometry, highlightMaterial)
      highlight.renderOrder = 2
      return highlight
    }

    if (selection.kind === 'edge') {
      const pair = uniqueEdges[selection.index]
      if (!pair) {
        highlightMaterial.dispose()
        return null
      }

      const first = new THREE.Vector3(...activeSolid.vertices[pair[0]])
      const second = new THREE.Vector3(...activeSolid.vertices[pair[1]])
      const direction = new THREE.Vector3().subVectors(second, first)
      const highlight = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, direction.length(), 12, 1),
        highlightMaterial,
      )
      highlight.position.copy(first).add(second).multiplyScalar(0.5)
      highlight.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize())
      highlight.renderOrder = 2
      return highlight
    }

    const vertex = activeSolid.vertices[selection.index]
    if (!vertex) {
      highlightMaterial.dispose()
      return null
    }

    const highlight = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 16, 12),
      highlightMaterial,
    )
    highlight.position.set(...vertex)
    highlight.renderOrder = 2
    return highlight
  }

  function removeVisual(visual: THREE.Object3D | null): null {
    if (!visual) return null
    modelGroup.remove(visual)
    disposeVisual(visual)
    return null
  }

  function updateStatus(): void {
    if (hovered) {
      status.textContent =
        activeSolid.name + ' · Hover: ' + selectionLabel(hovered) +
        (selected ? ' · Selected: ' + selectionLabel(selected) : '') +
        ' · Esc clears'
    } else if (selected) {
      status.textContent = activeSolid.name + ' · Selected: ' + selectionLabel(selected) + ' · Esc clears'
    } else {
      status.textContent = activeSolid.name + ' · Click a face, edge or vertex · Esc clears selection'
    }
  }

  function setHover(next: ElementSelection | null): void {
    if (sameSelection(hovered, next)) return

    hovered = next
    hoverVisual = removeVisual(hoverVisual)
    if (hovered && !sameSelection(hovered, selected)) {
      hoverVisual = createSelectionVisual(hovered, 0x67e8f9)
      if (hoverVisual) modelGroup.add(hoverVisual)
    }

    renderer.domElement.style.cursor = hovered ? 'pointer' : 'grab'
    updateStatus()
  }

  function setSelection(next: ElementSelection | null): void {
    const changed = !sameSelection(selected, next)
    selected = next
    selectedVisual = removeVisual(selectedVisual)
    hoverVisual = removeVisual(hoverVisual)

    if (selected) {
      selectedVisual = createSelectionVisual(selected, 0xfbbf24)
      if (selectedVisual) modelGroup.add(selectedVisual)
    }
    if (hovered && !sameSelection(hovered, selected)) {
      hoverVisual = createSelectionVisual(hovered, 0x67e8f9)
      if (hoverVisual) modelGroup.add(hoverVisual)
    }

    updateStatus()
    if (changed) notifyFaceSelection()
  }

  function buildActiveSolid(): void {
    renderer.domElement.setAttribute(
      'aria-label',
      'Interactive ' + activeSolid.name + '. Hover and click a face, edge, or vertex. Press Escape to clear selection.',
    )
    triangleToFace = createTriangleToFaceMap(activeSolid.faces)
    uniqueEdges = createUniqueEdges(activeSolid.faces)
    vertexPickers = []
    edgePickers = []

    const geometry = createPolyhedronGeometry(activeSolid)
    const material = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      metalness: 0.15,
      roughness: 0.35,
      flatShading: true,
    })
    mesh = new THREE.Mesh(geometry, material)
    mesh.name = 'canonical-polyhedron'
    modelGroup.add(mesh)

    const visibleEdges = new THREE.EdgesGeometry(geometry)
    const edgeLines = new THREE.LineSegments(
      visibleEdges,
      new THREE.LineBasicMaterial({ color: 0xe8eef4, transparent: true, opacity: 0.7 }),
    )
    mesh.add(edgeLines)

    const invisiblePickMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      colorWrite: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
    const vertexPickerGeometry = new THREE.SphereGeometry(0.11, 10, 8)

    activeSolid.vertices.forEach(([x, y, z], vertexIndex) => {
      const picker = new THREE.Mesh(vertexPickerGeometry, invisiblePickMaterial)
      picker.position.set(x, y, z)
      picker.userData.vertexIndex = vertexIndex
      vertexPickers.push(picker)
      modelGroup.add(picker)
    })

    uniqueEdges.forEach(([start, end], edgeIndex) => {
      const first = new THREE.Vector3(...activeSolid.vertices[start])
      const second = new THREE.Vector3(...activeSolid.vertices[end])
      const direction = new THREE.Vector3().subVectors(second, first)
      const picker = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, direction.length(), 8, 1),
        invisiblePickMaterial,
      )
      picker.position.copy(first).add(second).multiplyScalar(0.5)
      picker.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize())
      picker.userData.edgeIndex = edgeIndex
      edgePickers.push(picker)
      modelGroup.add(picker)
    })
  }

  function pick(clientX: number, clientY: number): ElementSelection | null {
    const bounds = renderer.domElement.getBoundingClientRect()
    if (bounds.width === 0 || bounds.height === 0) return null

    pointer.set(
      ((clientX - bounds.left) / bounds.width) * 2 - 1,
      -((clientY - bounds.top) / bounds.height) * 2 + 1,
    )
    raycaster.setFromCamera(pointer, camera)

    const candidates: { selection: ElementSelection; distance: number }[] = []

    const vertexHit = raycaster.intersectObjects(vertexPickers, false)[0]
    if (vertexHit) {
      candidates.push({
        selection: { kind: 'vertex', index: vertexHit.object.userData.vertexIndex as number },
        distance: vertexHit.distance,
      })
    }

    const edgeHit = raycaster.intersectObjects(edgePickers, false)[0]
    if (edgeHit) {
      candidates.push({
        selection: { kind: 'edge', index: edgeHit.object.userData.edgeIndex as number },
        distance: edgeHit.distance,
      })
    }

    const faceHit = raycaster.intersectObject(mesh, false).find(
      (hit) =>
        hit.faceIndex !== undefined &&
        hit.faceIndex !== null &&
        triangleToFace[hit.faceIndex] !== undefined,
    )
    if (faceHit && faceHit.faceIndex !== undefined && faceHit.faceIndex !== null) {
      candidates.push({
        selection: { kind: 'face', index: triangleToFace[faceHit.faceIndex] },
        distance: faceHit.distance,
      })
    }

    candidates.sort((first, second) => first.distance - second.distance)
    return candidates[0]?.selection ?? null
  }

  function setSolid(solidId: PlatonicSolidId): void {
    if (activeSolid.id === solidId) return

    scene.remove(modelGroup)
    disposeObjectResources(modelGroup)
    modelGroup = new THREE.Group()
    scene.add(modelGroup)

    activeSolid = getPlatonicSolid(solidId)
    hovered = null
    selected = null
    hoverVisual = null
    selectedVisual = null
    pointerDown = null
    notifyFaceSelection()
    renderer.domElement.style.cursor = 'grab'
    renderer.domElement.setAttribute(
      'aria-label',
      'Interactive ' + activeSolid.name + '. Hover and click a face, edge, or vertex. Press Escape to clear selection.',
    )

    buildActiveSolid()
    updateStatus()
  }

  function setFaceSelection(faceIndex: number | null): void {
    if (faceIndex === null) {
      setSelection(null)
      return
    }
    if (!Number.isInteger(faceIndex) || faceIndex < 0 || faceIndex >= activeSolid.faces.length) return
    setSelection({ kind: 'face', index: faceIndex })
  }

  buildActiveSolid()
  updateStatus()

  renderer.domElement.addEventListener('pointermove', (event) => {
    setHover(pick(event.clientX, event.clientY))
  })

  renderer.domElement.addEventListener('pointerdown', (event) => {
    pointerDown = { x: event.clientX, y: event.clientY }
  })

  renderer.domElement.addEventListener('pointerup', (event) => {
    if (!pointerDown) return
    const moved = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y)
    pointerDown = null
    if (moved > 5) return
    setSelection(pick(event.clientX, event.clientY))
  })

  renderer.domElement.addEventListener('pointercancel', () => {
    pointerDown = null
  })

  renderer.domElement.addEventListener('pointerleave', () => {
    pointerDown = null
    setHover(null)
  })

  renderer.domElement.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      setSelection(null)
      setHover(null)
    }
  })

  function onResize(): void {
    const width = Math.max(container.clientWidth, 1)
    const height = Math.max(container.clientHeight, 1)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setSize(width, height)
  }

  window.addEventListener('resize', onResize)

  function animate(): void {
    requestAnimationFrame(animate)
    controls.update()
    renderer.render(scene, camera)
  }

  animate()

  return { setSolid, setFaceSelection }
}
