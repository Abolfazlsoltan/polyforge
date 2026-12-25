import {
  findNetOverlaps,
  PolyhedronNetError,
  type FaceOverlap,
  type UnfoldedFace,
  type UnfoldedPolyhedron,
  type Vector2Tuple,
} from './unfoldPolyhedron'

export interface GlueTab {
  readonly index: number
  readonly sourceEdge: readonly [number, number]
  readonly ownerFaceIndex: number
  /** Polygon order: base start, base end, outer end, outer start. */
  readonly outline: readonly [Vector2Tuple, Vector2Tuple, Vector2Tuple, Vector2Tuple]
  readonly width: number
}

export type GlueTabCollisionTarget =
  | { readonly kind: 'face'; readonly faceIndex: number }
  | { readonly kind: 'tab'; readonly tabIndex: number }

export interface GlueTabCollision {
  readonly tabIndex: number
  readonly sourceEdge: readonly [number, number]
  readonly ownerFaceIndex: number
  readonly target: GlueTabCollisionTarget
}

export interface GlueTabOptions {
  /** Tab depth as a fraction of its source edge length. Defaults to 0.14. */
  readonly widthRatio?: number
  /** Inset along each end of the tab as a fraction of edge length. Defaults to 0.16. */
  readonly insetRatio?: number
  readonly tolerance?: number
}

export type GlueTabGenerationResult =
  | {
      readonly status: 'success'
      readonly tabs: readonly GlueTab[]
      readonly collisions: readonly []
      readonly tolerance: number
    }
  | {
      readonly status: 'collision'
      readonly tabs: readonly GlueTab[]
      readonly collisions: readonly GlueTabCollision[]
      readonly tolerance: number
    }
  | { readonly status: 'unsupported'; readonly reason: string }

interface EdgeOccurrence {
  readonly faceIndex: number
  readonly start: number
  readonly end: number
  readonly startPoint: Vector2Tuple
  readonly endPoint: Vector2Tuple
}

function edgeKey(first: number, second: number): string {
  return first < second ? first + ':' + second : second + ':' + first
}

function edgePair(first: number, second: number): readonly [number, number] {
  return first < second ? [first, second] : [second, first]
}

function distance2(first: Vector2Tuple, second: Vector2Tuple): number {
  return Math.hypot(first[0] - second[0], first[1] - second[1])
}

function toCollisionFace(tab: GlueTab): UnfoldedFace {
  return {
    sourceFaceIndex: -1 - tab.index,
    vertices: tab.outline.map((position, index) => ({
      sourceVertexIndex: index,
      position,
    })),
  }
}

function collectEdgeOccurrences(
  net: UnfoldedPolyhedron,
): Map<string, EdgeOccurrence[]> {
  const occurrences = new Map<string, EdgeOccurrence[]>()
  for (const face of net.faces) {
    if (face.vertices.length < 3) {
      throw new PolyhedronNetError('Net face ' + face.sourceFaceIndex + ' has fewer than three vertices')
    }
    for (let index = 0; index < face.vertices.length; index += 1) {
      const first = face.vertices[index]
      const second = face.vertices[(index + 1) % face.vertices.length]
      const key = edgeKey(first.sourceVertexIndex, second.sourceVertexIndex)
      const list = occurrences.get(key) ?? []
      list.push({
        faceIndex: face.sourceFaceIndex,
        start: first.sourceVertexIndex,
        end: second.sourceVertexIndex,
        startPoint: first.position,
        endPoint: second.position,
      })
      occurrences.set(key, list)
    }
  }
  return occurrences
}

/**
 * Add one tab to one side of every cut edge. Hinge edges are excluded.
 * A deterministic lowest-face-index rule chooses which of the two cut-edge
 * occurrences owns the tab. Collisions are reported rather than hidden.
 */
export function generateGlueTabs(
  net: UnfoldedPolyhedron,
  options: GlueTabOptions = {},
): GlueTabGenerationResult {
  try {
    const tolerance = options.tolerance ?? net.tolerance
    const widthRatio = options.widthRatio ?? 0.14
    const insetRatio = options.insetRatio ?? 0.16

    if (!Number.isFinite(tolerance) || tolerance <= 0) {
      throw new PolyhedronNetError('Tab tolerance must be a finite positive number')
    }
    if (!Number.isFinite(widthRatio) || widthRatio <= 0 || widthRatio > 0.5) {
      throw new PolyhedronNetError('Tab width ratio must be greater than 0 and at most 0.5')
    }
    if (!Number.isFinite(insetRatio) || insetRatio < 0 || insetRatio >= 0.5) {
      throw new PolyhedronNetError('Tab inset ratio must be between 0 inclusive and 0.5 exclusive')
    }

    if (net.faces.length === 0) {
      throw new PolyhedronNetError('Cannot generate tabs for an empty net')
    }
    const baseOverlaps = findNetOverlaps(net.faces, tolerance)
    if (baseOverlaps.length > 0) {
      throw new PolyhedronNetError('Cannot generate tabs for a net with overlapping faces')
    }

    const occurrences = collectEdgeOccurrences(net)
    const hingeKeys = new Set(net.hinges.map((hinge) => edgeKey(hinge.edge[0], hinge.edge[1])))
    const tabs: GlueTab[] = []
    const collisions: GlueTabCollision[] = []

    for (const [key, edgeOccurrences] of occurrences) {
      if (edgeOccurrences.length !== 2) {
        throw new PolyhedronNetError(
          'Source edge ' + key + ' occurs ' + edgeOccurrences.length + ' times in the net; exactly two are required',
        )
      }

      if (hingeKeys.has(key)) {
        const first = edgeOccurrences[0]
        const second = edgeOccurrences[1]
        const firstStart = first.startPoint
        const firstEnd = first.endPoint
        const secondStart =
          second.start === first.start ? second.startPoint : second.endPoint
        const secondEnd =
          second.end === first.end ? second.endPoint : second.startPoint
        if (
          distance2(firstStart, secondStart) > tolerance * 4 ||
          distance2(firstEnd, secondEnd) > tolerance * 4
        ) {
          throw new PolyhedronNetError('Hinge edge ' + key + ' is not coincident in the 2D net')
        }
        continue
      }

      const owner = [...edgeOccurrences].sort((a, b) => a.faceIndex - b.faceIndex)[0]
      const dx = owner.endPoint[0] - owner.startPoint[0]
      const dy = owner.endPoint[1] - owner.startPoint[1]
      const edgeLength = Math.hypot(dx, dy)
      if (edgeLength <= tolerance) {
        throw new PolyhedronNetError('Cut edge ' + key + ' is degenerate in the 2D net')
      }

      const direction: Vector2Tuple = [dx / edgeLength, dy / edgeLength]
      // Net faces retain counter-clockwise winding; the exterior is to the right.
      const outward: Vector2Tuple = [direction[1], -direction[0]]
      const inset = edgeLength * insetRatio
      const width = edgeLength * widthRatio
      const outerStart: Vector2Tuple = [
        owner.startPoint[0] + direction[0] * inset + outward[0] * width,
        owner.startPoint[1] + direction[1] * inset + outward[1] * width,
      ]
      const outerEnd: Vector2Tuple = [
        owner.endPoint[0] - direction[0] * inset + outward[0] * width,
        owner.endPoint[1] - direction[1] * inset + outward[1] * width,
      ]

      const tab: GlueTab = {
        index: tabs.length,
        sourceEdge: edgePair(owner.start, owner.end),
        ownerFaceIndex: owner.faceIndex,
        outline: [owner.startPoint, owner.endPoint, outerEnd, outerStart],
        width,
      }
      const candidate = toCollisionFace(tab)
      const existingTabFaces = tabs.map(toCollisionFace)
      const combinedFaces = [...net.faces, ...existingTabFaces, candidate]
      const tabId = candidate.sourceFaceIndex
      const hits = findNetOverlaps(combinedFaces, tolerance).filter(
        (pair) => pair.faceA === tabId || pair.faceB === tabId,
      )

      for (const hit of hits) {
        const otherId = hit.faceA === tabId ? hit.faceB : hit.faceA
        collisions.push({
          tabIndex: tab.index,
          sourceEdge: tab.sourceEdge,
          ownerFaceIndex: tab.ownerFaceIndex,
          target:
            otherId < 0
              ? { kind: 'tab', tabIndex: -1 - otherId }
              : { kind: 'face', faceIndex: otherId },
        })
      }
      tabs.push(tab)
    }

    const expectedTabCount = occurrences.size - hingeKeys.size
    if (expectedTabCount !== tabs.length) {
      throw new PolyhedronNetError('Not every non-hinge edge received exactly one glue tab')
    }

    return collisions.length > 0
      ? { status: 'collision', tabs, collisions, tolerance }
      : { status: 'success', tabs, collisions: [], tolerance }
  } catch (error) {
    return {
      status: 'unsupported',
      reason:
        error instanceof Error ? error.message : 'Glue tabs could not be generated for this net',
    }
  }
}
