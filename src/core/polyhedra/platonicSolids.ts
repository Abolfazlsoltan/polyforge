/**
 * Renderer-independent canonical data for the five Platonic solids.
 * Coordinates are centered at the origin and scaled to unit circumradius.
 * Every face is an outward-wound polygon of vertex indices.
 */
export type Vec3 = readonly [x: number, y: number, z: number]

export interface PolyhedronData {
  readonly id: 'tetrahedron' | 'cube' | 'octahedron' | 'dodecahedron' | 'icosahedron'
  readonly name: string
  readonly vertices: readonly Vec3[]
  readonly faces: readonly (readonly number[])[]
}

const tetrahedronVertices: readonly Vec3[] = [
  [0.57735026919, 0.57735026919, 0.57735026919],
  [0.57735026919, -0.57735026919, -0.57735026919],
  [-0.57735026919, 0.57735026919, -0.57735026919],
  [-0.57735026919, -0.57735026919, 0.57735026919],
]

const tetrahedronFaces: readonly (readonly number[])[] = [
  [1, 0, 3],
  [2, 0, 1],
  [2, 1, 3],
  [3, 0, 2],
]

const cubeVertices: readonly Vec3[] = [
  [-0.57735026919, -0.57735026919, -0.57735026919],
  [-0.57735026919, -0.57735026919, 0.57735026919],
  [-0.57735026919, 0.57735026919, -0.57735026919],
  [-0.57735026919, 0.57735026919, 0.57735026919],
  [0.57735026919, -0.57735026919, -0.57735026919],
  [0.57735026919, -0.57735026919, 0.57735026919],
  [0.57735026919, 0.57735026919, -0.57735026919],
  [0.57735026919, 0.57735026919, 0.57735026919],
]

const cubeFaces: readonly (readonly number[])[] = [
  [2, 0, 1, 3],
  [4, 0, 2, 6],
  [5, 1, 0, 4],
  [6, 2, 3, 7],
  [7, 3, 1, 5],
  [7, 5, 4, 6],
]

const octahedronVertices: readonly Vec3[] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
]

const octahedronFaces: readonly (readonly number[])[] = [
  [2, 0, 5],
  [2, 1, 4],
  [3, 0, 4],
  [3, 1, 5],
  [4, 0, 2],
  [4, 1, 3],
  [5, 0, 3],
  [5, 1, 2],
]

const icosahedronVertices: readonly Vec3[] = [
  [0, -0.525731112119, -0.850650808352],
  [0, -0.525731112119, 0.850650808352],
  [0, 0.525731112119, -0.850650808352],
  [0, 0.525731112119, 0.850650808352],
  [-0.525731112119, -0.850650808352, 0],
  [-0.525731112119, 0.850650808352, 0],
  [0.525731112119, -0.850650808352, 0],
  [0.525731112119, 0.850650808352, 0],
  [-0.850650808352, 0, -0.525731112119],
  [-0.850650808352, 0, 0.525731112119],
  [0.850650808352, 0, -0.525731112119],
  [0.850650808352, 0, 0.525731112119],
]

const icosahedronFaces: readonly (readonly number[])[] = [
  [1, 9, 4],
  [2, 0, 8],
  [2, 8, 5],
  [3, 9, 1],
  [4, 0, 6],
  [5, 3, 7],
  [5, 8, 9],
  [5, 9, 3],
  [6, 0, 10],
  [6, 1, 4],
  [6, 10, 11],
  [7, 2, 5],
  [7, 3, 11],
  [8, 0, 4],
  [9, 8, 4],
  [10, 0, 2],
  [10, 2, 7],
  [11, 1, 6],
  [11, 3, 1],
  [11, 10, 7],
]

const dodecahedronVertices: readonly Vec3[] = [
  [-0.57735026919, -0.57735026919, -0.57735026919],
  [-0.57735026919, -0.57735026919, 0.57735026919],
  [-0.57735026919, 0.57735026919, -0.57735026919],
  [-0.57735026919, 0.57735026919, 0.57735026919],
  [0.57735026919, -0.57735026919, -0.57735026919],
  [0.57735026919, -0.57735026919, 0.57735026919],
  [0.57735026919, 0.57735026919, -0.57735026919],
  [0.57735026919, 0.57735026919, 0.57735026919],
  [0, -0.356822089773, -0.934172358963],
  [0, -0.356822089773, 0.934172358963],
  [0, 0.356822089773, -0.934172358963],
  [0, 0.356822089773, 0.934172358963],
  [-0.356822089773, -0.934172358963, 0],
  [-0.356822089773, 0.934172358963, 0],
  [0.356822089773, -0.934172358963, 0],
  [0.356822089773, 0.934172358963, 0],
  [-0.934172358963, 0, -0.356822089773],
  [-0.934172358963, 0, 0.356822089773],
  [0.934172358963, 0, -0.356822089773],
  [0.934172358963, 0, 0.356822089773],
]

const dodecahedronFaces: readonly (readonly number[])[] = [
  [3, 13, 2, 16, 17],
  [3, 17, 1, 9, 11],
  [5, 9, 1, 12, 14],
  [5, 14, 4, 18, 19],
  [6, 10, 2, 13, 15],
  [6, 18, 4, 8, 10],
  [10, 8, 0, 16, 2],
  [11, 9, 5, 19, 7],
  [14, 12, 0, 8, 4],
  [15, 13, 3, 11, 7],
  [17, 16, 0, 12, 1],
  [19, 18, 6, 15, 7],
]

export const tetrahedron: PolyhedronData = {
  id: 'tetrahedron',
  name: 'Tetrahedron',
  vertices: tetrahedronVertices,
  faces: tetrahedronFaces,
}

export const cube: PolyhedronData = {
  id: 'cube',
  name: 'Cube',
  vertices: cubeVertices,
  faces: cubeFaces,
}

export const octahedron: PolyhedronData = {
  id: 'octahedron',
  name: 'Octahedron',
  vertices: octahedronVertices,
  faces: octahedronFaces,
}

export const dodecahedron: PolyhedronData = {
  id: 'dodecahedron',
  name: 'Dodecahedron',
  vertices: dodecahedronVertices,
  faces: dodecahedronFaces,
}

export const icosahedron: PolyhedronData = {
  id: 'icosahedron',
  name: 'Icosahedron',
  vertices: icosahedronVertices,
  faces: icosahedronFaces,
}

export const platonicSolids: readonly PolyhedronData[] = [
  tetrahedron,
  cube,
  octahedron,
  dodecahedron,
  icosahedron,
]
