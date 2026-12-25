import * as THREE from 'three'
import type { PolyhedronDefinition } from '../core/polyhedra/platonicSolids'

/**
 * Converts renderer-independent polyhedron data into a Three.js buffer geometry.
 * Polygon faces are fan-triangulated here so the canonical core data stays intact.
 */
export function createPolyhedronGeometry(
  polyhedron: PolyhedronDefinition,
): THREE.BufferGeometry {
  if (polyhedron.vertices.length < 3) {
    throw new RangeError('A polyhedron must contain at least three vertices')
  }

  const positions = new Float32Array(polyhedron.vertices.length * 3)

  polyhedron.vertices.forEach(([x, y, z], index) => {
    const offset = index * 3
    positions[offset] = x
    positions[offset + 1] = y
    positions[offset + 2] = z
  })

  const indices: number[] = []

  for (const face of polyhedron.faces) {
    if (face.length < 3) {
      throw new RangeError('Every polyhedron face must contain at least three vertices')
    }

    const first = face[0]

    for (const vertexIndex of face) {
      if (
        !Number.isInteger(vertexIndex) ||
        vertexIndex < 0 ||
        vertexIndex >= polyhedron.vertices.length
      ) {
        throw new RangeError(`Face references invalid vertex index: ${vertexIndex}`)
      }
    }

    for (let index = 1; index < face.length - 1; index += 1) {
      indices.push(first, face[index], face[index + 1])
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()

  return geometry
}
