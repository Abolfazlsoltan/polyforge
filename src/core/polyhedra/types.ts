/**
 * Pure geometry types for polyhedra.
 * No Three.js or DOM dependencies.
 */

export type Vec3 = readonly [number, number, number];

/** Indexed face (polygon). Indices refer to the vertices array. */
export type Face = readonly number[];

export interface PolyhedronData {
  /** Human-readable name */
  readonly name: string;
  /** 3D vertex positions */
  readonly vertices: readonly Vec3[];
  /** Faces as lists of vertex indices (consistent outward winding) */
  readonly faces: readonly Face[];
}
