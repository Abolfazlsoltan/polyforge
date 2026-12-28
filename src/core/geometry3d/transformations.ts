import {
  Geometry3DError,
  type Matrix4Tuple,
  type Point3,
  type Vector3,
} from './types'
import { normalizeVector3 } from './vector'

function assertFiniteMatrix4(matrix: Matrix4Tuple): void {
  if (matrix.length !== 16 || matrix.some((value) => !Number.isFinite(value))) {
    throw new Geometry3DError('Transform matrix must contain sixteen finite values')
  }
}

export function identityMatrix4(): Matrix4Tuple {
  return [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ]
}

/** Multiply column-major matrices. The returned matrix applies right first, then left. */
export function multiplyMatrix4(left: Matrix4Tuple, right: Matrix4Tuple): Matrix4Tuple {
  assertFiniteMatrix4(left)
  assertFiniteMatrix4(right)
  const result = new Array<number>(16).fill(0)
  for (let column = 0; column < 4; column += 1) {
    for (let row = 0; row < 4; row += 1) {
      for (let k = 0; k < 4; k += 1) {
        result[column * 4 + row] += left[k * 4 + row] * right[column * 4 + k]
      }
    }
  }
  return result as unknown as Matrix4Tuple
}

/** Compose transforms in application order: first is applied first, last is applied last. */
export function composeTransforms3(...transforms: readonly Matrix4Tuple[]): Matrix4Tuple {
  if (transforms.length === 0) return identityMatrix4()
  return transforms.reduce((result, next) => multiplyMatrix4(next, result), identityMatrix4())
}

export function translationMatrix4(offset: Vector3): Matrix4Tuple {
  if (offset.some((value) => !Number.isFinite(value))) {
    throw new Geometry3DError('Translation must contain finite values')
  }
  return [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    offset[0], offset[1], offset[2], 1,
  ]
}

export function scaleMatrix4(scale: Vector3): Matrix4Tuple {
  if (scale.some((value) => !Number.isFinite(value) || value === 0)) {
    throw new Geometry3DError('Scale components must be finite and non-zero')
  }
  return [
    scale[0], 0, 0, 0,
    0, scale[1], 0, 0,
    0, 0, scale[2], 0,
    0, 0, 0, 1,
  ]
}

/** Rodrigues rotation matrix about an axis through the origin. */
export function rotationAxisMatrix4(axis: Vector3, angleRadians: number): Matrix4Tuple {
  if (!Number.isFinite(angleRadians)) throw new Geometry3DError('Rotation angle must be finite')
  const [x, y, z] = normalizeVector3(axis)
  const cosine = Math.cos(angleRadians)
  const sine = Math.sin(angleRadians)
  const t = 1 - cosine

  const m00 = t * x * x + cosine
  const m01 = t * x * y - sine * z
  const m02 = t * x * z + sine * y
  const m10 = t * x * y + sine * z
  const m11 = t * y * y + cosine
  const m12 = t * y * z - sine * x
  const m20 = t * x * z - sine * y
  const m21 = t * y * z + sine * x
  const m22 = t * z * z + cosine

  return [
    m00, m10, m20, 0,
    m01, m11, m21, 0,
    m02, m12, m22, 0,
    0, 0, 0, 1,
  ]
}

/**
 * Build an editable object transform about its geometric pivot.
 * Rotation components are radians; scale is strictly positive and uniform.
 */
export function objectTransformMatrix4(
  pivot: Point3,
  translation: Vector3,
  rotationRadians: Vector3,
  uniformScale: number,
): Matrix4Tuple {
  if (!Number.isFinite(uniformScale) || uniformScale <= 0) {
    throw new Geometry3DError('Uniform scale must be finite and positive')
  }
  if ([...pivot, ...translation, ...rotationRadians].some((value) => !Number.isFinite(value))) {
    throw new Geometry3DError('Object transform values must be finite')
  }

  const rotateX = rotationAxisMatrix4([1, 0, 0], rotationRadians[0])
  const rotateY = rotationAxisMatrix4([0, 1, 0], rotationRadians[1])
  const rotateZ = rotationAxisMatrix4([0, 0, 1], rotationRadians[2])
  return composeTransforms3(
    translationMatrix4([-pivot[0], -pivot[1], -pivot[2]]),
    scaleMatrix4([uniformScale, uniformScale, uniformScale]),
    rotateX,
    rotateY,
    rotateZ,
    translationMatrix4([
      pivot[0] + translation[0],
      pivot[1] + translation[1],
      pivot[2] + translation[2],
    ]),
  )
}

/** Build a transform that rotates points around an axis passing through pivot. */
export function rotationAroundAxisMatrix4(
  pivot: Point3,
  axis: Vector3,
  angleRadians: number,
): Matrix4Tuple {
  if (pivot.some((value) => !Number.isFinite(value))) {
    throw new Geometry3DError('Rotation pivot must be finite')
  }
  const rotate = rotationAxisMatrix4(axis, angleRadians)
  return composeTransforms3(
    translationMatrix4([-pivot[0], -pivot[1], -pivot[2]]),
    rotate,
    translationMatrix4(pivot),
  )
}

/** Apply a homogeneous transform to a point (translation is included). */
export function transformPoint3(point: Point3, matrix: Matrix4Tuple): Point3 {
  assertFiniteMatrix4(matrix)
  if (point.some((value) => !Number.isFinite(value))) {
    throw new Geometry3DError('Point must contain finite coordinates')
  }
  const x = point[0]
  const y = point[1]
  const z = point[2]
  const transformedX = matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12]
  const transformedY = matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13]
  const transformedZ = matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14]
  const w = matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15]
  if (!Number.isFinite(w) || Math.abs(w) <= 1e-12) {
    throw new Geometry3DError('Point transform produced an invalid homogeneous coordinate')
  }
  const result: Point3 = [transformedX / w, transformedY / w, transformedZ / w]
  if (result.some((value) => !Number.isFinite(value))) {
    throw new Geometry3DError('Point transform produced a non-finite coordinate')
  }
  return result
}

/** Apply only the linear 3×3 part of a transform to a vector. */
export function transformVector3(vector: Vector3, matrix: Matrix4Tuple): Vector3 {
  assertFiniteMatrix4(matrix)
  if (vector.some((value) => !Number.isFinite(value))) {
    throw new Geometry3DError('Vector must contain finite coordinates')
  }
  const result: Vector3 = [
    matrix[0] * vector[0] + matrix[4] * vector[1] + matrix[8] * vector[2],
    matrix[1] * vector[0] + matrix[5] * vector[1] + matrix[9] * vector[2],
    matrix[2] * vector[0] + matrix[6] * vector[1] + matrix[10] * vector[2],
  ]
  if (result.some((value) => !Number.isFinite(value))) {
    throw new Geometry3DError('Vector transform produced a non-finite coordinate')
  }
  return result
}
