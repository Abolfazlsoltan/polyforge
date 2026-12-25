import type { PolyhedronData, Vec3 } from './types';

const SQRT3 = Math.sqrt(3);
const PHI = (1 + Math.sqrt(5)) / 2; // golden ratio

/**
 * Regular tetrahedron.
 * Vertices are the alternate corners of a cube; scaled so circumradius = 1.
 */
export const tetrahedron: PolyhedronData = {
  name: 'Tetrahedron',
  vertices: [
    [1, 1, 1],
    [1, -1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
  ].map((v) => [v[0] / SQRT3, v[1] / SQRT3, v[2] / SQRT3] as Vec3),
  faces: [
    [0, 2, 1],
    [0, 1, 3],
    [0, 3, 2],
    [1, 2, 3],
  ],
};

/**
 * Cube (hexahedron).
 * Axis-aligned, circumradius = √3 ≈ 1.732 (edge length 2).
 */
export const cube: PolyhedronData = {
  name: 'Cube',
  vertices: [
    [-1, -1, -1],
    [1, -1, -1],
    [1, 1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
    [1, -1, 1],
    [1, 1, 1],
    [-1, 1, 1],
  ],
  faces: [
    [0, 1, 2, 3], // back
    [4, 7, 6, 5], // front
    [0, 4, 5, 1], // bottom
    [3, 2, 6, 7], // top
    [0, 3, 7, 4], // left
    [1, 5, 6, 2], // right
  ],
};

/**
 * Regular octahedron.
 * Circumradius = 1.
 */
export const octahedron: PolyhedronData = {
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
    [0, 2, 4],
    [2, 1, 4],
    [1, 3, 4],
    [3, 0, 4],
    [0, 5, 2],
    [2, 5, 1],
    [1, 5, 3],
    [3, 5, 0],
  ],
};

/**
 * Regular dodecahedron.
 * Uses golden ratio; circumradius ≈ 1.618 * √3 ≈ 2.80 (can be normalized later if needed).
 */
export const dodecahedron: PolyhedronData = {
  name: 'Dodecahedron',
  vertices: [
    // cube vertices
    [1, 1, 1],
    [1, 1, -1],
    [1, -1, 1],
    [1, -1, -1],
    [-1, 1, 1],
    [-1, 1, -1],
    [-1, -1, 1],
    [-1, -1, -1],
    // golden rectangle in xy
    [0, 1 / PHI, PHI],
    [0, 1 / PHI, -PHI],
    [0, -1 / PHI, PHI],
    [0, -1 / PHI, -PHI],
    // golden rectangle in yz
    [1 / PHI, PHI, 0],
    [1 / PHI, -PHI, 0],
    [-1 / PHI, PHI, 0],
    [-1 / PHI, -PHI, 0],
    // golden rectangle in zx
    [PHI, 0, 1 / PHI],
    [PHI, 0, -1 / PHI],
    [-PHI, 0, 1 / PHI],
    [-PHI, 0, -1 / PHI],
  ],
  faces: [
    [0, 8, 10, 2, 16],
    [0, 16, 17, 1, 12],
    [0, 12, 14, 4, 8],
    [1, 9, 11, 3, 17],
    [1, 14, 5, 19, 9],
    [2, 10, 6, 15, 13],
    [2, 13, 3, 17, 16],
    [3, 11, 7, 15, 13],
    [4, 14, 5, 19, 18],
    [4, 18, 6, 10, 8],
    [5, 19, 7, 11, 9],
    [6, 18, 19, 7, 15],
  ],
};

/**
 * Regular icosahedron.
 * Circumradius = 1 (after scaling).
 */
export const icosahedron: PolyhedronData = {
  name: 'Icosahedron',
  vertices: [
    [0, 1, PHI],
    [0, 1, -PHI],
    [0, -1, PHI],
    [0, -1, -PHI],
    [1, PHI, 0],
    [1, -PHI, 0],
    [-1, PHI, 0],
    [-1, -PHI, 0],
    [PHI, 0, 1],
    [PHI, 0, -1],
    [-PHI, 0, 1],
    [-PHI, 0, -1],
  ].map((v) => {
    const len = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
    return [v[0] / len, v[1] / len, v[2] / len] as Vec3;
  }),
  faces: [
    [0, 2, 8],
    [0, 8, 4],
    [0, 4, 6],
    [0, 6, 10],
    [0, 10, 2],
    [1, 9, 3],
    [1, 3, 11],
    [1, 11, 7],
    [1, 7, 5],
    [1, 5, 9],
    [2, 10, 7],
    [2, 7, 5],
    [2, 5, 8],
    [3, 9, 8],
    [3, 8, 5],
    [3, 11, 10],
    [4, 8, 9],
    [4, 9, 1],
    [4, 1, 6],
    [6, 11, 10],
  ],
};

export const PLATONIC_SOLIDS: readonly PolyhedronData[] = [
  tetrahedron,
  cube,
  octahedron,
  dodecahedron,
  icosahedron,
];
