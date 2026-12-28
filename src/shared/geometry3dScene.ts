import type { Geometry3DTransform, Point3, SolidPrimitive3, Vector3 } from '../core/geometry3d/types'

export interface Geometry3DSourceParameters {
  readonly primitive: 'sphere3' | 'box3' | 'cylinder3' | 'cone3' | 'prism' | 'pyramid'
  readonly center: Point3
  readonly radius?: number
  readonly size?: Vector3
  readonly height?: number
  readonly sideCount?: number
}

export interface Geometry3DSceneObject {
  readonly id: string
  readonly name: string
  readonly color: string
  readonly geometry: SolidPrimitive3
  /** Original design parameters for editing and reliable inspector labels. */
  readonly parameters: Geometry3DSourceParameters
  readonly transform: Geometry3DTransform
}
