export type SelectionEdge = readonly [start: number, end: number]

function validateFaces(faces: readonly (readonly number[])[]): void {
  faces.forEach((face, faceIndex) => {
    if (face.length < 3) {
      throw new RangeError(`Face ${faceIndex} must contain at least three vertices`)
    }

    const uniqueVertices = new Set<number>()
    for (const vertexIndex of face) {
      if (!Number.isInteger(vertexIndex) || vertexIndex < 0) {
        throw new RangeError(
          `Face ${faceIndex} contains an invalid vertex index: ${vertexIndex}`,
        )
      }
      if (uniqueVertices.has(vertexIndex)) {
        throw new RangeError(`Face ${faceIndex} repeats vertex index ${vertexIndex}`)
      }
      uniqueVertices.add(vertexIndex)
    }
  })
}

/**
 * Maps each fan-triangulated Three.js triangle back to its source polygon face.
 * The order must match createPolyhedronGeometry's face-by-face triangulation.
 */
export function createTriangleToFaceMap(
  faces: readonly (readonly number[])[],
): number[] {
  validateFaces(faces)

  const triangleToFace: number[] = []
  faces.forEach((face, faceIndex) => {
    for (let triangleIndex = 0; triangleIndex < face.length - 2; triangleIndex += 1) {
      triangleToFace.push(faceIndex)
    }
  })

  return triangleToFace
}

/** Returns each undirected polyhedron edge exactly once, in first-seen order. */
export function createUniqueEdges(
  faces: readonly (readonly number[])[],
): SelectionEdge[] {
  validateFaces(faces)

  const edges: SelectionEdge[] = []
  const seen = new Set<string>()

  for (const face of faces) {
    for (let index = 0; index < face.length; index += 1) {
      const first = face[index]
      const second = face[(index + 1) % face.length]
      const start = Math.min(first, second)
      const end = Math.max(first, second)
      const key = `${start}:${end}`

      if (!seen.has(key)) {
        seen.add(key)
        edges.push([start, end])
      }
    }
  }

  return edges
}
