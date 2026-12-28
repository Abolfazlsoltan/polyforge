import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createGeometry3DObject,
  DEFAULT_GEOMETRY3D_PARAMETERS,
  measureGeometry3DObject,
} from '../../src/ui/drawing3d/geometry3dModel'

describe('Geometry Studio 3D primitive model', () => {
  it('creates a sphere with exact radius, position and measurements', () => {
    const object = createGeometry3DObject('s1', 'sphere3', {
      ...DEFAULT_GEOMETRY3D_PARAMETERS,
      center: [2, -1, 4],
      radius: 3,
    }, '#5eead4')
    assert.equal(object.name, 'Sphere')
    assert.equal(object.geometry.kind, 'sphere3')
    assert.deepEqual(measureGeometry3DObject(object).map(item => item.label), [
      'Radius', 'Diameter', 'Surface area', 'Volume', 'Centroid',
      'Translation', 'Rotation', 'Uniform scale',
    ])
    assert.equal(measureGeometry3DObject(object)[0].value, '3 units')
    assert.equal(measureGeometry3DObject(object)[1].value, '6 units')

    const transformed = {
      ...object,
      transform: {
        translation: [5, 0, 0] as const,
        rotationRadians: [0, 0, Math.PI / 2] as const,
        uniformScale: 2,
      },
    }
    const transformedMetrics = measureGeometry3DObject(transformed)
    assert.equal(transformedMetrics.find(item => item.label === 'Radius')?.value, '6 units')
    assert.equal(transformedMetrics.find(item => item.label === 'Surface area')?.value, '452.389 square units')
    assert.equal(transformedMetrics.find(item => item.label === 'Volume')?.value, '904.779 cubic units')
    assert.equal(transformedMetrics.find(item => item.label === 'Centroid')?.value, '(7, -1, 4)')

    const scaledBox = createGeometry3DObject('scale-box', 'box3', {
      ...DEFAULT_GEOMETRY3D_PARAMETERS,
      center: [1, 2, 3],
      width: 2,
      height: 3,
      depth: 4,
    }, '#60a5fa')
    const scaled = {
      ...scaledBox,
      transform: {
        translation: [0, 0, 0] as const,
        rotationRadians: [0, 0, 0] as const,
        uniformScale: 2,
      },
    }
    const scaledMetrics = measureGeometry3DObject(scaled)
    assert.equal(scaledMetrics.find(item => item.label === 'Dimensions')?.value, '4 × 6 × 8')
    assert.equal(scaledMetrics.find(item => item.label === 'Surface area')?.value, '208 square units')
    assert.equal(scaledMetrics.find(item => item.label === 'Volume')?.value, '192 cubic units')
    assert.equal(scaledMetrics.find(item => item.label === 'Centroid')?.value, '(1, 2, 3)')
  })

  it('keeps tiny nonzero measurements visible and ignores unused fields', () => {
    const object = createGeometry3DObject('tiny', 'sphere3', {
      ...DEFAULT_GEOMETRY3D_PARAMETERS,
      radius: 0.0004,
      width: 0,
      height: 0,
      depth: 0,
      sides: 0,
    }, '#5eead4')
    const metrics = measureGeometry3DObject(object)
    assert.equal(metrics.find(item => item.label === 'Radius')?.value, '4.000e-4 units')
    assert.equal(metrics.find(item => item.label === 'Surface area')?.value, '2.011e-6 square units')
    assert.equal(metrics.find(item => item.label === 'Volume')?.value, '2.681e-10 cubic units')
  })

  it('creates a box and preserves independent width, height and depth', () => {
    const object = createGeometry3DObject('b1', 'box3', {
      ...DEFAULT_GEOMETRY3D_PARAMETERS,
      center: [1, 2, 3],
      width: 2,
      height: 3,
      depth: 4,
    }, '#60a5fa')
    assert.equal(object.geometry.kind, 'box3')
    const metrics = measureGeometry3DObject(object)
    assert.equal(metrics.find(item => item.label === 'Dimensions')?.value, '2 × 3 × 4')
    assert.equal(metrics.find(item => item.label === 'Surface area')?.value, '52 square units')
    assert.equal(metrics.find(item => item.label === 'Volume')?.value, '24 cubic units')
    assert.equal(object.parameters.primitive, 'box3')
    assert.deepEqual(object.parameters.size, [2, 3, 4])
    assert.doesNotThrow(() => createGeometry3DObject('b2', 'box3', {
      ...DEFAULT_GEOMETRY3D_PARAMETERS,
      width: 2,
      height: 3,
      depth: 4,
      radius: 0,
      sides: 0,
    }, '#60a5fa'))
  })

  it('creates cylinder and cone models with the requested vertical axis', () => {
    const cylinder = createGeometry3DObject('c1', 'cylinder3', {
      ...DEFAULT_GEOMETRY3D_PARAMETERS,
      center: [0, 0, 5],
      radius: 2,
      height: 6,
    }, '#fbbf24')
    assert.equal(cylinder.geometry.kind, 'cylinder3')
    if (cylinder.geometry.kind !== 'cylinder3') throw new Error('Expected cylinder')
    assert.deepEqual(cylinder.geometry.start, [0, -3, 5])
    assert.deepEqual(cylinder.geometry.end, [0, 3, 5])
    assert.equal(measureGeometry3DObject(cylinder).find(item => item.label === 'Height')?.value, '6 units')

    const cone = createGeometry3DObject('c1', 'cone3', {
      ...DEFAULT_GEOMETRY3D_PARAMETERS,
      center: [1, 2, 3],
      radius: 2,
      height: 4,
    }, '#c084fc')
    assert.equal(cone.geometry.kind, 'cone3')
    if (cone.geometry.kind !== 'cone3') throw new Error('Expected cone')
    assert.deepEqual(cone.geometry.baseCenter, [1, 0, 3])
    assert.deepEqual(cone.geometry.apex, [1, 4, 3])
  })

  it('creates closed regular prism and pyramid meshes', () => {
    const prism = createGeometry3DObject('p1', 'prism', {
      ...DEFAULT_GEOMETRY3D_PARAMETERS,
      sides: 5,
      radius: 2,
      height: 3,
    }, '#fb7185')
    const pyramid = createGeometry3DObject('p2', 'pyramid', {
      ...DEFAULT_GEOMETRY3D_PARAMETERS,
      sides: 4,
      radius: 2,
      height: 3,
    }, '#e2e8f0')
    assert.equal(prism.geometry.kind, 'polyhedral-mesh3')
    assert.equal(pyramid.geometry.kind, 'polyhedral-mesh3')
    const prismMetrics = measureGeometry3DObject(prism)
    const pyramidMetrics = measureGeometry3DObject(pyramid)
    assert.match(prismMetrics.find(item => item.label === 'Vertices / edges / faces')?.value ?? '', /10 \/ 15 \/ 7/)
    assert.match(pyramidMetrics.find(item => item.label === 'Vertices / edges / faces')?.value ?? '', /5 \/ 8 \/ 5/)
    assert.equal(prismMetrics.find(item => item.label === 'Base sides')?.value, '5')
    assert.equal(prismMetrics.find(item => item.label === 'Circumradius')?.value, '2 units')
    assert.equal(prismMetrics.find(item => item.label === 'Height')?.value, '3 units')
    assert.equal(pyramidMetrics.find(item => item.label === 'Base sides')?.value, '4')
    assert.equal(pyramidMetrics.find(item => item.label === 'Circumradius')?.value, '2 units')
    assert.equal(pyramidMetrics.find(item => item.label === 'Height')?.value, '3 units')
    assert.deepEqual(prism.parameters.center, [0, 0, 0])
    assert.equal(prism.parameters.primitive, 'prism')
    assert.equal(prism.parameters.sideCount, 5)
    assert.equal(pyramid.parameters.sideCount, 4)
    assert.ok(Number(prismMetrics.find(item => item.label === 'Volume')?.value.split(' ')[0]) > 0)
    assert.ok(Number(pyramidMetrics.find(item => item.label === 'Volume')?.value.split(' ')[0]) > 0)
  })

  it('rejects invalid dimensions, side counts and empty ids', () => {
    assert.throws(() => createGeometry3DObject('x', 'sphere3', {
      ...DEFAULT_GEOMETRY3D_PARAMETERS, radius: 0,
    }, '#fff'))
    assert.throws(() => createGeometry3DObject('x', 'prism', {
      ...DEFAULT_GEOMETRY3D_PARAMETERS, sides: 2,
    }, '#fff'))
    assert.throws(() => createGeometry3DObject(' ', 'box3', DEFAULT_GEOMETRY3D_PARAMETERS, '#fff'))
    assert.doesNotThrow(() => createGeometry3DObject('box-unused', 'box3', {
      ...DEFAULT_GEOMETRY3D_PARAMETERS,
      width: 1,
      height: 2,
      depth: 3,
      radius: 0,
      sides: 0,
    }, '#fff'))
  })
})
