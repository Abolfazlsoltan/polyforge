import type {
  PolyhedronDefinition,
  PolyhedronFace,
  PlatonicSolidId,
  Vector3Tuple,
} from '../polyhedra/platonicSolids'

export type Vector2Tuple = readonly [x: number, y: number]

export interface FaceAdjacency {
  readonly faceA: number
  readonly faceB: number
  readonly edge: readonly [number, number]
}

export interface UnfoldedVertex {
  readonly sourceVertexIndex: number
  readonly position: Vector2Tuple
}

export interface UnfoldedFace {
  readonly sourceFaceIndex: number
  readonly vertices: readonly UnfoldedVertex[]
}

export interface UnfoldingTreeHinge {
  readonly parentFaceIndex: number
  readonly childFaceIndex: number
  readonly edge: readonly [number, number]
}

export interface UnfoldedPolyhedron {
  readonly solidId: PlatonicSolidId
  readonly solidName: string
  readonly rootFaceIndex: number
  readonly tolerance: number
  readonly faces: readonly UnfoldedFace[]
  readonly hinges: readonly UnfoldingTreeHinge[]
}

export interface FaceOverlap {
  readonly faceA: number
  readonly faceB: number
}

export type UnfoldPolyhedronResult =
  | { readonly status: 'success'; readonly net: UnfoldedPolyhedron }
  | {
      readonly status: 'overlap'
      readonly net: UnfoldedPolyhedron
      readonly overlaps: readonly FaceOverlap[]
    }
  | { readonly status: 'unsupported'; readonly reason: string }

export interface UnfoldPolyhedronOptions {
  readonly rootFaceIndex?: number
  readonly tolerance?: number
}

export class PolyhedronNetError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PolyhedronNetError'
  }
}

interface FaceFrame {
  readonly normal: Vector3Tuple
  readonly localByVertex: ReadonlyMap<number, Vector2Tuple>
}

interface EdgeOwner {
  readonly faceIndex: number
  readonly start: number
  readonly end: number
}

interface PreparedSolid {
  readonly frames: readonly FaceFrame[]
  readonly neighbors: readonly (readonly FaceAdjacency[])[]
  readonly tolerance: number
}

const DEFAULT_RELATIVE_TOLERANCE = 1e-8
const NORMAL_EPSILON = 1e-14

function subtract3(a: Vector3Tuple, b: Vector3Tuple): Vector3Tuple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

function dot3(a: Vector3Tuple, b: Vector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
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

function normalize3(value: Vector3Tuple): Vector3Tuple {
  const magnitude = length3(value)
  if (magnitude <= NORMAL_EPSILON) {
    throw new PolyhedronNetError('A face contains a degenerate edge or has no stable normal')
  }
  return [value[0] / magnitude, value[1] / magnitude, value[2] / magnitude]
}

function length2(value: Vector2Tuple): number {
  return Math.hypot(value[0], value[1])
}

function subtract2(a: Vector2Tuple, b: Vector2Tuple): Vector2Tuple {
  return [a[0] - b[0], a[1] - b[1]]
}

function cross2(a: Vector2Tuple, b: Vector2Tuple): number {
  return a[0] * b[1] - a[1] * b[0]
}

function distance2(a: Vector2Tuple, b: Vector2Tuple): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1])
}

function edgeKey(first: number, second: number): string {
  return first < second ? first + ':' + second : second + ':' + first
}

function edgePair(first: number, second: number): readonly [number, number] {
  return first < second ? [first, second] : [second, first]
}

function deriveTolerance(
  solid: PolyhedronDefinition,
  requested?: number,
): { tolerance: number; scale: number } {
  if (requested !== undefined && (!Number.isFinite(requested) || requested <= 0)) {
    throw new PolyhedronNetError('Tolerance must be a finite positive number')
  }

  let maxEdgeLength = 0
  let maxCoordinate = 0
  for (const vertex of solid.vertices) {
    for (const coordinate of vertex) {
      maxCoordinate = Math.max(maxCoordinate, Math.abs(coordinate))
    }
  }

  for (const face of solid.faces) {
    for (let index = 0; index < face.length; index += 1) {
      const first = solid.vertices[face[index]]
      const second = solid.vertices[face[(index + 1) % face.length]]
      if (!first || !second) continue
      maxEdgeLength = Math.max(maxEdgeLength, length3(subtract3(first, second)))
    }
  }

  if (!Number.isFinite(maxEdgeLength) || maxEdgeLength <= 0) {
    throw new PolyhedronNetError('The polyhedron has no measurable edges')
  }

  const scaleAware = Math.max(
    maxEdgeLength * DEFAULT_RELATIVE_TOLERANCE,
    maxCoordinate * Number.EPSILON * 64,
  )
  return { tolerance: requested ?? scaleAware, scale: maxEdgeLength }
}

function createFaceFrame(
  vertices: readonly Vector3Tuple[],
  face: PolyhedronFace,
  faceIndex: number,
  tolerance: number,
): FaceFrame {
  const first = vertices[face[0]]
  const second = vertices[face[1]]
  if (!first || !second) {
    throw new PolyhedronNetError('Face ' + faceIndex + ' references a missing vertex')
  }

  const axis = normalize3(subtract3(second, first))
  let normal: Vector3Tuple | null = null
  for (let index = 2; index < face.length; index += 1) {
    const candidate = vertices[face[index]]
    if (!candidate) continue
    const raw = cross3(axis, subtract3(candidate, first))
    if (length3(raw) > tolerance) {
      normal = normalize3(raw)
      break
    }
  }
  if (!normal) throw new PolyhedronNetError('Face ' + faceIndex + ' is degenerate')

  const inPlaneY = normalize3(cross3(normal, axis))
  const localByVertex = new Map<number, Vector2Tuple>()
  let faceScale = 0

  for (const vertexIndex of face) {
    const point = vertices[vertexIndex]
    if (!point) {
      throw new PolyhedronNetError('Face ' + faceIndex + ' references a missing vertex')
    }
    const delta = subtract3(point, first)
    if (Math.abs(dot3(delta, normal)) > tolerance) {
      throw new PolyhedronNetError('Face ' + faceIndex + ' is not planar within tolerance')
    }
    const local: Vector2Tuple = [dot3(delta, axis), dot3(delta, inPlaneY)]
    localByVertex.set(vertexIndex, local)
    faceScale = Math.max(faceScale, length2(local))
  }

  const areaEpsilon = tolerance * Math.max(faceScale, tolerance)
  for (let index = 0; index < face.length; index += 1) {
    const previous = localByVertex.get(face[index])
    const current = localByVertex.get(face[(index + 1) % face.length])
    const next = localByVertex.get(face[(index + 2) % face.length])
    if (!previous || !current || !next) {
      throw new PolyhedronNetError('Face ' + faceIndex + ' has incomplete local coordinates')
    }
    const turn = cross2(subtract2(current, previous), subtract2(next, current))
    if (turn <= areaEpsilon) {
      throw new PolyhedronNetError(
        'Face ' + faceIndex + ' must be strictly convex and consistently wound',
      )
    }
  }

  return { normal, localByVertex }
}

function validateVertices(solid: PolyhedronDefinition): void {
  if (solid.vertices.length < 4) {
    throw new PolyhedronNetError('A closed polyhedron needs at least four vertices')
  }
  if (solid.faces.length < 4) {
    throw new PolyhedronNetError('A closed polyhedron needs at least four faces')
  }
  solid.vertices.forEach((vertex, index) => {
    if (
      vertex.length !== 3 ||
      !Number.isFinite(vertex[0]) ||
      !Number.isFinite(vertex[1]) ||
      !Number.isFinite(vertex[2])
    ) {
      throw new PolyhedronNetError('Vertex ' + index + ' has a non-finite coordinate')
    }
  })
}

function buildAdjacency(
  faces: readonly PolyhedronFace[],
  vertexCount: number,
): { adjacency: FaceAdjacency[]; neighbors: FaceAdjacency[][] } {
  const ownersByEdge = new Map<string, EdgeOwner[]>()

  faces.forEach((face, faceIndex) => {
    if (face.length < 3) {
      throw new PolyhedronNetError('Face ' + faceIndex + ' needs at least three vertices')
    }
    const seen = new Set<number>()
    for (const vertexIndex of face) {
      if (!Number.isInteger(vertexIndex) || vertexIndex < 0 || vertexIndex >= vertexCount) {
        throw new PolyhedronNetError(
          'Face ' + faceIndex + ' references invalid vertex index ' + String(vertexIndex),
        )
      }
      if (seen.has(vertexIndex)) {
        throw new PolyhedronNetError('Face ' + faceIndex + ' repeats vertex ' + vertexIndex)
      }
      seen.add(vertexIndex)
    }
    for (let index = 0; index < face.length; index += 1) {
      const start = face[index]
      const end = face[(index + 1) % face.length]
      const key = edgeKey(start, end)
      const owners = ownersByEdge.get(key) ?? []
      owners.push({ faceIndex, start, end })
      ownersByEdge.set(key, owners)
    }
  })

  const adjacency: FaceAdjacency[] = []
  const neighbors = faces.map(() => [] as FaceAdjacency[])
  for (const [key, owners] of ownersByEdge) {
    if (owners.length !== 2) {
      throw new PolyhedronNetError(
        'Edge ' + key + ' belongs to ' + owners.length + ' faces; exactly two are required',
      )
    }
    const first = owners[0]
    const second = owners[1]
    if (first.faceIndex === second.faceIndex) {
      throw new PolyhedronNetError('Edge ' + key + ' is repeated within one face')
    }
    if (first.start !== second.end || first.end !== second.start) {
      throw new PolyhedronNetError('Edge ' + key + ' has inconsistent face winding')
    }
    const connection: FaceAdjacency = {
      faceA: first.faceIndex,
      faceB: second.faceIndex,
      edge: edgePair(first.start, first.end),
    }
    adjacency.push(connection)
    neighbors[first.faceIndex].push(connection)
    neighbors[second.faceIndex].push(connection)
  }
  return { adjacency, neighbors }
}

function prepareSolid(
  solid: PolyhedronDefinition,
  requestedTolerance?: number,
): PreparedSolid {
  validateVertices(solid)
  const { tolerance } = deriveTolerance(solid, requestedTolerance)
  const { neighbors } = buildAdjacency(solid.faces, solid.vertices.length)
  const frames = solid.faces.map((face, faceIndex) =>
    createFaceFrame(solid.vertices, face, faceIndex, tolerance),
  )

  // Outward supporting planes prove that each oriented face bounds a convex solid.
  solid.faces.forEach((face, faceIndex) => {
    const origin = solid.vertices[face[0]]
    const normal = frames[faceIndex].normal
    for (const vertex of solid.vertices) {
      if (dot3(subtract3(vertex, origin), normal) > tolerance) {
        throw new PolyhedronNetError(
          'Face ' + faceIndex + ' is not an outward supporting face of a convex polyhedron',
        )
      }
    }
  })

  const visited = new Set<number>([0])
  const queue = [0]
  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const current = queue[cursor]
    for (const connection of neighbors[current]) {
      const next = connection.faceA === current ? connection.faceB : connection.faceA
      if (visited.has(next)) continue
      visited.add(next)
      queue.push(next)
    }
  }
  if (visited.size !== solid.faces.length) {
    throw new PolyhedronNetError('The face adjacency graph is disconnected')
  }
  return { frames, neighbors, tolerance }
}

/** Build closed-manifold face adjacency from indexed polygon edges. */
export function buildFaceAdjacency(solid: PolyhedronDefinition): readonly FaceAdjacency[] {
  validateVertices(solid)
  return buildAdjacency(solid.faces, solid.vertices.length).adjacency
}

function findDirectedEdge(
  face: PolyhedronFace,
  edge: readonly [number, number],
): readonly [number, number] {
  for (let index = 0; index < face.length; index += 1) {
    const start = face[index]
    const end = face[(index + 1) % face.length]
    if (edgeKey(start, end) === edgeKey(edge[0], edge[1])) return [start, end]
  }
  throw new PolyhedronNetError('A spanning-tree hinge is missing from its child face')
}

function placeChildFace(
  solid: PolyhedronDefinition,
  faceIndex: number,
  edgeStart: number,
  edgeEnd: number,
  start2: Vector2Tuple,
  end2: Vector2Tuple,
  frame: FaceFrame,
): UnfoldedFace {
  const face = solid.faces[faceIndex]
  const pointStart3 = solid.vertices[edgeStart]
  const pointEnd3 = solid.vertices[edgeEnd]
  const hingeLength = distance2(start2, end2)
  if (!face || !pointStart3 || !pointEnd3 || hingeLength <= 0) {
    throw new PolyhedronNetError('Unable to place child face ' + faceIndex)
  }

  // Rebuild a local frame along the child's directed hinge edge.
  const hingeAxis3 = normalize3(subtract3(pointEnd3, pointStart3))
  const inPlaneY3 = normalize3(cross3(frame.normal, hingeAxis3))
  const direction2: Vector2Tuple = [
    (end2[0] - start2[0]) / hingeLength,
    (end2[1] - start2[1]) / hingeLength,
  ]
  // Child face winding puts its interior on local +Y and on the left in 2D.
  const perpendicular2: Vector2Tuple = [-direction2[1], direction2[0]]

  const positions = face.map((vertexIndex) => {
    const point3 = solid.vertices[vertexIndex]
    if (!point3) {
      throw new PolyhedronNetError('Face ' + faceIndex + ' references a missing vertex')
    }
    const delta = subtract3(point3, pointStart3)
    const localX = dot3(delta, hingeAxis3)
    const localY = dot3(delta, inPlaneY3)
    const point: Vector2Tuple = [
      start2[0] + localX * direction2[0] + localY * perpendicular2[0],
      start2[1] + localX * direction2[1] + localY * perpendicular2[1],
    ]
    return { sourceVertexIndex: vertexIndex, position: point }
  })
  return { sourceFaceIndex: faceIndex, vertices: positions }
}

function projectRootFace(
  faceIndex: number,
  frame: FaceFrame,
  face: PolyhedronFace,
): UnfoldedFace {
  return {
    sourceFaceIndex: faceIndex,
    vertices: face.map((vertexIndex) => {
      const position = frame.localByVertex.get(vertexIndex)
      if (!position) throw new PolyhedronNetError('Root face has a missing local coordinate')
      return { sourceVertexIndex: vertexIndex, position }
    }),
  }
}

function spanningTree(
  rootFaceIndex: number,
  neighbors: readonly (readonly FaceAdjacency[])[],
): readonly UnfoldingTreeHinge[] {
  const visited = new Set<number>([rootFaceIndex])
  const queue = [rootFaceIndex]
  const hinges: UnfoldingTreeHinge[] = []
  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const parentFaceIndex = queue[cursor]
    for (const connection of neighbors[parentFaceIndex]) {
      const childFaceIndex =
        connection.faceA === parentFaceIndex ? connection.faceB : connection.faceA
      if (visited.has(childFaceIndex)) continue
      visited.add(childFaceIndex)
      queue.push(childFaceIndex)
      hinges.push({ parentFaceIndex, childFaceIndex, edge: connection.edge })
    }
  }
  return hinges
}

function polygonsOverlap(
  first: readonly Vector2Tuple[],
  second: readonly Vector2Tuple[],
  tolerance: number,
): boolean {
  const hasSeparatingAxis = (polygon: readonly Vector2Tuple[]): boolean => {
    for (let index = 0; index < polygon.length; index += 1) {
      const edge = subtract2(polygon[(index + 1) % polygon.length], polygon[index])
      const edgeLength = length2(edge)
      if (edgeLength <= tolerance) continue
      const axis: Vector2Tuple = [-edge[1] / edgeLength, edge[0] / edgeLength]

      let firstMin = Number.POSITIVE_INFINITY
      let firstMax = Number.NEGATIVE_INFINITY
      let secondMin = Number.POSITIVE_INFINITY
      let secondMax = Number.NEGATIVE_INFINITY
      for (const point of first) {
        const projection = point[0] * axis[0] + point[1] * axis[1]
        firstMin = Math.min(firstMin, projection)
        firstMax = Math.max(firstMax, projection)
      }
      for (const point of second) {
        const projection = point[0] * axis[0] + point[1] * axis[1]
        secondMin = Math.min(secondMin, projection)
        secondMax = Math.max(secondMax, projection)
      }
      if (Math.min(firstMax, secondMax) - Math.max(firstMin, secondMin) <= tolerance) {
        return true
      }
    }
    return false
  }
  return !hasSeparatingAxis(first) && !hasSeparatingAxis(second)
}

/**
 * Finds positive-area intersections between convex polygons. Shared edges and
 * point contacts are allowed; they do not count as overlap.
 */
export function findNetOverlaps(
  faces: readonly UnfoldedFace[],
  tolerance: number,
): readonly FaceOverlap[] {
  if (!Number.isFinite(tolerance) || tolerance <= 0) {
    throw new PolyhedronNetError('Overlap tolerance must be a finite positive number')
  }
  const overlaps: FaceOverlap[] = []
  for (let firstIndex = 0; firstIndex < faces.length; firstIndex += 1) {
    for (let secondIndex = firstIndex + 1; secondIndex < faces.length; secondIndex += 1) {
      const first = faces[firstIndex]
      const second = faces[secondIndex]
      const firstPoints = first.vertices.map((vertex) => vertex.position)
      const secondPoints = second.vertices.map((vertex) => vertex.position)
      if (polygonsOverlap(firstPoints, secondPoints, tolerance)) {
        overlaps.push({ faceA: first.sourceFaceIndex, faceB: second.sourceFaceIndex })
      }
    }
  }
  return overlaps
}

/**
 * Unfold a closed, consistently wound convex polyhedron using a deterministic
 * breadth-first spanning tree rooted at face 0 by default.
 *
 * Each child face is rigidly placed across its parent hinge. An orthonormal 2D
 * transform preserves each polygon's edge lengths. Non-tree cycles are cut,
 * so a source vertex can have separate 2D positions in different net faces.
 *
 * An overlap status is returned when placed face interiors intersect with
 * positive area. Shared hinge edges and point contacts remain valid.
 */
export function unfoldPolyhedron(
  solid: PolyhedronDefinition,
  options: UnfoldPolyhedronOptions = {},
): UnfoldPolyhedronResult {
  try {
    const prepared = prepareSolid(solid, options.tolerance)
    const rootFaceIndex = options.rootFaceIndex ?? 0
    if (
      !Number.isInteger(rootFaceIndex) ||
      rootFaceIndex < 0 ||
      rootFaceIndex >= solid.faces.length
    ) {
      throw new PolyhedronNetError('Root face index is outside the polyhedron face range')
    }

    const hinges = spanningTree(rootFaceIndex, prepared.neighbors)
    if (hinges.length !== solid.faces.length - 1) {
      throw new PolyhedronNetError('The spanning tree did not reach every face')
    }

    const placed = new Map<number, UnfoldedFace>()
    placed.set(
      rootFaceIndex,
      projectRootFace(rootFaceIndex, prepared.frames[rootFaceIndex], solid.faces[rootFaceIndex]),
    )

    for (const hinge of hinges) {
      const parent = placed.get(hinge.parentFaceIndex)
      const childFace = solid.faces[hinge.childFaceIndex]
      if (!parent || !childFace) {
        throw new PolyhedronNetError('The spanning tree contains an unplaced face')
      }

      const [edgeStart, edgeEnd] = findDirectedEdge(childFace, hinge.edge)
      const parentVertexMap = new Map(
        parent.vertices.map((vertex) => [vertex.sourceVertexIndex, vertex.position] as const),
      )
      const start2 = parentVertexMap.get(edgeStart)
      const end2 = parentVertexMap.get(edgeEnd)
      if (!start2 || !end2) {
        throw new PolyhedronNetError('Parent face does not contain both vertices of a hinge')
      }

      placed.set(
        hinge.childFaceIndex,
        placeChildFace(
          solid,
          hinge.childFaceIndex,
          edgeStart,
          edgeEnd,
          start2,
          end2,
          prepared.frames[hinge.childFaceIndex],
        ),
      )
    }

    const faces = [...placed.values()].sort(
      (first, second) => first.sourceFaceIndex - second.sourceFaceIndex,
    )
    const net: UnfoldedPolyhedron = {
      solidId: solid.id,
      solidName: solid.name,
      rootFaceIndex,
      tolerance: prepared.tolerance,
      faces,
      hinges,
    }

    const originalEdgeLengths = new Map<string, number>()
    for (const face of solid.faces) {
      for (let index = 0; index < face.length; index += 1) {
        const firstIndex = face[index]
        const secondIndex = face[(index + 1) % face.length]
        const first = solid.vertices[firstIndex]
        const second = solid.vertices[secondIndex]
        originalEdgeLengths.set(edgeKey(firstIndex, secondIndex), length3(subtract3(first, second)))
      }
    }

    for (const unfoldedFace of faces) {
      for (let index = 0; index < unfoldedFace.vertices.length; index += 1) {
        const first = unfoldedFace.vertices[index]
        const second = unfoldedFace.vertices[(index + 1) % unfoldedFace.vertices.length]
        const expected = originalEdgeLengths.get(
          edgeKey(first.sourceVertexIndex, second.sourceVertexIndex),
        )
        if (expected === undefined) {
          throw new PolyhedronNetError('An unfolded face contains a non-canonical edge')
        }
        const actual = distance2(first.position, second.position)
        if (Math.abs(actual - expected) > prepared.tolerance * 4) {
          throw new PolyhedronNetError(
            'Unfolding changed an edge length beyond the configured tolerance',
          )
        }
      }
    }

    const overlaps = findNetOverlaps(faces, prepared.tolerance)
    return overlaps.length > 0
      ? { status: 'overlap', net, overlaps }
      : { status: 'success', net }
  } catch (error) {
    return {
      status: 'unsupported',
      reason:
        error instanceof Error ? error.message : 'The polyhedron could not be unfolded',
    }
  }
}
