import type { SolidPrimitive3 } from '../core/geometry3d/types'

export interface Geometry3DSceneObject {
  readonly id: string
  readonly name: string
  readonly color: string
  readonly geometry: SolidPrimitive3
}
