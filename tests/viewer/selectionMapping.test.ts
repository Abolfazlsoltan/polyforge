import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createTriangleToFaceMap, createUniqueEdges } from '../../src/viewer/selectionMapping.ts'

describe('viewer selection mapping', () => {
  it('maps fan-triangulated triangles to their original polygon faces', () => {
    const faces = [
      [0, 1, 2],
      [0, 2, 3, 4],
      [1, 2, 4, 5, 6],
    ]

    assert.deepEqual(createTriangleToFaceMap(faces), [0, 1, 1, 2, 2, 2])
  })

  it('returns each undirected edge once, even when shared by two faces', () => {
    const faces = [
      [0, 1, 2],
      [2, 1, 3],
    ]

    assert.deepEqual(createUniqueEdges(faces), [
      [0, 1],
      [1, 2],
      [0, 2],
      [1, 3],
      [2, 3],
    ])
  })

  it('rejects faces with fewer than three vertices', () => {
    assert.throws(() => createTriangleToFaceMap([[0, 1]]), RangeError)
    assert.throws(() => createUniqueEdges([[0, 1]]), RangeError)
  })

  it('rejects repeated or invalid vertex indices', () => {
    assert.throws(() => createTriangleToFaceMap([[0, 1, 1]]), RangeError)
    assert.throws(() => createUniqueEdges([[0, -1, 2]]), RangeError)
    assert.throws(() => createUniqueEdges([[0, 1.5, 2]]), RangeError)
  })
})
