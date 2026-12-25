import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { getPlatonicSolid } from '../core/polyhedra/platonicSolids'
import { createPolyhedronGeometry } from './createPolyhedronGeometry'

type ElementSelection =
  | { type: 'face'; index: number }
  | { type: 'edge'; index: number }
  | { type: 'vertex'; index: number }

/**
 * Creates the 3D viewer with pointer selection for canonical polyhedron elements.
 * Geometry remains renderer-independent in core; picking and highlighting live here.
 */
export function createViewer(container: HTMLElement): void {
  const width = Math.max(container.clientWidth, 1)
  const height = Math.max(container.clientHeight, 1)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x0b0f14)

  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100)
  camera.position.set(2.5, 2.0, 3.5)

  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(width, height)
  renderer.domElement.tabIndex = 0
  renderer.domElement.setAttribute(
    'aria-label',
    '3D polyhedron viewer. Click a face, edge, or vertex to select it. Press Escape or click empty space to clear selection.',
  )
  container.appendChild(renderer.domElement)

  const ambient = new THREE.AmbientLight(0xffffff, 0.55)
  scene.add(ambient)

  const key = new THREE.DirectionalLight(0xffffff, 1.1)
  key.position.set(5, 8, 5)
  scene.add(key)

  const polyhedron = getPlatonicSolid('tetrahedron')
  const geometry = createPolyhedronGeometry(polyhedron)
  const material = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    metalness: 0.15,
    roughness: 0.35,
    flatShading: true,
  })
  const mesh = new THREE.Mesh(geometry, material)
  scene.add(mesh)

  const edges = new THREE.EdgesGeometry(geometry)
  const edgeLines = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: 0xe8eef4, transparent: true, opacity: 0.7 }),
  )
  mesh.add(edgeLines)

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.target.set(0, 0, 0)

  const raycaster = new THREE.Raycaster()
  raycaster.params.Line = { threshold: 0.1 }
  const pointer = new THREE.Vector2()
  const triangleToFace: number[] = []
  polyhedron.faces.forEach((face, faceIndex) => {
    for (let triangle = 0; triangle < face.length - 2; triangle += 1) {
      triangleToFace.push(faceIndex)
    }
  })

  const vertexPickers = polyhedron.vertices.map(([x, y, z], index) => {
    const picker = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 10, 8),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    )
    picker.position.set(x, y, z)
    picker.userData.selection = { type: 'vertex', index } satisfies ElementSelection
    scene.add(picker)
    return picker
  })

  const edgePairs = new Map<string, [number, number]>()
  for (const face of polyhedron.faces) {
    for (let index = 0; index < face.length; index += 1) {
      const a = face[index]
      const b = face[(index + 1) % face.length]
      const key = a < b ? `${a}:${b}` : `${b}:${a}`
      if (!edgePairs.has(key)) edgePairs.set(key, [Math.min(a, b), Math.max(a, b)])
    }
  }

  const edgePickers = Array.from(edgePairs.values()).map(([a, b], index) => {
    const start = new THREE.Vector3(...polyhedron.vertices[a])
    const end = new THREE.Vector3(...polyhedron.vertices[b])
    const picker = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([start, end]),
      new THREE.LineBasicMaterial({ transparent: true, opacity: 0 }),
    )
    picker.userData.selection = { type: 'edge', index } satisfies ElementSelection
    scene.add(picker)
    return picker
  })

  const selectedLayer = new THREE.Group()
  const hoveredLayer = new THREE.Group()
  scene.add(selectedLayer, hoveredLayer)

  function clearLayer(layer: THREE.Group): void {
    for (const child of [...layer.children]) {
      layer.remove(child)
      if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
        child.geometry.dispose()
        const materials = Array.isArray(child.material) ? child.material : [child.material]
        materials.forEach((item) => item.dispose())
      }
    }
  }

  function drawHighlight(layer: THREE.Group, selection: ElementSelection | null, color: number): void {
    clearLayer(layer)
    if (!selection) return

    if (selection.type === 'face') {
      const face = polyhedron.faces[selection.index]
      if (!face) return
      const positions: number[] = []
      const indices: number[] = []
      face.forEach((vertexIndex, index) => {
        positions.push(...polyhedron.vertices[vertexIndex])
        if (index >= 2) indices.push(0, index - 1, index)
      })
      const highlightGeometry = new THREE.BufferGeometry()
      highlightGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
      highlightGeometry.setIndex(indices)
      highlightGeometry.computeVertexNormals()
      const highlight = new THREE.Mesh(
        highlightGeometry,
        new THREE.MeshBasicMaterial({
          color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        }),
      )
      highlight.renderOrder = 2
      layer.add(highlight)
      return
    }

    if (selection.type === 'edge') {
      const pair = Array.from(edgePairs.values())[selection.index]
      if (!pair) return
      const highlight = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(...polyhedron.vertices[pair[0]]),
          new THREE.Vector3(...polyhedron.vertices[pair[1]]),
        ]),
        new THREE.LineBasicMaterial({ color, linewidth: 4 }),
      )
      highlight.renderOrder = 3
      layer.add(highlight)
      return
    }

    const vertex = polyhedron.vertices[selection.index]
    if (!vertex) return
    const highlight = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 16, 12),
      new THREE.MeshBasicMaterial({ color }),
    )
    highlight.position.set(...vertex)
    highlight.renderOrder = 4
    layer.add(highlight)
  }

  let selected: ElementSelection | null = null
  let hovered: ElementSelection | null = null

  function refreshHighlights(): void {
    drawHighlight(selectedLayer, selected, 0xf97316)
    drawHighlight(hoveredLayer, hovered, 0xfacc15)
  }

  function updatePointer(event: PointerEvent): void {
    const bounds = renderer.domElement.getBoundingClientRect()
    pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1
    pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1
    raycaster.setFromCamera(pointer, camera)
  }

  function pickElement(): ElementSelection | null {
    const hits = [
      ...raycaster.intersectObjects(vertexPickers, false),
      ...raycaster.intersectObjects(edgePickers, false),
      ...raycaster.intersectObject(mesh, false),
    ].sort((a, b) => a.distance - b.distance)
    const nearest = hits[0]
    if (!nearest) return null

    const selection = nearest.object.userData.selection as ElementSelection | undefined
    if (selection) return selection

    if (nearest.faceIndex !== undefined) {
      const faceIndex = triangleToFace[nearest.faceIndex]
      if (faceIndex !== undefined) return { type: 'face', index: faceIndex }
    }
    return null
  }

  let pointerDown: { x: number; y: number } | null = null
  renderer.domElement.addEventListener('pointerdown', (event) => {
    pointerDown = { x: event.clientX, y: event.clientY }
  })

  renderer.domElement.addEventListener('pointermove', (event) => {
    updatePointer(event)
    const next = pickElement()
    if (
      next?.type !== hovered?.type ||
      next?.index !== hovered?.index
    ) {
      hovered = next
      refreshHighlights()
    }
  })

  renderer.domElement.addEventListener('pointerup', (event) => {
    if (!pointerDown) return
    const moved = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y)
    pointerDown = null
    if (moved > 5) return

    updatePointer(event)
    selected = pickElement()
    renderer.domElement.focus()
    refreshHighlights()
  })

  renderer.domElement.addEventListener('pointerleave', () => {
    hovered = null
    pointerDown = null
    refreshHighlights()
  })

  renderer.domElement.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      selected = null
      refreshHighlights()
    }
  })

  function onResize(): void {
    const w = Math.max(container.clientWidth, 1)
    const h = Math.max(container.clientHeight, 1)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
  }

  window.addEventListener('resize', onResize)

  function animate(): void {
    requestAnimationFrame(animate)
    controls.update()
    renderer.render(scene, camera)
  }

  animate()
}
