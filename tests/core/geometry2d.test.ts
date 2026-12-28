import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createCircle2,
  createLine2,
  createPolygon2,
  createRegularPolygon2,
  createSegment2,
  createTriangle2,
  distanceBetweenPoints,
  lineThroughPoints,
  normalizeVector2,
} from '../../src/core/geometry2d/primitives'
import {
  angleBisectorRay2,
  intersectCircles2,
  intersectLineCircle2,
  intersectLines2,
  intersectSegments2,
  midpoint,
  perpendicularLineThrough,
} from '../../src/core/geometry2d/constructions'
import {
  measureAngleAtPoint2,
  measureAngleBetweenVectors2,
  measureCircle2,
  measurePolygon2,
  measureRegularPolygon2,
  measureTriangle2,
} from '../../src/core/geometry2d/measurements'
import { Geometry2DError } from '../../src/core/geometry2d/types'

describe('2D primitive construction', () => {
  it('creates a normalized line through two points', () => {
    const line = lineThroughPoints([0, 0], [3, 4])
    assert.equal(line.kind, 'line')
    assert.ok(Math.abs(Math.hypot(...line.direction) - 1) < 1e-12)
    assert.equal(line.direction[0], 0.6)
    assert.equal(line.direction[1], 0.8)
  })

  it('creates a regular polygon around its requested center', () => {
    const hexagon = createRegularPolygon2([2, -1], 2, 6)
    const measured = measurePolygon2(hexagon)
    assert.equal(hexagon.vertices.length, 6)
    assert.ok(Math.abs(measured.centroid[0] - 2) < 1e-9)
    assert.ok(Math.abs(measured.centroid[1] + 1) < 1e-9)
    for (const vertex of hexagon.vertices) {
      assert.ok(Math.abs(distanceBetweenPoints(vertex, [2, -1]) - 2) < 1e-9)
    }
  })

  it('accepts clockwise and counter-clockwise simple polygons', () => {
    const ccw = createPolygon2([[0, 0], [2, 0], [2, 1], [0, 1]])
    const cw = createPolygon2([[0, 0], [0, 1], [2, 1], [2, 0]])
    assert.ok(measurePolygon2(ccw).signedArea > 0)
    assert.ok(measurePolygon2(cw).signedArea < 0)
    assert.deepEqual(measurePolygon2(ccw).centroid, [1, 0.5])
    assert.deepEqual(measurePolygon2(cw).centroid, [1, 0.5])
  })

  it('keeps area and centroid stable for large translations', () => {
    const offset = 1e12
    const polygon = createPolygon2([
      [offset, offset],
      [offset + 2, offset],
      [offset + 2, offset + 1],
      [offset, offset + 1],
    ])
    const measured = measurePolygon2(polygon)
    assert.ok(Math.abs(measured.area - 2) < 1e-9)
    assert.deepEqual(measured.centroid, [offset + 1, offset + 0.5])
  })

  it('measures polygons smaller than the default unit scale', () => {
    const polygon = createPolygon2([[0, 0], [1e-5, 0], [1e-5, 1e-5], [0, 1e-5]])
    const measured = measurePolygon2(polygon)
    assert.ok(Math.abs(measured.area - 1e-10) < 1e-20)
    assert.ok(Math.abs(measured.centroid[0] - 5e-6) < 1e-12)
    assert.ok(Math.abs(measured.centroid[1] - 5e-6) < 1e-12)
  })

  it('rejects invalid vectors, circles, polygons, and side counts', () => {
    assert.throws(() => normalizeVector2([0, 0]), Geometry2DError)
    assert.throws(() => createCircle2([0, 0], 0), Geometry2DError)
    assert.throws(() => createPolygon2([[0, 0], [2, 2], [0, 2], [2, 0]]), /self-intersect/)
    assert.throws(() => createPolygon2([[0, 0], [1, 0], [2, 0]]), /non-zero area/)
    assert.throws(() => createRegularPolygon2([0, 0], 1, 2), /vertex count/)
    assert.throws(() => createRegularPolygon2([0, 0], 1, 513), /512/)
    assert.throws(() => measureRegularPolygon2(513, 1), /512/)
    assert.throws(() => createSegment2([1, 1], [1, 1]), Geometry2DError)
    assert.throws(() => createTriangle2([0, 0], [1, 1], [2, 2]), Geometry2DError)
  })
})

describe('2D constructions and intersections', () => {
  it('constructs midpoints and perpendicular lines', () => {
    assert.deepEqual(midpoint([0, 0], [4, 2]), [2, 1])
    const horizontal = createLine2([0, 0], [1, 0])
    const vertical = perpendicularLineThrough(horizontal, [3, 0])
    assert.ok(Math.abs(vertical.direction[0]) < 1e-12)
    assert.ok(Math.abs(vertical.direction[1]) - 1 < 1e-12)
  })

  it('distinguishes intersecting, parallel, and coincident infinite lines', () => {
    const horizontal = createLine2([0, 0], [1, 0])
    const vertical = createLine2([2, -1], [0, 1])
    const parallel = createLine2([0, 1], [1, 0])
    const coincident = createLine2([3, 0], [1, 0])
    assert.deepEqual(intersectLines2(horizontal, vertical), { kind: 'point', point: [2, 0] })
    assert.deepEqual(intersectLines2(horizontal, parallel), { kind: 'parallel' })
    assert.deepEqual(intersectLines2(horizontal, coincident), { kind: 'coincident' })
  })

  it('handles segment crossings, disjoint segments, and collinear overlap', () => {
    const horizontal = createSegment2([0, 0], [4, 0])
    const crossing = createSegment2([2, -2], [2, 2])
    const disjoint = createSegment2([5, -1], [5, 1])
    const overlap = createSegment2([2, 0], [6, 0])
    assert.deepEqual(intersectSegments2(horizontal, crossing), {
      kind: 'point',
      point: [2, 0],
    })
    assert.deepEqual(intersectSegments2(horizontal, disjoint), { kind: 'none' })
    assert.deepEqual(intersectSegments2(horizontal, overlap), {
      kind: 'overlap',
      start: [2, 0],
      end: [4, 0],
    })
  })

  it('finds line-circle tangency and secant points', () => {
    const circle = createCircle2([0, 0], 2)
    const tangent = intersectLineCircle2(createLine2([0, 2], [1, 0]), circle)
    const secant = intersectLineCircle2(createLine2([-3, 0], [1, 0]), circle)
    assert.deepEqual(tangent, { kind: 'tangent', point: [0, 2] })
    assert.deepEqual(secant, { kind: 'two-points', points: [[-2, 0], [2, 0]] })
  })

  it('finds circle-circle intersections and coincidence', () => {
    const first = createCircle2([0, 0], 2)
    const second = createCircle2([2, 0], 2)
    const intersection = intersectCircles2(first, second)
    assert.equal(intersection.kind, 'two-points')
    if (intersection.kind === 'two-points') {
      assert.ok(Math.abs(intersection.points[0][0] - 1) < 1e-9)
      assert.ok(Math.abs(Math.abs(intersection.points[0][1]) - Math.sqrt(3)) < 1e-9)
    }
    assert.deepEqual(intersectCircles2(first, createCircle2([0, 0], 2)), { kind: 'coincident' })
  })

  it('keeps circle intersections scale-aware for small geometry', () => {
    const smallCircle = createCircle2([0, 0], 1e-6)
    const secant = intersectLineCircle2(createLine2([-2e-6, 0], [1, 0]), smallCircle)
    assert.equal(secant.kind, 'two-points')
    const secondCircle = createCircle2([1e-6, 0], 1e-6)
    assert.equal(intersectCircles2(smallCircle, secondCircle).kind, 'two-points')
  })

  it('measures a general angle and constructs its internal bisector', () => {
    const angle = measureAngleBetweenVectors2([1, 0], [0, 1])
    const atPoint = measureAngleAtPoint2([1, 0], [0, 0], [0, 1])
    assert.ok(Math.abs(angle.degrees - 90) < 1e-10)
    assert.ok(Math.abs(atPoint.radians - Math.PI / 2) < 1e-12)
    const bisector = angleBisectorRay2([0, 0], [1, 0], [0, 1])
    assert.ok(Math.abs(bisector.direction[0] - Math.SQRT1_2) < 1e-12)
    assert.ok(Math.abs(bisector.direction[1] - Math.SQRT1_2) < 1e-12)
    assert.throws(() => angleBisectorRay2([0, 0], [1, 0], [-1, 0]), /Opposite rays/)
  })
})

describe('2D measurements', () => {
  it('measures circles', () => {
    const measured = measureCircle2(createCircle2([0, 0], 2))
    assert.equal(measured.diameter, 4)
    assert.ok(Math.abs(measured.circumference - 4 * Math.PI) < 1e-12)
    assert.ok(Math.abs(measured.area - 4 * Math.PI) < 1e-12)
  })

  it('measures a 3-4-5 right triangle and classifies it', () => {
    const triangle = createTriangle2([0, 0], [4, 0], [0, 3])
    const measured = measureTriangle2(triangle)
    assert.deepEqual(measured.sideLengths, [5, 3, 4])
    assert.equal(measured.perimeter, 12)
    assert.equal(measured.area, 6)
    assert.equal(measured.sideClassification, 'scalene')
    assert.equal(measured.angleClassification, 'right')
    assert.ok(Math.abs(measured.anglesDegrees.reduce((sum, angle) => sum + angle, 0) - 180) < 1e-10)
  })

  it('classifies an equilateral triangle', () => {
    const triangle = createTriangle2([0, 0], [2, 0], [1, Math.sqrt(3)])
    const measured = measureTriangle2(triangle)
    assert.equal(measured.sideClassification, 'equilateral')
    assert.equal(measured.angleClassification, 'acute')
    for (const angle of measured.anglesDegrees) assert.ok(Math.abs(angle - 60) < 1e-9)
  })

  it('calculates regular hexagon metrics', () => {
    const measured = measureRegularPolygon2(6, 1)
    assert.ok(Math.abs(measured.sideLength - 1) < 1e-12)
    assert.ok(Math.abs(measured.perimeter - 6) < 1e-12)
    assert.ok(Math.abs(measured.area - 3 * Math.sqrt(3) / 2) < 1e-12)
    assert.ok(Math.abs(measured.inradius - Math.sqrt(3) / 2) < 1e-12)
    assert.ok(Math.abs(measured.interiorAngleDegrees - 120) < 1e-10)
    assert.ok(Math.abs(measured.exteriorAngleDegrees - 60) < 1e-10)
  })
})
