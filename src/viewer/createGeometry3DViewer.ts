import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type {
  Box3 as BoxGeometry3,
  Cone3,
  Cylinder3,
  PolyhedralMesh3,
  Sphere3,
} from '../core/geometry3d/types'
import {
  measureBox3,
  measureCone3,
  measureCylinder3,
  measurePolyhedralMesh3,
  measureSphere3,
  objectTransformMatrix4,
} from '../core/geometry3d'
import type { Geometry3DSceneObject } from '../shared/geometry3dScene'

export interface Geometry3DViewerController {
  setObjects(objects: readonly Geometry3DSceneObject[]): void
  setSectionLoop(points: readonly import('../core/geometry3d/types').Point3[] | null): void
  setSelected(id: string | null): void
  fitToView(): void
  setActive(active: boolean): void
  dispose(): void
}

function disposeObjectResources(object: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>()
  const materials = new Set<THREE.Material>()
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh) && !(child instanceof THREE.Line) && !(child instanceof THREE.Points)) return
    geometries.add(child.geometry)
    const assigned = Array.isArray(child.material) ? child.material : [child.material]
    assigned.forEach((material) => materials.add(material))
  })
  geometries.forEach((geometry) => geometry.dispose())
  materials.forEach((material) => material.dispose())
}

function meshFromPolyhedralMesh(mesh: PolyhedralMesh3): THREE.BufferGeometry {
  const positions: number[] = []
  for (const face of mesh.faces) {
    const first = mesh.vertices[face[0]]
    for (let index = 1; index < face.length - 1; index += 1) {
      const second = mesh.vertices[face[index]]
      const third = mesh.vertices[face[index + 1]]
      positions.push(
        first[0], first[1], first[2],
        second[0], second[1], second[2],
        third[0], third[1], third[2],
      )
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

function buildObjectGeometry(object: Geometry3DSceneObject): {
  geometry: THREE.BufferGeometry
  position: THREE.Vector3
  quaternion: THREE.Quaternion
} {
  const up = new THREE.Vector3(0, 1, 0)
  const position = new THREE.Vector3()
  const quaternion = new THREE.Quaternion()
  let geometry: THREE.BufferGeometry

  switch (object.geometry.kind) {
    case 'sphere3': {
      const sphere = object.geometry as Sphere3
      geometry = new THREE.SphereGeometry(sphere.radius, 36, 24)
      position.set(...sphere.center)
      break
    }
    case 'box3': {
      const box = object.geometry as BoxGeometry3
      geometry = new THREE.BoxGeometry(box.size[0], box.size[1], box.size[2])
      position.set(...box.center)
      break
    }
    case 'cylinder3': {
      const cylinder = object.geometry as Cylinder3
      const start = new THREE.Vector3(...cylinder.start)
      const end = new THREE.Vector3(...cylinder.end)
      const direction = new THREE.Vector3().subVectors(end, start)
      const height = direction.length()
      geometry = new THREE.CylinderGeometry(cylinder.radius, cylinder.radius, height, 40, 1, false)
      position.copy(start).add(end).multiplyScalar(0.5)
      quaternion.setFromUnitVectors(up, direction.normalize())
      break
    }
    case 'cone3': {
      const cone = object.geometry as Cone3
      const apex = new THREE.Vector3(...cone.apex)
      const base = new THREE.Vector3(...cone.baseCenter)
      const axis = new THREE.Vector3().subVectors(apex, base)
      const height = axis.length()
      geometry = new THREE.ConeGeometry(cone.baseRadius, height, 40, 1, false)
      position.copy(apex).add(base).multiplyScalar(0.5)
      quaternion.setFromUnitVectors(up, axis.normalize())
      break
    }
    case 'polyhedral-mesh3':
      geometry = meshFromPolyhedralMesh(object.geometry)
      break
    default: {
      const exhaustive: never = object.geometry
      throw new Error('Unsupported 3D geometry: ' + String(exhaustive))
    }
  }

  return { geometry, position, quaternion }
}

function createMesh(object: Geometry3DSceneObject): THREE.Mesh {
  const built = buildObjectGeometry(object)
  const material = new THREE.MeshStandardMaterial({
    color: object.color,
    metalness: 0.1,
    roughness: 0.38,
    emissive: new THREE.Color(0x000000),
  })
  const mesh = new THREE.Mesh(built.geometry, material)
  mesh.position.copy(built.position)
  mesh.quaternion.copy(built.quaternion)

  const pivot = (() => {
    switch (object.geometry.kind) {
      case 'sphere3': return measureSphere3(object.geometry).centroid
      case 'box3': return measureBox3(object.geometry).centroid
      case 'cylinder3': return measureCylinder3(object.geometry).centroid
      case 'cone3': return measureCone3(object.geometry).centroid
      case 'polyhedral-mesh3': return measurePolyhedralMesh3(object.geometry).centroid
    }
  })()
  const transform = objectTransformMatrix4(
    pivot,
    object.transform.translation,
    object.transform.rotationRadians,
    object.transform.uniformScale,
  )
  mesh.applyMatrix4(new THREE.Matrix4().fromArray(Array.from(transform)))
  mesh.name = object.name
  mesh.userData.geometryObjectId = object.id
  mesh.castShadow = true
  mesh.receiveShadow = true

  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(built.geometry, 28),
    new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.42 }),
  )
  edges.name = 'geometry-outline'
  mesh.add(edges)
  return mesh
}

/** Creates an independent 3D scene renderer for the general Geometry Studio workspace. */
export function createGeometry3DViewer(
  container: HTMLElement,
  onSelectionChange: (id: string | null) => void = () => undefined,
): Geometry3DViewerController {
  const width = Math.max(container.clientWidth, 1)
  const height = Math.max(container.clientHeight, 1)
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x08111b)

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 2000)
  camera.position.set(8, 7, 10)

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(width, height)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.domElement.tabIndex = 0
  renderer.domElement.setAttribute('aria-label', '3D geometry scene. Drag to orbit, pinch to zoom and pan, tap an object to inspect it.')
  renderer.domElement.style.touchAction = 'none'
  container.replaceChildren(renderer.domElement)

  const ambient = new THREE.HemisphereLight(0xcfe8ff, 0x273446, 1.9)
  scene.add(ambient)
  const keyLight = new THREE.DirectionalLight(0xffffff, 3.2)
  keyLight.position.set(6, 9, 7)
  scene.add(keyLight)
  const fillLight = new THREE.DirectionalLight(0x60a5fa, 1.05)
  fillLight.position.set(-7, 2, -5)
  scene.add(fillLight)

  const grid = new THREE.GridHelper(40, 40, 0x45617a, 0x1e3042)
  grid.position.y = -0.015
  scene.add(grid)
  const axes = new THREE.AxesHelper(3)
  scene.add(axes)

  const objectGroup = new THREE.Group()
  objectGroup.name = 'geometry-objects'
  scene.add(objectGroup)
  const sectionGroup = new THREE.Group()
  sectionGroup.name = 'geometry-section-overlay'
  sectionGroup.renderOrder = 10
  scene.add(sectionGroup)

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.075
  controls.screenSpacePanning = true
  controls.minDistance = 1e-12
  controls.maxDistance = 1e12
  controls.maxPolarAngle = Math.PI
  controls.touches.ONE = THREE.TOUCH.ROTATE
  controls.touches.TWO = THREE.TOUCH.DOLLY_PAN
  controls.target.set(0, 0, 0)

  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  const meshes = new Map<string, THREE.Mesh>()
  let selectedId: string | null = null
  let pointerDown: { x: number; y: number; id: number } | null = null
  let active = true
  let disposed = false
  let animationFrame = 0

  function setSelectedVisual(): void {
    for (const [id, mesh] of meshes) {
      const material = mesh.material as THREE.MeshStandardMaterial
      material.emissive.set(id === selectedId ? 0x134e4a : 0x000000)
      material.emissiveIntensity = id === selectedId ? 0.6 : 0
    }
  }

  function pick(clientX: number, clientY: number): string | null {
    const bounds = renderer.domElement.getBoundingClientRect()
    if (bounds.width <= 0 || bounds.height <= 0) return null
    pointer.set(
      ((clientX - bounds.left) / bounds.width) * 2 - 1,
      -((clientY - bounds.top) / bounds.height) * 2 + 1,
    )
    raycaster.setFromCamera(pointer, camera)
    const hits = raycaster.intersectObjects(Array.from(meshes.values()), false)
    const id = hits[0]?.object.userData.geometryObjectId
    return typeof id === 'string' ? id : null
  }

  function setObjects(objects: readonly Geometry3DSceneObject[]): void {
    while (objectGroup.children.length > 0) {
      const child = objectGroup.children[0]
      objectGroup.remove(child)
      disposeObjectResources(child)
    }
    meshes.clear()
    const ids = new Set<string>()
    for (const object of objects) {
      if (ids.has(object.id)) throw new Error('Duplicate 3D geometry object id: ' + object.id)
      ids.add(object.id)
      const mesh = createMesh(object)
      meshes.set(object.id, mesh)
      objectGroup.add(mesh)
    }
    if (selectedId && !meshes.has(selectedId)) selectedId = null
    setSelectedVisual()
    if (objects.length > 0 && controls.target.length() === 0) fitToView()
  }

  function setSectionLoop(points: readonly import('../core/geometry3d/types').Point3[] | null): void {
    while (sectionGroup.children.length > 0) {
      const child = sectionGroup.children[0]
      sectionGroup.remove(child)
      disposeObjectResources(child)
    }
    if (!points || points.length === 0) return

    const geometry = new THREE.BufferGeometry().setFromPoints(
      points.map((point) => new THREE.Vector3(...point)),
    )
    if (points.length === 1) {
      sectionGroup.add(new THREE.Points(
        geometry,
        new THREE.PointsMaterial({ color: 0xfbbf24, size: 0.16, sizeAttenuation: true }),
      ))
    } else if (points.length === 2) {
      sectionGroup.add(new THREE.Line(
        geometry,
        new THREE.LineBasicMaterial({ color: 0xfbbf24, linewidth: 2 }),
      ))
    } else {
      sectionGroup.add(new THREE.LineLoop(
        geometry,
        new THREE.LineBasicMaterial({ color: 0xfb7185, linewidth: 2 }),
      ))
    }
  }

  function fitToView(): void {
    if (objectGroup.children.length === 0) {
      controls.target.set(0, 0, 0)
      camera.position.set(8, 7, 10)
      controls.update()
      return
    }
    const bounds = new THREE.Box3().setFromObject(objectGroup)
    const size = bounds.getSize(new THREE.Vector3())
    const center = bounds.getCenter(new THREE.Vector3())
    const maxDimension = Math.max(size.x, size.y, size.z, 1e-9)
    const distance = maxDimension / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.9
    controls.target.copy(center)
    controls.minDistance = Math.max(maxDimension * 1e-4, 1e-12)
    controls.maxDistance = Math.max(distance * 1000, maxDimension * 1000, controls.minDistance * 1000)
    const direction = new THREE.Vector3(1, 0.8, 1).normalize()
    camera.position.copy(center).addScaledVector(direction, distance)
    camera.near = Math.max(maxDimension * 1e-6, 1e-12)
    camera.far = Math.max(distance * 1000, maxDimension * 1000, camera.near * 1000)
    camera.updateProjectionMatrix()
    controls.update()
  }

  function onResize(): void {
    if (disposed || !active) return
    const nextWidth = container.clientWidth
    const nextHeight = container.clientHeight
    if (nextWidth <= 0 || nextHeight <= 0) return
    camera.aspect = nextWidth / nextHeight
    camera.updateProjectionMatrix()
    renderer.setSize(nextWidth, nextHeight)
  }

  renderer.domElement.addEventListener('pointerdown', (event) => {
    if (!active || (event.pointerType === 'mouse' && event.button !== 0)) return
    pointerDown = { x: event.clientX, y: event.clientY, id: event.pointerId }
  })
  renderer.domElement.addEventListener('pointerup', (event) => {
    if (!pointerDown || pointerDown.id !== event.pointerId) return
    const moved = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y)
    pointerDown = null
    if (moved > 5) return
    selectedId = pick(event.clientX, event.clientY)
    setSelectedVisual()
    onSelectionChange(selectedId)
  })
  renderer.domElement.addEventListener('pointercancel', () => { pointerDown = null })
  renderer.domElement.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      selectedId = null
      setSelectedVisual()
      onSelectionChange(null)
    }
  })

  const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null
  observer?.observe(container)
  window.addEventListener('resize', onResize)

  function animate(): void {
    if (disposed) return
    animationFrame = window.requestAnimationFrame(animate)
    if (active) {
      controls.update()
      renderer.render(scene, camera)
    }
  }
  animate()

  return {
    setObjects,
    setSectionLoop,
    setSelected(id: string | null): void {
      selectedId = id && meshes.has(id) ? id : null
      setSelectedVisual()
    },
    fitToView,
    setActive(isActive: boolean): void {
      active = isActive
      controls.enabled = isActive
      if (isActive) onResize()
    },
    dispose(): void {
      disposed = true
      window.cancelAnimationFrame(animationFrame)
      observer?.disconnect()
      window.removeEventListener('resize', onResize)
      controls.dispose()
      disposeObjectResources(objectGroup)
      disposeObjectResources(sectionGroup)
      renderer.dispose()
      container.replaceChildren()
    },
  }
}
