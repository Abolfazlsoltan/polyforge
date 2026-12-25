/**
 * Renderer-independent mesh data for the five regular convex polyhedra.
 *
 * Face indices refer to `vertices` and are ordered counter-clockwise when
 * viewed from outside, so their cross products point away from the origin.
 * Coordinates are centered at the origin; dimensions are arbitrary units.
 */
export type PlatonicSolidId =
  | 'tetrahedron'
  | 'cube'
  | 'octahedron'
  | 'dodecahedron'
  | 'icosahedron'

export type Vector3Tuple = readonly [x: number, y: number, z: number]
export type PolyhedronFace = readonly number[]

export interface PolyhedronDefinition {
  readonly id: PlatonicSolidId
  readonly name: string
  readonly vertices: readonly Vector3Tuple[]
  readonly faces: readonly PolyhedronFace[]
}

const PHI = (1 + Math.sqrt(5)) / 2
const INVERSE_PHI = 1 / PHI

/** The canonical indexed geometry for all five Platonic solids. */
export const PLATONIC_SOLIDS = {
  tetrahedron: {
    id: 'tetrahedron',
    name: 'Tetrahedron',
    vertices: [
      [1, 1, 1],
      [1, -1, -1],
      [-1, 1, -1],
      [-1, -1, 1],
    ],
    faces: [
      [2, 0, 1],
      [1, 0, 3],
      [3, 0, 2],
      [2, 1, 3],
    ],
  },
  cube: {
    id: 'cube',
    name: 'Cube',
    vertices: [
      [-1, -1, -1],
      [-1, -1, 1],
      [-1, 1, -1],
      [-1, 1, 1],
      [1, -1, -1],
      [1, -1, 1],
      [1, 1, -1],
      [1, 1, 1],
    ],
    faces: [
      [2, 0, 1, 3],
      [1, 0, 4, 5],
      [4, 0, 2, 6],
      [3, 1, 5, 7],
      [6, 2, 3, 7],
      [5, 4, 6, 7],
    ],
  },
  octahedron: {
    id: 'octahedron',
    name: 'Octahedron',
    vertices: [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ],
    faces: [
      [4, 0, 2],
      [2, 0, 5],
      [3, 0, 4],
      [5, 0, 3],
      [2, 1, 4],
      [5, 1, 2],
      [4, 1, 3],
      [3, 1, 5],
    ],
  },
  dodecahedron: {
    id: 'dodecahedron',
    name: 'Dodecahedron',
    vertices: [
      [-1, -1, -1],
      [-1, -1, 1],
      [-1, 1, -1],
      [-1, 1, 1],
      [1, -1, -1],
      [1, -1, 1],
      [1, 1, -1],
      [1, 1, 1],
      [0, -INVERSE_PHI, -PHI],
      [0, -INVERSE_PHI, PHI],
      [0, INVERSE_PHI, -PHI],
      [0, INVERSE_PHI, PHI],
      [-INVERSE_PHI, -PHI, 0],
      [-INVERSE_PHI, PHI, 0],
      [INVERSE_PHI, -PHI, 0],
      [INVERSE_PHI, PHI, 0],
      [-PHI, 0, -INVERSE_PHI],
      [-PHI, 0, INVERSE_PHI],
      [PHI, 0, -INVERSE_PHI],
      [PHI, 0, INVERSE_PHI],
    ],
    faces: [
      [17, 16, 0, 12, 1],
      [10, 8, 0, 16, 2],
      [14, 12, 0, 8, 4],
      [3, 17, 1, 9, 11],
      [5, 9, 1, 12, 14],
      [3, 13, 2, 16, 17],
      [6, 10, 2, 13, 15],
      [15, 13, 3, 11, 7],
      [5, 14, 4, 18, 19],
      [6, 18, 4, 8, 10],
      [11, 9, 5, 19, 7],
      [19, 18, 6, 15, 7],
    ],
  },
  icosahedron: {
    id: 'icosahedron',
    name: 'Icosahedron',
    vertices: [
      [0, -1, -PHI],
      [0, -1, PHI],
      [0, 1, -PHI],
      [0, 1, PHI],
      [-1, -PHI, 0],
      [-1, PHI, 0],
      [1, -PHI, 0],
      [1, PHI, 0],
      [-PHI, 0, -1],
      [-PHI, 0, 1],
      [PHI, 0, -1],
      [PHI, 0, 1],
    ],
    faces: [
      [2, 0, 8],
      [10, 0, 2],
      [4, 0, 6],
      [8, 0, 4],
      [6, 0, 10],
      [9, 1, 3],
      [3, 1, 11],
      [6, 1, 4],
      [4, 1, 9],
      [11, 1, 6],
      [7, 2, 5],
      [5, 2, 8],
      [10, 2, 7],
      [5, 3, 7],
      [9, 3, 5],
      [7, 3, 11],
      [8, 4, 9],
      [9, 5, 8],
      [11, 6, 10],
      [10, 7, 11],
    ],
  },
} as const satisfies Record<PlatonicSolidId, PolyhedronDefinition>

/** Returns one of the five canonical solids by its stable identifier. */
export function getPlatonicSolid(id: PlatonicSolidId): PolyhedronDefinition {
  return PLATONIC_SOLIDS[id]
}
