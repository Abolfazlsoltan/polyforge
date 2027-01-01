import { measurePolyhedralMesh3 } from '../geometry3d/measurements'
import type { Point3, PolyhedralMesh3 } from '../geometry3d/types'

/**
 * Indexed polygon mesh consumed by the STL writer.
 * Face winding must be counter-clockwise when viewed from outside.
 */
export interface StlMeshSource {
  readonly name?: string
  readonly vertices: readonly (readonly [number, number, number])[]
  readonly faces: readonly (readonly number[])[]
}

export interface StlExportOptions {
  /**
   * Multiplier applied to every vertex before writing.
   * STL files do not store a unit; this scale is how callers convert model
   * units into the numbers a slicer will treat as millimetres.
   */
  readonly scale?: number
  /** Label stored with the export result. It is not written into the STL body. */
  readonly units?: string
  readonly solidName?: string
}

export interface StlTriangle {
  readonly normal: readonly [number, number, number]
  readonly vertices: readonly [Point3, Point3, Point3]
}

export interface StlDocument {
  readonly stl: string
  readonly solidName: string
  readonly triangleCount: number
  readonly scale: number
  readonly units: string
}

export type StlExportResult =
  | { readonly status: 'success'; readonly document: StlDocument }
  | { readonly status: 'unsupported'; readonly reason: string }

export interface ParsedAsciiStl {
  readonly solidName: string
  readonly triangles: readonly StlTriangle[]
}

const DEFAULT_SCALE = 1
const DEFAULT_UNITS = 'model-units'

function formatStlNumber(value: number): string {
  if (!Number.isFinite(value)) throw new Error('STL coordinates must be finite')
  const normalized = Math.abs(value) < 1e-12 ? 0 : value
  return normalized.toFixed(8).replace(/\.?0+$/, '')
}

function sanitizeSolidName(name: string): string {
  const cleaned = name.trim().replace(/[^A-Za-z0-9._-]+/g, '_')
  return cleaned.length > 0 ? cleaned.slice(0, 80) : 'polyforge'
}

function asPolyhedralMesh(mesh: StlMeshSource, solidName: string): PolyhedralMesh3 {
  return {
    kind: 'polyhedral-mesh3',
    id: 'stl-export',
    name: solidName,
    vertices: mesh.vertices.map((vertex) => [vertex[0], vertex[1], vertex[2]] as Point3),
    faces: mesh.faces,
  }
}

function unitNormal(a: Point3, b: Point3, c: Point3): [number, number, number] {
  const ab: Point3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const ac: Point3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
  const cross: [number, number, number] = [
    ab[1] * ac[2] - ab[2] * ac[1],
    ab[2] * ac[0] - ab[0] * ac[2],
    ab[0] * ac[1] - ab[1] * ac[0],
  ]
  const length = Math.hypot(cross[0], cross[1], cross[2])
  if (!Number.isFinite(length) || length <= 1e-12) {
    throw new Error('A triangulated face became degenerate after scaling')
  }
  return [cross[0] / length, cross[1] / length, cross[2] / length]
}

function triangulate(mesh: PolyhedralMesh3, scale: number): StlTriangle[] {
  const triangles: StlTriangle[] = []
  mesh.faces.forEach((face, faceIndex) => {
    const anchor = mesh.vertices[face[0]]
    if (!anchor) throw new Error('Mesh face ' + faceIndex + ' is missing its first vertex')
    for (let index = 1; index < face.length - 1; index += 1) {
      const second = mesh.vertices[face[index]]
      const third = mesh.vertices[face[index + 1]]
      if (!second || !third) throw new Error('Mesh face ' + faceIndex + ' references a missing vertex')
      const vertices: [Point3, Point3, Point3] = [
        [anchor[0] * scale, anchor[1] * scale, anchor[2] * scale],
        [second[0] * scale, second[1] * scale, second[2] * scale],
        [third[0] * scale, third[1] * scale, third[2] * scale],
      ]
      triangles.push({ normal: unitNormal(vertices[0], vertices[1], vertices[2]), vertices })
    }
  })
  if (triangles.length === 0) throw new Error('Mesh produced no triangles')
  return triangles
}

function serializeAsciiStl(solidName: string, triangles: readonly StlTriangle[]): string {
  const facets = triangles.map((triangle) => {
    const [normalX, normalY, normalZ] = triangle.normal
    const vertices = triangle.vertices
      .map(
        (vertex) =>
          '      vertex ' +
          formatStlNumber(vertex[0]) +
          ' ' +
          formatStlNumber(vertex[1]) +
          ' ' +
          formatStlNumber(vertex[2]),
      )
      .join('\n')
    return (
      '  facet normal ' +
      formatStlNumber(normalX) +
      ' ' +
      formatStlNumber(normalY) +
      ' ' +
      formatStlNumber(normalZ) +
      '\n    outer loop\n' +
      vertices +
      '\n    endloop\n  endfacet'
    )
  })
  return 'solid ' + solidName + '\n' + facets.join('\n') + '\nendsolid ' + solidName + '\n'
}

/**
 * Export a closed, outward-wound indexed mesh as ASCII STL.
 *
 * The writer refuses open, non-manifold, inconsistently wound, zero-volume,
 * and inward meshes instead of emitting a file a slicer would misread.
 * Coordinates are model units multiplied by `scale`. STL itself has no unit
 * field; treat the written numbers as millimetres only when the caller sets
 * scale that way.
 */
export function exportAsciiStl(mesh: StlMeshSource, options: StlExportOptions = {}): StlExportResult {
  try {
    const scale = options.scale ?? DEFAULT_SCALE
    const units = options.units ?? DEFAULT_UNITS
    if (!Number.isFinite(scale) || scale <= 0) {
      throw new Error('STL scale must be a finite positive number')
    }
    if (units.trim().length === 0) throw new Error('STL unit label must not be empty')
    if (!mesh.vertices || !mesh.faces) throw new Error('STL export requires indexed vertices and faces')

    const solidName = sanitizeSolidName(options.solidName ?? mesh.name ?? 'polyforge')
    const polyhedron = asPolyhedralMesh(mesh, solidName)
    const measured = measurePolyhedralMesh3(polyhedron)
    if (measured.signedVolume < 0) {
      throw new Error('Mesh winding points inward; STL export requires outward faces')
    }
    const triangles = triangulate(polyhedron, scale)
    return {
      status: 'success',
      document: {
        stl: serializeAsciiStl(solidName, triangles),
        solidName,
        triangleCount: triangles.length,
        scale,
        units: units.trim(),
      },
    }
  } catch (error) {
    return {
      status: 'unsupported',
      reason: error instanceof Error ? error.message : 'STL export failed',
    }
  }
}

function parseVertex(line: string): Point3 {
  const match = /^vertex\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)$/.exec(
    line,
  )
  if (!match) throw new Error('Invalid STL vertex line')
  const point: Point3 = [Number(match[1]), Number(match[2]), Number(match[3])]
  if (point.some((value) => !Number.isFinite(value))) throw new Error('STL vertex is not finite')
  return point
}

function parseNormal(line: string): [number, number, number] {
  const match = /^facet normal\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)$/.exec(
    line,
  )
  if (!match) throw new Error('Invalid STL facet normal')
  const normal: [number, number, number] = [Number(match[1]), Number(match[2]), Number(match[3])]
  if (normal.some((value) => !Number.isFinite(value))) throw new Error('STL normal is not finite')
  return normal
}

/** Parse an ASCII STL document produced by this exporter, or an equivalent file. */
export function parseAsciiStl(source: string): ParsedAsciiStl {
  const lines = source
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
  if (lines.length < 3 || !lines[0].startsWith('solid ')) {
    throw new Error('ASCII STL must start with a solid declaration')
  }
  const solidName = lines[0].slice('solid '.length).trim()
  if (!lines[lines.length - 1].startsWith('endsolid ')) {
    throw new Error('ASCII STL must end with endsolid')
  }
  const triangles: StlTriangle[] = []
  let index = 1
  while (index < lines.length - 1) {
    const normal = parseNormal(lines[index])
    if (lines[index + 1] !== 'outer loop') throw new Error('STL facet is missing outer loop')
    const first = parseVertex(lines[index + 2])
    const second = parseVertex(lines[index + 3])
    const third = parseVertex(lines[index + 4])
    if (lines[index + 5] !== 'endloop' || lines[index + 6] !== 'endfacet') {
      throw new Error('STL facet is missing endloop or endfacet')
    }
    triangles.push({ normal, vertices: [first, second, third] })
    index += 7
  }
  if (triangles.length === 0) throw new Error('ASCII STL contains no triangles')
  return { solidName, triangles }
}

/** Signed volume of an already triangulated STL, in the file's numeric units cubed. */
export function signedVolumeOfStlTriangles(triangles: readonly StlTriangle[]): number {
  let volume = 0
  for (const triangle of triangles) {
    const [a, b, c] = triangle.vertices
    volume +=
      (a[0] * (b[1] * c[2] - b[2] * c[1]) +
        a[1] * (b[2] * c[0] - b[0] * c[2]) +
        a[2] * (b[0] * c[1] - b[1] * c[0])) /
      6
  }
  return volume
}
