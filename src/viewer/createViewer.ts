import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { getPlatonicSolid } from '../core/polyhedra/platonicSolids'
import { createPolyhedronGeometry } from './createPolyhedronGeometry'

/**
 * Creates the initial 3D viewer.
 * Geometry is sourced from the renderer-independent core definitions.
 */
export function createViewer(container: HTMLElement): void {
  const width = container.clientWidth
  const height = container.clientHeight

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x0b0f14)

  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100)
  camera.position.set(2.5, 2.0, 3.5)

  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(width, height)
  container.appendChild(renderer.domElement)

  // Lights
  const ambient = new THREE.AmbientLight(0xffffff, 0.55)
  scene.add(ambient)

  const key = new THREE.DirectionalLight(0xffffff, 1.1)
  key.position.set(5, 8, 5)
  scene.add(key)

  // Build the default solid from canonical core data, not a Three.js preset.
  const tetrahedron = getPlatonicSolid('tetrahedron')
  const geometry = createPolyhedronGeometry(tetrahedron)
  const material = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    metalness: 0.15,
    roughness: 0.35,
    flatShading: true,
  })
  const mesh = new THREE.Mesh(geometry, material)
  scene.add(mesh)

  // Edges for clarity
  const edges = new THREE.EdgesGeometry(geometry)
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: 0xe8eef4, transparent: true, opacity: 0.7 }),
  )
  mesh.add(line)

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.target.set(0, 0, 0)

  function onResize() {
    const w = container.clientWidth
    const h = container.clientHeight
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
  }

  window.addEventListener('resize', onResize)

  function animate() {
    requestAnimationFrame(animate)
    controls.update()
    renderer.render(scene, camera)
  }

  animate()
}
