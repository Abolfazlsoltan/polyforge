import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createGeometry3DObject,
  createNextGeometry3DObjectId,
  createUniqueDuplicateName,
  duplicateGeometry3DObject,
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

describe('3D object identity', () => {
  it('generates collision-free IDs from the highest numeric solid ID', () => {
    assert.equal(createNextGeometry3DObjectId([]), 'solid-1')
    assert.equal(createNextGeometry3DObjectId([{ id: 'solid-1' }, { id: 'solid-3' }]), 'solid-4')
    assert.equal(createNextGeometry3DObjectId([
      { id: 'custom-object' },
      { id: 'solid-2' },
      { id: 'solid-5' },
      { id: 'solid-invalid' },
    ]), 'solid-6')
    assert.throws(
      () => createNextGeometry3DObjectId([{ id: 'solid-9007199254740991' }]),
      /ID range/,
    )
  })
})

describe('3D object duplication', () => {
  it('deep-copies all supported solid kinds and preserves editable state', () => {
    const sources = [
      createGeometry3DObject('sphere-source', 'sphere3', {
        ...DEFAULT_GEOMETRY3D_PARAMETERS, center: [1, 2, 3], radius: 2,
      }, '#5eead4'),
      createGeometry3DObject('box-source', 'box3', {
        ...DEFAULT_GEOMETRY3D_PARAMETERS, center: [1, 2, 3], width: 2, height: 3, depth: 4,
      }, '#60a5fa'),
      createGeometry3DObject('cylinder-source', 'cylinder3', {
        ...DEFAULT_GEOMETRY3D_PARAMETERS, center: [1, 2, 3], radius: 2, height: 5,
      }, '#fbbf24'),
      createGeometry3DObject('cone-source', 'cone3', {
        ...DEFAULT_GEOMETRY3D_PARAMETERS, center: [1, 2, 3], radius: 2, height: 5,
      }, '#c084fc'),
      createGeometry3DObject('prism-source', 'prism', {
        ...DEFAULT_GEOMETRY3D_PARAMETERS, center: [1, 2, 3], radius: 2, height: 5, sides: 5,
      }, '#fb7185'),
      createGeometry3DObject('pyramid-source', 'pyramid', {
        ...DEFAULT_GEOMETRY3D_PARAMETERS, center: [1, 2, 3], radius: 2, height: 5, sides: 4,
      }, '#e2e8f0'),
    ]

    for (const source of sources) {
      const transformed = {
        ...source,
        transform: {
          translation: [4, -2, 7] as const,
          rotationRadians: [0.2, 0.4, 0.6] as const,
          uniformScale: 1.5,
        },
      }
      const copy = duplicateGeometry3DObject(transformed, source.id + '-copy', source.name + ' Copy')

      assert.equal(copy.id, source.id + '-copy')
      assert.equal(copy.name, source.name + ' Copy')
      assert.equal(copy.color, source.color)
      assert.deepEqual(copy.transform.translation, [5, -2, 7])
      assert.deepEqual(copy.transform.rotationRadians, transformed.transform.rotationRadians)
      assert.equal(copy.transform.uniformScale, 1.5)
      assert.notStrictEqual(copy.geometry, transformed.geometry)
      assert.notStrictEqual(copy.parameters, transformed.parameters)
      assert.notStrictEqual(copy.parameters.center, transformed.parameters.center)
      assert.deepEqual(copy.parameters, transformed.parameters)

      switch (source.geometry.kind) {
        case 'sphere3':
          assert.equal(copy.geometry.kind, 'sphere3')
          if (copy.geometry.kind !== 'sphere3') throw new Error('Expected copied sphere')
          assert.notStrictEqual(copy.geometry.center, source.geometry.center)
          break
        case 'box3':
          assert.equal(copy.geometry.kind, 'box3')
          if (copy.geometry.kind !== 'box3') throw new Error('Expected copied box')
          assert.notStrictEqual(copy.geometry.center, source.geometry.center)
          assert.notStrictEqual(copy.geometry.size, source.geometry.size)
          break
        case 'cylinder3':
          assert.equal(copy.geometry.kind, 'cylinder3')
          if (copy.geometry.kind !== 'cylinder3') throw new Error('Expected copied cylinder')
          assert.notStrictEqual(copy.geometry.start, source.geometry.start)
          assert.notStrictEqual(copy.geometry.end, source.geometry.end)
          break
        case 'cone3':
          assert.equal(copy.geometry.kind, 'cone3')
          if (copy.geometry.kind !== 'cone3') throw new Error('Expected copied cone')
          assert.notStrictEqual(copy.geometry.apex, source.geometry.apex)
          assert.notStrictEqual(copy.geometry.baseCenter, source.geometry.baseCenter)
          break
        case 'polyhedral-mesh3':
          assert.equal(copy.geometry.kind, 'polyhedral-mesh3')
          if (copy.geometry.kind !== 'polyhedral-mesh3') throw new Error('Expected copied mesh')
          assert.equal(copy.geometry.id, copy.id)
          assert.equal(copy.geometry.name, copy.name)
          assert.notStrictEqual(copy.geometry.vertices, source.geometry.vertices)
          assert.notStrictEqual(copy.geometry.vertices[0], source.geometry.vertices[0])
          assert.notStrictEqual(copy.geometry.faces, source.geometry.faces)
          assert.notStrictEqual(copy.geometry.faces[0], source.geometry.faces[0])
          assert.deepEqual(copy.geometry.vertices, source.geometry.vertices)
          assert.deepEqual(copy.geometry.faces, source.geometry.faces)
          break
      }
    }
  })

  it('creates case-insensitive unique copy names', () => {
    assert.equal(createUniqueDuplicateName('Box', []), 'Box Copy')
    assert.equal(createUniqueDuplicateName('Box', ['Box Copy']), 'Box Copy 2')
    assert.equal(createUniqueDuplicateName('Box Copy', ['Box Copy']), 'Box Copy 2')
    assert.equal(createUniqueDuplicateName('Box Copy 2', ['Box Copy', 'Box Copy 2']), 'Box Copy 3')
    assert.equal(createUniqueDuplicateName(' box ', ['box copy', 'BOX COPY 2']), 'box Copy 3')
  })

  it('rejects invalid duplicate identities, names, offsets and overflow', () => {
    const source = createGeometry3DObject(
      'source',
      'sphere3',
      DEFAULT_GEOMETRY3D_PARAMETERS,
      '#5eead4',
    )
    assert.throws(() => duplicateGeometry3DObject(source, '', 'Copy'), /id/)
    assert.throws(() => duplicateGeometry3DObject(source, source.id, 'Copy'), /id/)
    assert.throws(() => duplicateGeometry3DObject(source, 'copy', '  '), /name/)
    assert.throws(() => duplicateGeometry3DObject(source, 'copy', 'Copy', [0, Number.NaN, 0]), /offset/)
    const large = {
      ...source,
      transform: {
        ...source.transform,
        translation: [Number.MAX_VALUE, 0, 0] as const,
      },
    }
    assert.throws(() => duplicateGeometry3DObject(large, 'copy', 'Copy', [Number.MAX_VALUE, 0, 0]), /numeric range/)
  })
})

