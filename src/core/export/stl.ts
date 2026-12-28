import type { PolyhedronDefinition, Vector3Tuple } from '../polyhedra/platonicSolids'

export interface StlExportOptions {
  readonly solidName?: string
  /** Absolute tolerance used for degenerate triangle and normal checks. Defaults to a scale-aware value. */
  readonly tolerance?: number
}

export interface StlDocument {
  readonly stl: string
  readonly triangleCount: number
  readonly vertexCount: number
}

export type StlExportResult =
  | { readonly status: 'success'; readonly document: StlDocument }
  | { readonly status: 'unsupported'; readonly reason: string }

export class PolyhedronStlError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PolyhedronStlError'
  }
}

function subtract3(a: Vector3Tuple, b: Vector3Tuple): Vector3Tuple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

function cross3(a: Vector3Tuple, b: Vector3Tuple): Vector3Tuple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]
}

function length3(value: Vector3Tuple): number {
  return Math.hypot(value[0], value[1], value[2])
}

function normalize3(value: Vector3Tuple, tolerance: number): Vector3Tuple {
  const magnitude = length3(value)
  if (magnitude <= tolerance) {
    throw new PolyhedronStlError('A triangle has a degenerate normal')
  }
  return [value[0] / magnitude, value[1] / magnitude, value[2] / magnitude]
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) {
    throw new PolyhedronStlError('STL coordinates and normals must be finite')
  }
  return Math.abs(value) < 1e-12 ? '0.000000' : value.toFixed(6)
}

function edgeKey(a: number, b: number): string {
  return a < b ? a + ':' + b : b + ':' + a
}

function deriveTolerance(solid: PolyhedronDefinition, requested?: number): number {
  if (requested !== undefined && (!Number.isFinite(requested) || requested <= 0)) {
    throw new PolyhedronStlError('Tolerance must be a finite positive number')
  }
  let maxCoordinate = 0
  for (const vertex of solid.vertices) {
    for (const coordinate of vertex) {
      maxCoordinate = Math.max(maxCoordinate, Math.abs(coordinate))
    }
  }
  return requested ?? Math.max(maxCoordinate * 1e-8, Number.EPSILON * 64)
}

function validateClosedManifold(solid: PolyhedronDefinition): void {
  if (solid.vertices.length < 4 || solid.faces.length < 4) {
    throw new PolyhedronStlError('A closed polyhedron needs at least four vertices and four faces')
  }

  const edgeCount = new Map<string, number>()
  const directed = new Set<string>()

  for (const face of solid.faces) {
    if (face.length < 3) {
      throw new PolyhedronStlError('Every face needs at least three vertices')
    }
    for (let index = 0; index < face.length; index += 1) {
      const start = face[index]
      const end = face[(index + 1) % face.length]
      if (!Number.isInteger(start) || start < 0 || start >= solid.vertices.length) {
        throw new PolyhedronStlError('Face references an invalid vertex index')
      }
      if (!Number.isInteger(end) || end < 0 || end >= solid.vertices.length) {
        throw new PolyhedronStlError('Face references an invalid vertex index')
      }
      const directedKey = start + '->' + end
      if (directed.has(directedKey)) {
        throw new PolyhedronStlError('A directed edge appears more than once; winding is inconsistent')
      }
      directed.add(directedKey)
      const key = edgeKey(start, end)
      edgeCount.set(key, (edgeCount.get(key) ?? 0) + 1)
    }
  }

  for (const [key, count] of edgeCount) {
    if (count !== 2) {
      throw new PolyhedronStlError('Edge ' + key + ' is shared by ' + count + ' faces; exactly two are required for a closed manifold')
    }
  }
}

/**
 * Export a closed, consistently oriented polyhedron as ASCII STL.
 *
 * Faces are triangulated by a fan from the first vertex. Normals are computed
 * from the resulting triangles and point outward when the input faces are
 * wound counter-clockwise when viewed from outside. The exporter validates
 * that every edge is shared by exactly two faces with opposite orientation.
 *
 * This produces a watertight triangular mesh suitable for common slicers.
 * It does not add wall thickness, support structures, or manufacturing validation.
 */
export function exportPolyhedronStl(
  solid: PolyhedronDefinition,
  options: StlExportOptions = {},
): StlExportResult {
  try {
    const tolerance = deriveTolerance(solid, options.tolerance)
    validateClosedManifold(solid)

    const name = options.solidName ?? solid.name
    const lines: string[] = ['solid ' + name]
    let triangleCount = 0

    for (const face of solid.faces) {
      if (face.length < 3) continue
      const origin = face[0]
      for (let index = 1; index < face.length - 1; index += 1) {
        const aIndex = origin
        const bIndex = face[index]
        const cIndex = face[index + 1]
        const a = solid.vertices[aIndex]
        const b = solid.vertices[bIndex]
        const c = solid.vertices[cIndex]
        if (!a || !b || !c) {
          throw new PolyhedronStlError('A face references a missing vertex')
        }

        const ab = subtract3(b, a)
        const ac = subtract3(c, a)
        const normal = normalize3(cross3(ab, ac), tolerance)

        lines.push(
          '  facet normal ' + formatNumber(normal[0]) + ' ' + formatNumber(normal[1]) + ' ' + formatNumber(normal[2]),
        )
        lines.push('    outer loop')
        lines.push('      vertex ' + formatNumber(a[0]) + ' ' + formatNumber(a[1]) + ' ' + formatNumber(a[2]))
        lines.push('      vertex ' + formatNumber(b[0]) + ' ' + formatNumber(b[1]) + ' ' + formatNumber(b[2]))
        lines.push('      vertex ' + formatNumber(c[0]) + ' ' + formatNumber(c[1]) + ' ' + formatNumber(c[2]))
        lines.push('    endloop')
        lines.push('  endfacet')
        triangleCount += 1
      }
    }

    if (triangleCount === 0) {
      throw new PolyhedronStlError('No triangles were produced from the polyhedron')
    }

    lines.push('endsolid ' + name)
    return {
      status: 'success',
      document: {
        stl: lines.join('\n') + '\n',
        triangleCount,
        vertexCount: solid.vertices.length,
      },
    }
  } catch (error) {
    return {
      status: 'unsupported',
      reason: error instanceof Error ? error.message : 'STL export failed',
    }
  }
}
