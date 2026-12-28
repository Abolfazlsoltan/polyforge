import {
  createBox3,
  createCone3,
  createCylinder3,
  createSphere3,
  measurePolyhedralMesh3,
  type Geometry3DTransform,
  type Point3,
  type PolyhedralMesh3,
} from '../../core/geometry3d'
import type { Geometry3DSceneObject } from '../../shared/geometry3dScene'

export const GEOMETRY3D_PROJECT_SCHEMA_VERSION = 1
export const MAX_GEOMETRY3D_PROJECT_CHARS = 5 * 1024 * 1024
export const MAX_GEOMETRY3D_PROJECT_OBJECTS = 500

export interface Geometry3DProjectDocument {
  readonly schemaVersion: 1
  readonly name: string
  readonly savedAt: string
  readonly objects: readonly Geometry3DSceneObject[]
  readonly sectionLoop: readonly Point3[] | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function finiteTriple(value: unknown, label: string): asserts value is Point3 {
  if (
    !Array.isArray(value) ||
    value.length !== 3 ||
    value.some((part) => typeof part !== 'number' || !Number.isFinite(part))
  ) {
    throw new Error(label + ' must contain exactly three finite numbers')
  }
}

function positive(value: unknown, label: string): asserts value is number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new Error(label + ' must be a finite positive number')
  }
}

function validateTransform(value: unknown): asserts value is Geometry3DTransform {
  if (!isRecord(value)) throw new Error('Each project object must include a transform')
  finiteTriple(value.translation, 'Transform translation')
  finiteTriple(value.rotationRadians, 'Transform rotation')
  positive(value.uniformScale, 'Uniform scale')
}

function validateObject(value: unknown): asserts value is Geometry3DSceneObject {
  if (!isRecord(value)) throw new Error('Project object must be an object')
  if (typeof value.id !== 'string' || value.id.length < 1 || value.id.length > 160) {
    throw new Error('Each object must have a valid id')
  }
  if (typeof value.name !== 'string' || value.name.length < 1 || value.name.length > 160) {
    throw new Error('Each object must have a valid name')
  }
  if (typeof value.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(value.color)) {
    throw new Error('Object color must be a six-digit hex color')
  }
  validateTransform(value.transform)

  if (!isRecord(value.geometry)) throw new Error('Object geometry is missing')
  const geometry = value.geometry
  switch (geometry.kind) {
    case 'sphere3':
      finiteTriple(geometry.center, 'Sphere center')
      positive(geometry.radius, 'Sphere radius')
      createSphere3(geometry.center, geometry.radius)
      break
    case 'box3':
      finiteTriple(geometry.center, 'Box center')
      finiteTriple(geometry.size, 'Box size')
      if (geometry.size.some((dimension) => dimension <= 0)) throw new Error('Box dimensions must be positive')
      createBox3(geometry.center, geometry.size)
      break
    case 'cylinder3':
      finiteTriple(geometry.start, 'Cylinder start')
      finiteTriple(geometry.end, 'Cylinder end')
      positive(geometry.radius, 'Cylinder radius')
      createCylinder3(geometry.start, geometry.end, geometry.radius)
      break
    case 'cone3':
      finiteTriple(geometry.apex, 'Cone apex')
      finiteTriple(geometry.baseCenter, 'Cone base center')
      positive(geometry.baseRadius, 'Cone base radius')
      createCone3(geometry.apex, geometry.baseCenter, geometry.baseRadius)
      break
    case 'polyhedral-mesh3':
      if (typeof geometry.id !== 'string' || typeof geometry.name !== 'string') {
        throw new Error('Mesh metadata is invalid')
      }
      const rawVertices = geometry.vertices
      const rawFaces = geometry.faces
      if (!Array.isArray(rawVertices) || rawVertices.length < 4 || rawVertices.length > 10000) {
        throw new Error('Mesh vertex count is outside the supported range')
      }
      if (!Array.isArray(rawFaces) || rawFaces.length < 4 || rawFaces.length > 20000) {
        throw new Error('Mesh face count is outside the supported range')
      }
      const vertices: Point3[] = []
      for (const vertex of rawVertices) {
        finiteTriple(vertex, 'Mesh vertex')
        vertices.push(vertex)
      }
      const faces: number[][] = []
      for (const face of rawFaces) {
        if (!Array.isArray(face) || face.length < 3 || face.length > vertices.length) {
          throw new Error('Mesh face is invalid')
        }
        if (face.some((index) => !Number.isInteger(index) || index < 0 || index >= vertices.length)) {
          throw new Error('Mesh face contains an invalid vertex index')
        }
        faces.push(face as number[])
      }
      const validatedMesh: PolyhedralMesh3 = {
        kind: 'polyhedral-mesh3',
        id: geometry.id,
        name: geometry.name,
        vertices,
        faces,
      }
      measurePolyhedralMesh3(validatedMesh)
      break
    default:
      throw new Error('Unsupported 3D geometry kind')
  }

  if (!isRecord(value.parameters)) throw new Error('Object source parameters are missing')
  const parameters = value.parameters
  if (!['sphere3', 'box3', 'cylinder3', 'cone3', 'prism', 'pyramid'].includes(String(parameters.primitive))) {
    throw new Error('Unsupported source primitive type')
  }
  finiteTriple(parameters.center, 'Source object center')
  if (parameters.radius !== undefined) positive(parameters.radius, 'Source radius')
  if (parameters.height !== undefined) positive(parameters.height, 'Source height')
  if (parameters.size !== undefined) {
    finiteTriple(parameters.size, 'Source size')
    if (parameters.size.some((dimension) => dimension <= 0)) throw new Error('Source size must be positive')
  }
  if (parameters.sideCount !== undefined && (!Number.isInteger(parameters.sideCount) || Number(parameters.sideCount) < 3 || Number(parameters.sideCount) > 512)) {
    throw new Error('Source side count is invalid')
  }
}

export function serializeGeometry3DProject(
  objects: readonly Geometry3DSceneObject[],
  sectionLoop: readonly Point3[] | null = null,
  name = 'PolyForge Geometry Studio',
  savedAt = new Date().toISOString(),
): string {
  if (objects.length > MAX_GEOMETRY3D_PROJECT_OBJECTS) {
    throw new Error('A project cannot contain more than ' + MAX_GEOMETRY3D_PROJECT_OBJECTS + ' objects')
  }
  const document: Geometry3DProjectDocument = {
    schemaVersion: GEOMETRY3D_PROJECT_SCHEMA_VERSION,
    name,
    savedAt,
    objects,
    sectionLoop,
  }
  const serialized = JSON.stringify(document)
  if (serialized.length > MAX_GEOMETRY3D_PROJECT_CHARS) {
    throw new Error('The project exceeds the 5 MiB size limit')
  }
  return serialized
}

export function parseGeometry3DProject(serialized: string): Geometry3DProjectDocument {
  if (typeof serialized !== 'string' || serialized.length === 0) {
    throw new Error('Project file is empty')
  }
  if (serialized.length > MAX_GEOMETRY3D_PROJECT_CHARS) {
    throw new Error('Project file exceeds the 5 MiB size limit')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(serialized)
  } catch {
    throw new Error('Project file is not valid JSON')
  }
  if (!isRecord(parsed)) throw new Error('Project document must be a JSON object')
  if (parsed.schemaVersion !== GEOMETRY3D_PROJECT_SCHEMA_VERSION) {
    throw new Error('Unsupported Geometry Studio project version: ' + String(parsed.schemaVersion))
  }
  if (typeof parsed.name !== 'string' || parsed.name.length < 1 || parsed.name.length > 160) {
    throw new Error('Project name is invalid')
  }
  if (typeof parsed.savedAt !== 'string' || !Number.isFinite(Date.parse(parsed.savedAt))) {
    throw new Error('Project savedAt timestamp is invalid')
  }
  if (!Array.isArray(parsed.objects) || parsed.objects.length > MAX_GEOMETRY3D_PROJECT_OBJECTS) {
    throw new Error('Project object list is invalid or too large')
  }

  const ids = new Set<string>()
  for (const object of parsed.objects) {
    validateObject(object)
    if (ids.has(object.id)) throw new Error('Project contains duplicate object ids')
    ids.add(object.id)
  }

  let sectionLoop: readonly Point3[] | null = null
  if (parsed.sectionLoop !== null) {
    if (!Array.isArray(parsed.sectionLoop) || parsed.sectionLoop.length > 10000) {
      throw new Error('Project section loop is invalid')
    }
    parsed.sectionLoop.forEach((point) => finiteTriple(point, 'Section point'))
    sectionLoop = parsed.sectionLoop as readonly Point3[]
  }

  return {
    schemaVersion: GEOMETRY3D_PROJECT_SCHEMA_VERSION,
    name: parsed.name,
    savedAt: parsed.savedAt,
    objects: parsed.objects as readonly Geometry3DSceneObject[],
    sectionLoop,
  }
}
