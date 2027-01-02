import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createBox3,
  createBoxMesh3,
  createCone3,
  createCylinder3,
  createLine3,
  createPlane3,
  createRay3,
  createRegularPrismMesh3,
  createRegularPyramidMesh3,
  createSegment3,
  createSphere3,
  planeThroughPoints3,
} from '../../src/core/geometry3d/primitives'
import {
  angleBetweenVectors3,
  crossProduct3,
  distanceBetweenPoints3,
  normalizeVector3,
  projectVector3,
} from '../../src/core/geometry3d/vector'
import {
  intersectLinePlane3,
  intersectRayPlane3,
  intersectSegmentPlane3,
  relateLines3,
  relatePlanes3,
} from '../../src/core/geometry3d/intersections'
import {
  measureBox3,
  measureCone3,
  measureCylinder3,
  measurePolyhedralMesh3,
  measureSphere3,
} from '../../src/core/geometry3d/measurements'
import { sectionPolyhedralMesh3 } from '../../src/core/geometry3d/sections'
import {
  composeTransforms3,
  identityMatrix4,
  objectTransformMatrix4,
  rotationAroundAxisMatrix4,
  rotationAxisMatrix4,
  scaleMatrix4,
  transformPoint3,
  transformVector3,
  translationMatrix4,
} from '../../src/core/geometry3d/transformations'
import { Geometry3DError } from '../../src/core/geometry3d/types'

describe('3D vector mathematics', () => {
  it('calculates lengths, distances, dot and cross products, and projections', () => {
    assert.equal(distanceBetweenPoints3([0, 0, 0], [2, 3, 6]), 7)
    assert.deepEqual(crossProduct3([1, 0, 0], [0, 1, 0]), [0, 0, 1])
    assert.equal(normalizeVector3([0, 3, 4])[1], 0.6)
    assert.deepEqual(projectVector3([3, 4, 0], [1, 0, 0]), [3, 0, 0])
    assert.ok(Math.abs(angleBetweenVectors3([1, 0, 0], [0, 1, 0]).degrees - 90) < 1e-10)
    assert.throws(() => normalizeVector3([0, 0, 0]), Geometry3DError)
  })
})

describe('3D primitive construction', () => {
  it('constructs normalized lines, rays, segments, and planes', () => {
    const line = createLine3([1, 2, 3], [0, 3, 4])
    const ray = createRay3([0, 0, 0], [0, 0, 2])
    const segment = createSegment3([0, 0, 0], [0, 0, 5])
    const plane = planeThroughPoints3([0, 0, 1], [1, 0, 1], [0, 1, 1])
    assert.deepEqual(line.direction, [0, 0.6, 0.8])
    assert.deepEqual(ray.direction, [0, 0, 1])
    assert.equal(segment.length, 5)
    assert.deepEqual(plane.normal, [0, 0, 1])
    assert.throws(() => planeThroughPoints3([0, 0, 0], [1, 1, 1], [2, 2, 2]), Geometry3DError)
    assert.throws(() => createSegment3([0, 0, 0], [0, 0, 0]), Geometry3DError)
  })

  it('rejects invalid analytic solid parameters and non-finite anchors', () => {
    assert.throws(() => createSphere3([0, 0, 0], 0), Geometry3DError)
    assert.throws(() => createSegment3([-1e308, 0, 0], [1e308, 0, 0]), Geometry3DError)
    assert.throws(() => createCylinder3([0, 0, 0], [0, 0, 0], 1), Geometry3DError)
    assert.throws(() => createCone3([0, 0, 0], [0, 0, 2], -1), Geometry3DError)
    assert.throws(() => createBox3([0, 0, 0], [1, 0, 1]), Geometry3DError)
    assert.throws(() => createLine3([Number.NaN, 0, 0], [1, 0, 0]), Geometry3DError)
    assert.throws(() => createPlane3([0, 0, 0], [0, 0, 0]), Geometry3DError)
  })
})

describe('3D intersections and relations', () => {
  const horizontalPlane = createPlane3([0, 0, 0], [0, 0, 1])

  it('classifies line-plane point, parallel, and contained cases', () => {
    assert.deepEqual(
      intersectLinePlane3(createLine3([0, 0, -2], [0, 0, 1]), horizontalPlane),
      { kind: 'point', point: [0, 0, 0], parameter: 2 },
    )
    assert.deepEqual(
      intersectLinePlane3(createLine3([0, 0, 2], [1, 0, 0]), horizontalPlane),
      { kind: 'parallel' },
    )
    assert.deepEqual(
      intersectLinePlane3(createLine3([1, 2, 0], [1, 0, 0]), horizontalPlane),
      { kind: 'contained' },
    )
  })

  it('limits ray and segment intersections to their finite domains', () => {
    assert.deepEqual(
      intersectRayPlane3(createRay3([0, 0, 1], [0, 0, 1]), horizontalPlane),
      { kind: 'none' },
    )
    assert.deepEqual(
      intersectSegmentPlane3(createSegment3([0, 0, -1], [0, 0, 1]), horizontalPlane),
      { kind: 'point', point: [0, 0, 0], parameter: 1 },
    )
    assert.deepEqual(
      intersectSegmentPlane3(createSegment3([0, 0, 1], [0, 0, 2]), horizontalPlane),
      { kind: 'none' },
    )
  })

  it('classifies intersecting, parallel, and coincident planes', () => {
    const xPlane = createPlane3([2, 0, 0], [1, 0, 0])
    const yPlane = createPlane3([0, 3, 0], [0, 1, 0])
    assert.deepEqual(relatePlanes3(horizontalPlane, createPlane3([0, 0, 2], [0, 0, 1])), {
      kind: 'parallel',
    })
    assert.deepEqual(relatePlanes3(horizontalPlane, createPlane3([0, 0, 0], [0, 0, -1])), {
      kind: 'coincident',
    })
    const relation = relatePlanes3(xPlane, yPlane)
    assert.equal(relation.kind, 'intersection')
    if (relation.kind === 'intersection') {
      assert.ok(Math.abs(relation.line.point[0] - 2) < 1e-10)
      assert.ok(Math.abs(relation.line.point[1] - 3) < 1e-10)
      assert.ok(Math.abs(Math.abs(relation.line.direction[2]) - 1) < 1e-10)
    }
  })

  it('classifies intersecting, parallel, coincident, and skew lines', () => {
    const xAxis = createLine3([0, 0, 0], [1, 0, 0])
    const yAxisAtX2 = createLine3([2, -1, 0], [0, 1, 0])
    const parallel = createLine3([0, 2, 0], [1, 0, 0])
    const coincident = createLine3([5, 0, 0], [-1, 0, 0])
    const skew = createLine3([0, 0, 2], [0, 1, 0])

    assert.deepEqual(relateLines3(xAxis, yAxisAtX2), {
      kind: 'intersection',
      point: [2, 0, 0],
    })
    assert.equal(relateLines3(xAxis, parallel).kind, 'parallel')
    assert.equal(relateLines3(xAxis, coincident).kind, 'coincident')
    const relation = relateLines3(xAxis, skew)
    assert.equal(relation.kind, 'skew')
    if (relation.kind === 'skew') {
      assert.equal(relation.distance, 2)
      assert.deepEqual(relation.closestPoints, [[0, 0, 0], [0, 0, 2]])
    }
  })
})

describe('3D solid measurements', () => {
  it('measures a sphere without rounding its exact results', () => {
    const measured = measureSphere3(createSphere3([1, 2, 3], 3))
    assert.ok(Math.abs(measured.surfaceArea - 36 * Math.PI) < 1e-10)
    assert.ok(Math.abs(measured.volume - 36 * Math.PI) < 1e-10)
    assert.deepEqual(measured.centroid, [1, 2, 3])
    assert.throws(() => measureSphere3(createSphere3([0, 0, 0], 1e200)), /overflowed/)
  })

  it('measures an axis-aligned box', () => {
    const measured = measureBox3(createBox3([1, 2, 3], [2, 3, 4]))
    assert.equal(measured.surfaceArea, 52)
    assert.equal(measured.volume, 24)
    assert.deepEqual(measured.centroid, [1, 2, 3])
  })

  it('measures a cylinder and a right cone', () => {
    const cylinder = measureCylinder3(createCylinder3([0, 0, 0], [0, 0, 5], 2))
    assert.ok(Math.abs(cylinder.surfaceArea - 28 * Math.PI) < 1e-10)
    assert.ok(Math.abs(cylinder.volume - 20 * Math.PI) < 1e-10)
    assert.deepEqual(cylinder.centroid, [0, 0, 2.5])

    const cone = measureCone3(createCone3([0, 0, 4], [0, 0, 0], 3))
    assert.ok(Math.abs(cone.surfaceArea - 24 * Math.PI) < 1e-10)
    assert.ok(Math.abs(cone.volume - 12 * Math.PI) < 1e-10)
    assert.deepEqual(cone.centroid, [0, 0, 1])
  })

  it('measures a box mesh, including a translated centroid', () => {
    const box = createBoxMesh3('box', 'Box', createBox3([10, -5, 2], [2, 4, 6]))
    const measured = measurePolyhedralMesh3(box)
    assert.equal(measured.vertexCount, 8)
    assert.equal(measured.edgeCount, 12)
    assert.equal(measured.faceCount, 6)
    assert.equal(measured.surfaceArea, 88)
    assert.equal(measured.volume, 48)
    assert.deepEqual(measured.centroid, [10, -5, 2])
  })

  it('keeps mesh area, volume, and centroid stable under large translation', () => {
    const offset = 1e12
    const box = createBoxMesh3(
      'translated-box',
      'Translated box',
      createBox3([offset, -offset, offset], [2, 4, 6]),
    )
    const measured = measurePolyhedralMesh3(box)
    assert.equal(measured.surfaceArea, 88)
    assert.equal(measured.volume, 48)
    assert.deepEqual(measured.centroid, [offset, -offset, offset])
  })

  it('builds and measures a regular hexagonal prism', () => {
    const prism = createRegularPrismMesh3('hex-prism', 'Hexagonal prism', [0, 0, 0], 1, 6, 2)
    const measured = measurePolyhedralMesh3(prism)
    assert.equal(measured.vertexCount, 12)
    assert.equal(measured.edgeCount, 18)
    assert.equal(measured.faceCount, 8)
    assert.ok(Math.abs(measured.volume - 3 * Math.sqrt(3)) < 1e-10)
    assert.ok(Math.abs(measured.surfaceArea - (12 + 3 * Math.sqrt(3))) < 1e-10)
    assert.ok(Math.abs(measured.centroid[2] - 1) < 1e-10)
  })

  it('builds a prism along a non-axis-aligned direction', () => {
    const center: readonly [number, number, number] = [2, -1, 4]
    const axis = normalizeVector3([1, 2, 3])
    const prism = createRegularPrismMesh3(
      'tilted-prism',
      'Tilted prism',
      center,
      1.5,
      5,
      2,
      [1, 2, 3],
    )
    const measured = measurePolyhedralMesh3(prism)
    assert.ok(Math.abs(measured.centroid[0] - (center[0] + axis[0])) < 1e-9)
    assert.ok(Math.abs(measured.centroid[1] - (center[1] + axis[1])) < 1e-9)
    assert.ok(Math.abs(measured.centroid[2] - (center[2] + axis[2])) < 1e-9)
  })

  it('builds and measures a square pyramid', () => {
    const pyramid = createRegularPyramidMesh3('square-pyramid', 'Square pyramid', [0, 0, 0], Math.sqrt(2), 4, 3)
    const measured = measurePolyhedralMesh3(pyramid)
    assert.equal(measured.vertexCount, 5)
    assert.equal(measured.edgeCount, 8)
    assert.equal(measured.faceCount, 5)
    assert.ok(Math.abs(measured.volume - 4) < 1e-10)
    assert.ok(Math.abs(measured.surfaceArea - (4 + 4 * Math.sqrt(10))) < 1e-10)
    assert.ok(Math.abs(measured.centroid[2] - 0.75) < 1e-10)
  })

  it('rejects open meshes and inconsistent winding', () => {
    const box = createBoxMesh3('box', 'Box', createBox3([0, 0, 0], [2, 2, 2]))
    assert.throws(() => measurePolyhedralMesh3({ ...box, faces: box.faces.slice(1) }), /not closed/)
    const reversedFace = { ...box, faces: box.faces.map((face, index) => index === 0 ? [...face].reverse() : face) }
    assert.throws(() => measurePolyhedralMesh3(reversedFace), /winding is inconsistent/)
  })

  it('preserves absolute measures and centroid when every face is reversed', () => {
    const box = createBoxMesh3('box', 'Box', createBox3([3, -2, 5], [2, 4, 6]))
    const measured = measurePolyhedralMesh3({
      ...box,
      faces: box.faces.map((face) => [...face].reverse()),
    })
    assert.ok(measured.signedVolume < 0)
    assert.equal(measured.volume, 48)
    assert.equal(measured.surfaceArea, 88)
    assert.deepEqual(measured.centroid, [3, -2, 5])
  })

  it('rejects non-finite and non-manifold mesh data', () => {
    const box = createBoxMesh3('box', 'Box', createBox3([0, 0, 0], [2, 2, 2]))
    const nonFinite = {
      ...box,
      vertices: box.vertices.map((point, index) => index === 0 ? [Number.NaN, 0, 0] as const : point),
    }
    assert.throws(() => measurePolyhedralMesh3(nonFinite), /finite coordinates/)
    const nonManifold = { ...box, faces: [...box.faces, box.faces[0]] }
    assert.throws(() => measurePolyhedralMesh3(nonManifold), /non-manifold/)
  })
})

describe('Editable object transforms', () => {
  it('moves, rotates and uniformly scales around the object pivot', () => {
    const matrix = objectTransformMatrix4(
      [1, 0, 0],
      [2, 0, 0],
      [0, 0, Math.PI / 2],
      2,
    )
    const point = transformPoint3([2, 0, 0], matrix)
    assert.ok(Math.abs(point[0] - 3) < 1e-10)
    assert.ok(Math.abs(point[1] - 2) < 1e-10)
    assert.equal(point[2], 0)
    assert.throws(
      () => objectTransformMatrix4([0, 0, 0], [0, 0, 0], [0, 0, 0], 0),
      Geometry3DError,
    )
  })
})

describe('3D mesh plane sections', () => {
  const box = createBoxMesh3('section-box', 'Section box', createBox3([0, 0, 0], [2, 2, 2]))

  it('returns an ordered four-point loop through the middle of a box', () => {
    const section = sectionPolyhedralMesh3(box, createPlane3([0, 0, 0], [0, 1, 0]))
    assert.equal(section.kind, 'loop')
    if (section.kind !== 'loop') throw new Error('Expected a section loop')
    assert.equal(section.points.length, 4)
    for (const point of section.points) assert.ok(Math.abs(point[1]) < 1e-10)
  })

  it('retains a face-coincident boundary loop', () => {
    const section = sectionPolyhedralMesh3(box, createPlane3([0, 1, 0], [0, 1, 0]))
    assert.equal(section.kind, 'loop')
    if (section.kind !== 'loop') throw new Error('Expected a face loop')
    assert.equal(section.points.length, 4)
    for (const point of section.points) assert.ok(Math.abs(point[1] - 1) < 1e-10)
  })

  it('distinguishes an outside plane and a vertex tangent', () => {
    assert.deepEqual(
      sectionPolyhedralMesh3(box, createPlane3([0, 2, 0], [0, 1, 0])),
      { kind: 'none', points: [] },
    )
    const tangent = sectionPolyhedralMesh3(box, createPlane3([1, 1, 1], [1, 1, 1]))
    assert.equal(tangent.kind, 'tangent')
    if (tangent.kind !== 'tangent') throw new Error('Expected a tangent contact')
    assert.equal(tangent.points.length, 1)
    assert.deepEqual(tangent.points[0], [1, 1, 1])
  })

  it('rejects open or invalid meshes before section construction', () => {
    const open = { ...box, faces: box.faces.slice(1) }
    assert.throws(() => sectionPolyhedralMesh3(open, createPlane3([0, 0, 0], [0, 1, 0])), /not closed/)
  })
})

describe('3D transformation matrices', () => {
  it('translates, scales, and rotates points and vectors', () => {
    assert.deepEqual(transformPoint3([1, 2, 3], identityMatrix4()), [1, 2, 3])
    assert.deepEqual(transformPoint3([1, 2, 3], translationMatrix4([4, -1, 2])), [5, 1, 5])
    assert.deepEqual(transformPoint3([1, 2, 3], scaleMatrix4([2, 3, 4])), [2, 6, 12])
    const rotated = transformVector3([1, 0, 0], rotationAxisMatrix4([0, 0, 1], Math.PI / 2))
    assert.ok(Math.abs(rotated[0]) < 1e-12)
    assert.ok(Math.abs(rotated[1] - 1) < 1e-12)
    assert.equal(rotated[2], 0)
  })

  it('composes transforms in the documented application order and rotates around a pivot', () => {
    const combined = composeTransforms3(
      translationMatrix4([1, 0, 0]),
      rotationAxisMatrix4([0, 0, 1], Math.PI / 2),
    )
    const point = transformPoint3([1, 0, 0], combined)
    assert.ok(Math.abs(point[0]) < 1e-12)
    assert.ok(Math.abs(point[1] - 2) < 1e-12)
    const aroundPivot = rotationAroundAxisMatrix4([1, 0, 0], [0, 0, 1], Math.PI / 2)
    const rotated = transformPoint3([2, 0, 0], aroundPivot)
    assert.ok(Math.abs(rotated[0] - 1) < 1e-12)
    assert.ok(Math.abs(rotated[1] - 1) < 1e-12)
    assert.equal(rotated[2], 0)
  })
})


import { validateConvexPolyhedralMesh3 } from '../../src/core/geometry3d/meshValidation'

describe('Convex polyhedral mesh preflight', () => {
  it('accepts convex closed boxes with either consistent global winding', () => {
    const box = createBoxMesh3('convex-box', 'Convex box', createBox3([0, 0, 0], [2, 2, 2]))
    const valid = validateConvexPolyhedralMesh3(box)
    assert.equal(valid.status, 'valid')
    if (valid.status === 'valid') {
      assert.equal(valid.vertexCount, 8)
      assert.equal(valid.faceCount, 6)
      assert.ok(valid.signedVolume > 0)
    }

    const reversed = validateConvexPolyhedralMesh3({
      ...box,
      faces: box.faces.map((face) => [...face].reverse()),
    })
    assert.equal(reversed.status, 'valid')
  })

  it('reports non-planar polygon faces with face and vertex indices', () => {
    const box = createBoxMesh3('warped-box', 'Warped box', createBox3([0, 0, 0], [2, 2, 2]))
    const vertices = box.vertices.map((point, index) =>
      index === 2 ? [point[0], point[1], point[2] + 0.25] as const : point,
    )
    const result = validateConvexPolyhedralMesh3({ ...box, vertices })
    assert.equal(result.status, 'invalid')
    if (result.status === 'invalid') {
      assert.equal(result.issues[0].code, 'non-planar-face')
      assert.equal(typeof result.issues[0].faceIndex, 'number')
      assert.equal(typeof result.issues[0].vertexIndex, 'number')
    }
  })

  it('rejects a closed concave prism as a Boolean operand', () => {
    const polygon: readonly (readonly [number, number])[] = [
      [0, 0], [2, 0], [2, 2], [1, 1], [0, 2],
    ]
    const vertices = [
      ...polygon.map(([x, y]) => [x, y, 0] as const),
      ...polygon.map(([x, y]) => [x, y, 1] as const),
    ]
    const faces: number[][] = [
      [4, 3, 2, 1, 0],
      [5, 6, 7, 8, 9],
      ...polygon.map((_, index) => {
        const next = (index + 1) % polygon.length
        return [index, next, polygon.length + next, polygon.length + index]
      }),
    ]
    const result = validateConvexPolyhedralMesh3({
      kind: 'polyhedral-mesh3',
      id: 'concave-prism',
      name: 'Concave prism',
      vertices,
      faces,
    })
    assert.equal(result.status, 'invalid')
    if (result.status === 'invalid') assert.equal(result.issues[0].code, 'non-convex')
  })

  it('reports existing closed-manifold validation failures without throwing', () => {
    const box = createBoxMesh3('open-box', 'Open box', createBox3([0, 0, 0], [2, 2, 2]))
    const result = validateConvexPolyhedralMesh3({ ...box, faces: box.faces.slice(1) })
    assert.equal(result.status, 'invalid')
    if (result.status === 'invalid') assert.equal(result.issues[0].code, 'invalid-mesh')
  })
})
