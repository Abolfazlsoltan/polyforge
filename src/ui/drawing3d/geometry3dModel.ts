import {
  createBox3,
  createCone3,
  createCylinder3,
  createRegularPrismMesh3,
  createRegularPyramidMesh3,
  createSphere3,
  measureBox3,
  measureCone3,
  measureCylinder3,
  measurePolyhedralMesh3,
  measureSphere3,
  IDENTITY_GEOMETRY3D_TRANSFORM,
  objectTransformMatrix4,
  transformPoint3,
  type Point3,
  type SolidPrimitive3,
} from '../../core/geometry3d'
import type { Geometry3DSceneObject } from '../../shared/geometry3dScene'

export type Geometry3DTool = 'sphere3' | 'box3' | 'cylinder3' | 'cone3' | 'prism' | 'pyramid'

export interface Geometry3DParameters {
  readonly center: Point3
  readonly radius: number
  readonly width: number
  readonly height: number
  readonly depth: number
  readonly sides: number
}

export interface Geometry3DMetric {
  readonly label: string
  readonly value: string
}

export const DEFAULT_GEOMETRY3D_PARAMETERS: Geometry3DParameters = {
  center: [0, 0, 0],
  radius: 1,
  width: 2,
  height: 2,
  depth: 2,
  sides: 6,
}

function requirePositive(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 1e-9) {
    throw new RangeError(label + ' must be a finite positive value')
  }
}

function validateParameters(tool: Geometry3DTool, parameters: Geometry3DParameters): void {
  if (parameters.center.some((value) => !Number.isFinite(value))) {
    throw new RangeError('The object center must contain finite coordinates')
  }

  switch (tool) {
    case 'sphere3':
      requirePositive(parameters.radius, 'Radius')
      break
    case 'box3':
      requirePositive(parameters.width, 'Width')
      requirePositive(parameters.height, 'Height')
      requirePositive(parameters.depth, 'Depth')
      break
    case 'cylinder3':
    case 'cone3':
      requirePositive(parameters.radius, 'Radius')
      requirePositive(parameters.height, 'Height')
      break
    case 'prism':
    case 'pyramid':
      requirePositive(parameters.radius, 'Circumradius')
      requirePositive(parameters.height, 'Height')
      if (!Number.isInteger(parameters.sides) || parameters.sides < 3 || parameters.sides > 512) {
        throw new RangeError('The number of sides must be an integer from 3 to 512')
      }
      break
  }
}

export function createGeometry3DObject(
  id: string,
  tool: Geometry3DTool,
  parameters: Geometry3DParameters,
  color: string,
): Geometry3DSceneObject {
  validateParameters(tool, parameters)
  if (!id.trim()) throw new RangeError('Object id cannot be empty')
  const [x, y, z] = parameters.center
  const height = parameters.height
  let geometry: SolidPrimitive3
  let name: string

  switch (tool) {
    case 'sphere3':
      geometry = createSphere3(parameters.center, parameters.radius)
      name = 'Sphere'
      break
    case 'box3':
      geometry = createBox3(parameters.center, [
        parameters.width,
        parameters.height,
        parameters.depth,
      ])
      name = 'Box'
      break
    case 'cylinder3':
      geometry = createCylinder3(
        [x, y - height / 2, z],
        [x, y + height / 2, z],
        parameters.radius,
      )
      name = 'Cylinder'
      break
    case 'cone3':
      geometry = createCone3(
        [x, y + height / 2, z],
        [x, y - height / 2, z],
        parameters.radius,
      )
      name = 'Cone'
      break
    case 'prism':
      geometry = createRegularPrismMesh3(
        id,
        'Regular ' + parameters.sides + '-sided prism',
        [x, y - height / 2, z],
        parameters.radius,
        parameters.sides,
        height,
        [0, 1, 0],
      )
      name = 'Prism'
      break
    case 'pyramid':
      geometry = createRegularPyramidMesh3(
        id,
        'Regular ' + parameters.sides + '-sided pyramid',
        [x, y - height / 2, z],
        parameters.radius,
        parameters.sides,
        height,
        [0, 1, 0],
      )
      name = 'Pyramid'
      break
  }

  const sourceParameters = {
    primitive: tool,
    center: [...parameters.center] as Point3,
    ...(tool === 'box3'
      ? { size: [parameters.width, parameters.height, parameters.depth] as const }
      : {}),
    ...(tool !== 'box3' ? { radius: parameters.radius } : {}),
    ...(['cylinder3', 'cone3', 'prism', 'pyramid'].includes(tool)
      ? { height: parameters.height }
      : {}),
    ...(['prism', 'pyramid'].includes(tool) ? { sideCount: parameters.sides } : {}),
  } as const

  return {
    id,
    name,
    color,
    geometry,
    parameters: sourceParameters,
    transform: {
      translation: [...IDENTITY_GEOMETRY3D_TRANSFORM.translation],
      rotationRadians: [...IDENTITY_GEOMETRY3D_TRANSFORM.rotationRadians],
      uniformScale: IDENTITY_GEOMETRY3D_TRANSFORM.uniformScale,
    },
  }
}



/**
 * Generate the next collision-free stable ID for an object in the 3D scene.
 * Imported/custom IDs are preserved; only exact `solid-N` IDs affect the
 * numeric sequence.
 */
export function createNextGeometry3DObjectId(
  existingObjects: readonly Pick<Geometry3DSceneObject, 'id'>[],
): string {
  const existingIds = new Set(existingObjects.map((object) => object.id))
  let sequence = 0
  for (const object of existingObjects) {
    const match = /^solid-(\d+)$/.exec(object.id)
    if (!match) continue
    const parsed = Number(match[1])
    if (Number.isSafeInteger(parsed) && parsed > sequence) sequence = parsed
  }

  do {
    sequence += 1
    if (!Number.isSafeInteger(sequence)) {
      throw new RangeError('The 3D workspace has exhausted its stable object ID range')
    }
  } while (existingIds.has('solid-' + sequence))

  return 'solid-' + sequence
}

/**
 * Create a stable, human-readable name for a duplicate without colliding with
 * names already present in the current scene.
 */
export function createUniqueDuplicateName(
  sourceName: string,
  existingNames: readonly string[],
): string {
  const normalized = sourceName.trim().replace(/ Copy(?: \d+)?$/i, '').trim() || 'Object'
  const base = normalized + ' Copy'
  const existing = new Set(existingNames.map((name) => name.trim().toLowerCase()))
  if (!existing.has(base.toLowerCase())) return base

  let suffix = 2
  while (existing.has((base + ' ' + suffix).toLowerCase())) suffix += 1
  return base + ' ' + suffix
}

/**
 * Deep-copy a Geometry Studio object and offset its world transform.
 *
 * Geometry remains in its local coordinates; only the object's world
 * translation is changed. This keeps source geometry and editable parameters
 * intact while ensuring mesh metadata and all mutable arrays are independent.
 */
export function duplicateGeometry3DObject(
  source: Geometry3DSceneObject,
  newId: string,
  newName: string,
  offset: Point3 = [1, 0, 0],
): Geometry3DSceneObject {
  if (!newId.trim() || newId === source.id) {
    throw new RangeError('A duplicate must have a non-empty id different from its source')
  }
  if (!newName.trim()) throw new RangeError('A duplicate must have a non-empty name')
  if (offset.length !== 3 || offset.some((value) => !Number.isFinite(value))) {
    throw new RangeError('Duplicate offset must contain three finite coordinates')
  }

  const [offsetX, offsetY, offsetZ] = offset
  const [translationX, translationY, translationZ] = source.transform.translation
  const translation: Point3 = [
    translationX + offsetX,
    translationY + offsetY,
    translationZ + offsetZ,
  ]
  if (translation.some((value) => !Number.isFinite(value))) {
    throw new RangeError('Duplicate translation exceeds the numeric range')
  }

  const geometry: SolidPrimitive3 = (() => {
    switch (source.geometry.kind) {
      case 'sphere3':
        return { ...source.geometry, center: [...source.geometry.center] as Point3 }
      case 'box3':
        return {
          ...source.geometry,
          center: [...source.geometry.center] as Point3,
          size: [...source.geometry.size] as Point3,
        }
      case 'cylinder3':
        return {
          ...source.geometry,
          start: [...source.geometry.start] as Point3,
          end: [...source.geometry.end] as Point3,
        }
      case 'cone3':
        return {
          ...source.geometry,
          apex: [...source.geometry.apex] as Point3,
          baseCenter: [...source.geometry.baseCenter] as Point3,
        }
      case 'polyhedral-mesh3':
        return {
          ...source.geometry,
          id: newId,
          name: newName,
          vertices: source.geometry.vertices.map((point) => [...point] as Point3),
          faces: source.geometry.faces.map((face) => [...face]),
        }
    }
  })()

  const parameters = {
    ...source.parameters,
    center: [...source.parameters.center] as Point3,
    ...(source.parameters.size
      ? { size: [...source.parameters.size] as Point3 }
      : {}),
  }

  return {
    ...source,
    id: newId,
    name: newName,
    geometry,
    parameters,
    transform: {
      translation,
      rotationRadians: [...source.transform.rotationRadians] as Point3,
      uniformScale: source.transform.uniformScale,
    },
  }
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '—'
  if (value === 0) return '0'
  const magnitude = Math.abs(value)
  if (magnitude < 0.001 || magnitude >= 1e9) {
    return value.toExponential(3)
  }
  return value.toLocaleString('en-US', { maximumFractionDigits: 3 })
}

function centroidMetrics(centroid: Point3): Geometry3DMetric {
  return {
    label: 'Centroid',
    value: '(' + centroid.map(formatNumber).join(', ') + ')',
  }
}

export function measureGeometry3DObject(object: Geometry3DSceneObject): Geometry3DMetric[] {
  const metrics: Geometry3DMetric[] = []
  const geometry = object.geometry
  const scale = object.transform.uniformScale
  const areaScale = scale * scale
  const volumeScale = areaScale * scale

  const baseCentroid = (() => {
    switch (geometry.kind) {
      case 'sphere3': return measureSphere3(geometry).centroid
      case 'box3': return measureBox3(geometry).centroid
      case 'cylinder3': return measureCylinder3(geometry).centroid
      case 'cone3': return measureCone3(geometry).centroid
      case 'polyhedral-mesh3': return measurePolyhedralMesh3(geometry).centroid
    }
  })()
  const transformMatrix = objectTransformMatrix4(
    baseCentroid,
    object.transform.translation,
    object.transform.rotationRadians,
    scale,
  )
  const transformedCentroid = transformPoint3(baseCentroid, transformMatrix)

  switch (geometry.kind) {
    case 'sphere3': {
      const result = measureSphere3(geometry)
      metrics.push(
        { label: 'Radius', value: formatNumber(geometry.radius * scale) + ' units' },
        { label: 'Diameter', value: formatNumber(geometry.radius * 2 * scale) + ' units' },
        { label: 'Surface area', value: formatNumber(result.surfaceArea * areaScale) + ' square units' },
        { label: 'Volume', value: formatNumber(result.volume * volumeScale) + ' cubic units' },
        centroidMetrics(transformedCentroid),
      )
      break
    }
    case 'box3': {
      const result = measureBox3(geometry)
      metrics.push(
        { label: 'Dimensions', value: geometry.size.map((dimension) => formatNumber(dimension * scale)).join(' × ') },
        { label: 'Surface area', value: formatNumber(result.surfaceArea * areaScale) + ' square units' },
        { label: 'Volume', value: formatNumber(result.volume * volumeScale) + ' cubic units' },
        centroidMetrics(transformedCentroid),
      )
      break
    }
    case 'cylinder3': {
      const result = measureCylinder3(geometry)
      metrics.push(
        { label: 'Radius', value: formatNumber(geometry.radius * scale) + ' units' },
        { label: 'Height', value: formatNumber(Math.hypot(
          geometry.end[0] - geometry.start[0],
          geometry.end[1] - geometry.start[1],
          geometry.end[2] - geometry.start[2],
        ) * scale) + ' units' },
        { label: 'Surface area', value: formatNumber(result.surfaceArea * areaScale) + ' square units' },
        { label: 'Volume', value: formatNumber(result.volume * volumeScale) + ' cubic units' },
        centroidMetrics(transformedCentroid),
      )
      break
    }
    case 'cone3': {
      const result = measureCone3(geometry)
      metrics.push(
        { label: 'Base radius', value: formatNumber(geometry.baseRadius * scale) + ' units' },
        { label: 'Height', value: formatNumber(Math.hypot(
          geometry.apex[0] - geometry.baseCenter[0],
          geometry.apex[1] - geometry.baseCenter[1],
          geometry.apex[2] - geometry.baseCenter[2],
        ) * scale) + ' units' },
        { label: 'Surface area', value: formatNumber(result.surfaceArea * areaScale) + ' square units' },
        { label: 'Volume', value: formatNumber(result.volume * volumeScale) + ' cubic units' },
        centroidMetrics(transformedCentroid),
      )
      break
    }
    case 'polyhedral-mesh3': {
      const result = measurePolyhedralMesh3(geometry)
      if (object.parameters.primitive === 'prism' || object.parameters.primitive === 'pyramid') {
        metrics.push(
          { label: 'Base sides', value: String(object.parameters.sideCount ?? '—') },
          { label: 'Circumradius', value: formatNumber((object.parameters.radius ?? Number.NaN) * scale) + ' units' },
          { label: 'Height', value: formatNumber((object.parameters.height ?? Number.NaN) * scale) + ' units' },
        )
      }
      metrics.push(
        { label: 'Vertices / edges / faces', value: result.vertexCount + ' / ' + result.edgeCount + ' / ' + result.faceCount },
        { label: 'Surface area', value: formatNumber(result.surfaceArea * areaScale) + ' square units' },
        { label: 'Volume', value: formatNumber(result.volume * volumeScale) + ' cubic units' },
        centroidMetrics(transformedCentroid),
      )
      break
    }
  }

  metrics.push(
    { label: 'Translation', value: object.transform.translation.map(formatNumber).join(', ') },
    { label: 'Rotation', value: object.transform.rotationRadians.map((angle) => formatNumber(angle * 180 / Math.PI) + '°').join(', ') },
    { label: 'Uniform scale', value: formatNumber(scale) + '×' },
  )
  return metrics
}
