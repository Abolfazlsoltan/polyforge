import type { GlueTab } from './glueTabs'
import type { UnfoldedPolyhedron, Vector2Tuple } from './unfoldPolyhedron'

export interface NetBounds {
  readonly minX: number
  readonly minY: number
  readonly maxX: number
  readonly maxY: number
  readonly width: number
  readonly height: number
  /** SVG viewBox string with optional padding applied. */
  readonly viewBox: string
  readonly padding: number
}

export interface ComputeNetBoundsOptions {
  /** Absolute padding added on every side. Defaults to 5% of the larger dimension, with a small floor. */
  readonly padding?: number
  /** Relative padding as a fraction of the larger content dimension. Used when absolute padding is omitted. */
  readonly paddingRatio?: number
}

export interface FaceCentroid {
  readonly sourceFaceIndex: number
  readonly centroid: Vector2Tuple
}

export interface ClassifiedEdge {
  readonly edge: readonly [number, number]
  readonly kind: 'hinge' | 'cut'
  readonly start: Vector2Tuple
  readonly end: Vector2Tuple
  readonly faceIndex: number
}

function collectPoints(
  net: UnfoldedPolyhedron,
  tabs: readonly GlueTab[] | undefined,
): Vector2Tuple[] {
  const points: Vector2Tuple[] = []
  for (const face of net.faces) {
    for (const vertex of face.vertices) {
      points.push(vertex.position)
    }
  }
  if (tabs) {
    for (const tab of tabs) {
      for (const point of tab.outline) {
        points.push(point)
      }
    }
  }
  return points
}

function edgeKey(first: number, second: number): string {
  return first < second ? first + ':' + second : second + ':' + first
}

/**
 * Compute an axis-aligned bounding box and SVG viewBox for an unfolded net.
 *
 * Includes face vertices and, when supplied, glue-tab outline points.
 * Padding keeps the net comfortably inside the view. The result is pure data
 * suitable for both SVG preview and any future canvas renderer.
 *
 * Throws if the net contains no points or non-finite coordinates.
 */
export function computeNetBounds(
  net: UnfoldedPolyhedron,
  tabs?: readonly GlueTab[],
  options: ComputeNetBoundsOptions = {},
): NetBounds {
  const points = collectPoints(net, tabs)
  if (points.length === 0) {
    throw new Error('Cannot compute bounds for a net with no points')
  }

  let minX = Number.POSITIVE_INFINITY
  let minY = Number.POSITIVE_INFINITY
  let maxX = Number.NEGATIVE_INFINITY
  let maxY = Number.NEGATIVE_INFINITY

  for (const [x, y] of points) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error('Net contains a non-finite coordinate')
    }
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    maxX = Math.max(maxX, x)
    maxY = Math.max(maxY, y)
  }

  const contentWidth = maxX - minX
  const contentHeight = maxY - minY
  const larger = Math.max(contentWidth, contentHeight, 1)

  let padding = options.padding
  if (padding === undefined) {
    const ratio = options.paddingRatio ?? 0.05
    padding = Math.max(larger * ratio, 0.5)
  }
  if (!Number.isFinite(padding) || padding < 0) {
    throw new Error('Padding must be a finite non-negative number')
  }

  const paddedMinX = minX - padding
  const paddedMinY = minY - padding
  const paddedMaxX = maxX + padding
  const paddedMaxY = maxY + padding
  const width = paddedMaxX - paddedMinX
  const height = paddedMaxY - paddedMinY

  const viewBox = [paddedMinX, paddedMinY, width, height]
    .map((value) => value.toFixed(6).replace(/\.?0+$/, ''))
    .join(' ')

  return {
    minX: paddedMinX,
    minY: paddedMinY,
    maxX: paddedMaxX,
    maxY: paddedMaxY,
    width,
    height,
    viewBox,
    padding,
  }
}

/**
 * Compute a simple vertex-average centroid for each face in the net.
 *
 * For convex faces the average of the vertices lies inside the polygon and
 * is suitable for labeling. Throws on empty faces or non-finite coordinates.
 */
export function computeFaceCentroids(net: UnfoldedPolyhedron): readonly FaceCentroid[] {
  return net.faces.map((face) => {
    if (face.vertices.length === 0) {
      throw new Error('Face ' + face.sourceFaceIndex + ' has no vertices')
    }
    let sumX = 0
    let sumY = 0
    for (const vertex of face.vertices) {
      const [x, y] = vertex.position
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        throw new Error('Face ' + face.sourceFaceIndex + ' has a non-finite coordinate')
      }
      sumX += x
      sumY += y
    }
    const count = face.vertices.length
    return {
      sourceFaceIndex: face.sourceFaceIndex,
      centroid: [sumX / count, sumY / count],
    }
  })
}

/**
 * Classify every unique edge in the net as a spanning-tree hinge (fold)
 * or a cut edge. Each edge is reported once, from the lowest-index face
 * that contains it. Positions are taken from that face.
 */
export function classifyNetEdges(net: UnfoldedPolyhedron): {
  readonly hinges: readonly ClassifiedEdge[]
  readonly cuts: readonly ClassifiedEdge[]
} {
  const hingeKeys = new Set(
    net.hinges.map((hinge) => edgeKey(hinge.edge[0], hinge.edge[1])),
  )
  const seen = new Set<string>()
  const hinges: ClassifiedEdge[] = []
  const cuts: ClassifiedEdge[] = []

  for (const face of net.faces) {
    for (let index = 0; index < face.vertices.length; index += 1) {
      const first = face.vertices[index]
      const second = face.vertices[(index + 1) % face.vertices.length]
      const key = edgeKey(first.sourceVertexIndex, second.sourceVertexIndex)
      if (seen.has(key)) continue
      seen.add(key)

      const edge: ClassifiedEdge = {
        edge: first.sourceVertexIndex < second.sourceVertexIndex
          ? [first.sourceVertexIndex, second.sourceVertexIndex]
          : [second.sourceVertexIndex, first.sourceVertexIndex],
        kind: hingeKeys.has(key) ? 'hinge' : 'cut',
        start: first.position,
        end: second.position,
        faceIndex: face.sourceFaceIndex,
      }
      if (edge.kind === 'hinge') {
        hinges.push(edge)
      } else {
        cuts.push(edge)
      }
    }
  }

  return { hinges, cuts }
}
