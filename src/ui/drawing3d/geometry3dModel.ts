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

function validateParameters(parameters: Geometry3DParameters): void {
  if (parameters.center.some((value) => !Number.isFinite(value))) {
    throw new RangeError('The object center must contain finite coordinates')
  }
  for (const [label, value] of [
    ['radius', parameters.radius],
    ['width', parameters.width],
    ['height', parameters.height],
    ['depth', parameters.depth],
  ] as const) {
    if (!Number.isFinite(value) || value <= 1e-9) {
      throw new RangeError(label + ' must be a finite positive value')
    }
  }
  if (!Number.isInteger(parameters.sides) || parameters.sides < 3 || parameters.sides > 512) {
    throw new RangeError('The number of sides must be an integer from 3 to 512')
  }
}

export function createGeometry3DObject(
  id: string,
  tool: Geometry3DTool,
  parameters: Geometry3DParameters,
  color: string,
): Geometry3DSceneObject {
  validateParameters(parameters)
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
        [x, y, z - height / 2],
        [x, y, z + height / 2],
        parameters.radius,
      )
      name = 'Cylinder'
      break
    case 'cone3':
      geometry = createCone3(
        [x, y, z + height / 2],
        [x, y, z - height / 2],
        parameters.radius,
      )
      name = 'Cone'
      break
    case 'prism':
      geometry = createRegularPrismMesh3(
        id,
        'Regular ' + parameters.sides + '-sided prism',
        [x, y, z - height / 2],
        parameters.radius,
        parameters.sides,
        height,
        [0, 0, 1],
      )
      name = 'Prism'
      break
    case 'pyramid':
      geometry = createRegularPyramidMesh3(
        id,
        'Regular ' + parameters.sides + '-sided pyramid',
        [x, y, z - height / 2],
        parameters.radius,
        parameters.sides,
        height,
        [0, 0, 1],
      )
      name = 'Pyramid'
      break
  }

  return { id, name, color, geometry }
}

function formatNumber(value: number): string {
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

  switch (geometry.kind) {
    case 'sphere3': {
      const result = measureSphere3(geometry)
      metrics.push(
        { label: 'Radius', value: formatNumber(geometry.radius) + ' units' },
        { label: 'Diameter', value: formatNumber(geometry.radius * 2) + ' units' },
        { label: 'Surface area', value: formatNumber(result.surfaceArea) + ' square units' },
        { label: 'Volume', value: formatNumber(result.volume) + ' cubic units' },
        centroidMetrics(result.centroid),
      )
      break
    }
    case 'box3': {
      const result = measureBox3(geometry)
      metrics.push(
        { label: 'Dimensions', value: geometry.size.map(formatNumber).join(' × ') },
        { label: 'Surface area', value: formatNumber(result.surfaceArea) + ' square units' },
        { label: 'Volume', value: formatNumber(result.volume) + ' cubic units' },
        centroidMetrics(result.centroid),
      )
      break
    }
    case 'cylinder3': {
      const result = measureCylinder3(geometry)
      metrics.push(
        { label: 'Radius', value: formatNumber(geometry.radius) + ' units' },
        { label: 'Height', value: formatNumber(result.centroid[0] * 0 + Math.hypot(
          geometry.end[0] - geometry.start[0],
          geometry.end[1] - geometry.start[1],
          geometry.end[2] - geometry.start[2],
        )) + ' units' },
        { label: 'Surface area', value: formatNumber(result.surfaceArea) + ' square units' },
        { label: 'Volume', value: formatNumber(result.volume) + ' cubic units' },
        centroidMetrics(result.centroid),
      )
      break
    }
    case 'cone3': {
      const result = measureCone3(geometry)
      metrics.push(
        { label: 'Base radius', value: formatNumber(geometry.baseRadius) + ' units' },
        { label: 'Height', value: formatNumber(Math.hypot(
          geometry.apex[0] - geometry.baseCenter[0],
          geometry.apex[1] - geometry.baseCenter[1],
          geometry.apex[2] - geometry.baseCenter[2],
        )) + ' units' },
        { label: 'Surface area', value: formatNumber(result.surfaceArea) + ' square units' },
        { label: 'Volume', value: formatNumber(result.volume) + ' cubic units' },
        centroidMetrics(result.centroid),
      )
      break
    }
    case 'polyhedral-mesh3': {
      const result = measurePolyhedralMesh3(geometry)
      metrics.push(
        { label: 'Vertices / edges / faces', value: result.vertexCount + ' / ' + result.edgeCount + ' / ' + result.faceCount },
        { label: 'Surface area', value: formatNumber(result.surfaceArea) + ' square units' },
        { label: 'Volume', value: formatNumber(result.volume) + ' cubic units' },
        centroidMetrics(result.centroid),
      )
      break
    }
  }

  return metrics
}
