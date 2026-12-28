import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createGeometry3DObject,
  DEFAULT_GEOMETRY3D_PARAMETERS,
} from '../../src/ui/drawing3d/geometry3dModel.ts'
import {
  parseGeometry3DProject,
  serializeGeometry3DProject,
} from '../../src/ui/drawing3d/geometry3dProject.ts'

describe('Geometry Studio local project documents', () => {
  it('round-trips analytic and mesh objects with transforms and section loops', () => {
    const sphere = createGeometry3DObject('sphere-1', 'sphere3', {
      ...DEFAULT_GEOMETRY3D_PARAMETERS,
      center: [2, 3, 4],
      radius: 2,
    }, '#5eead4')
    const box = createGeometry3DObject('box-1', 'box3', {
      ...DEFAULT_GEOMETRY3D_PARAMETERS,
      width: 2,
      height: 3,
      depth: 4,
    }, '#60a5fa')
    const transformed = {
      ...sphere,
      transform: {
        translation: [1, -2, 3] as const,
        rotationRadians: [0.1, 0.2, 0.3] as const,
        uniformScale: 1.5,
      },
    }
    const sectionLoop = [[0, 0, 0], [1, 0, 0], [1, 0, 1]].map(
      (point) => point as readonly [number, number, number],
    )
    const serialized = serializeGeometry3DProject(
      [transformed, box],
      sectionLoop,
      'My Geometry',
      '2026-12-28T00:00:00.000Z',
    )
    const document = parseGeometry3DProject(serialized)
    assert.equal(document.schemaVersion, 1)
    assert.equal(document.name, 'My Geometry')
    assert.equal(document.objects.length, 2)
    assert.deepEqual(document.objects[0].transform.translation, [1, -2, 3])
    assert.equal(document.objects[0].transform.uniformScale, 1.5)
    assert.deepEqual(document.sectionLoop, sectionLoop)
  })

  it('rejects invalid JSON, unsupported versions, duplicate ids and malformed transforms', () => {
    assert.throws(() => parseGeometry3DProject('{'), /valid JSON/)
    const object = createGeometry3DObject('one', 'sphere3', DEFAULT_GEOMETRY3D_PARAMETERS, '#5eead4')
    const base = JSON.parse(serializeGeometry3DProject([object]))
    assert.throws(() => parseGeometry3DProject(JSON.stringify({ ...base, schemaVersion: 2 })), /Unsupported/)
    assert.throws(() => parseGeometry3DProject(JSON.stringify({ ...base, objects: [object, object] })), /duplicate/)
    const invalid = {
      ...base,
      objects: [{
        ...object,
        transform: { ...object.transform, uniformScale: 0 },
      }],
    }
    assert.throws(() => parseGeometry3DProject(JSON.stringify(invalid)), /Uniform scale/)
  })

  it('rejects invalid mesh data and oversized documents', () => {
    const object = createGeometry3DObject('box', 'box3', DEFAULT_GEOMETRY3D_PARAMETERS, '#60a5fa')
    const invalid = {
      schemaVersion: 1,
      name: 'Invalid mesh',
      savedAt: '2026-12-28T00:00:00.000Z',
      sectionLoop: null,
      objects: [{
        ...object,
        geometry: {
          kind: 'polyhedral-mesh3',
          id: 'broken',
          name: 'Broken',
          vertices: [[0, 0, 0]],
          faces: [[0, 1, 2]],
        },
      }],
    }
    assert.throws(() => parseGeometry3DProject(JSON.stringify(invalid)), /vertex count|face count/)
    assert.throws(() => parseGeometry3DProject(' '.repeat(5 * 1024 * 1024 + 1)), /size limit/)
  })
})
