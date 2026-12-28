import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  CURRENT_PROJECT_SCHEMA_VERSION,
  parseProjectDocument,
  serializeProjectDocument,
  validateProjectDocument,
  type ProjectDocumentV1,
} from '../../src/core/projects/projectDocument'

const validProject: ProjectDocumentV1 = {
  format: 'polyforge-project',
  schemaVersion: CURRENT_PROJECT_SCHEMA_VERSION,
  id: 'project-01',
  name: 'My tetrahedron',
  createdAt: '2026-12-28T07:00:00.000Z',
  updatedAt: '2026-12-28T07:15:00.000Z',
  workspace: { solidId: 'tetrahedron' },
}

describe('PolyForge project document', () => {
  it('round-trips a valid project document without losing stable identifiers', () => {
    const serialized = serializeProjectDocument(validProject)
    const parsed = parseProjectDocument(serialized)

    assert.equal(parsed.ok, true)
    if (!parsed.ok) return
    assert.deepEqual(parsed.document, validProject)
    assert.equal(parsed.document.workspace.solidId, 'tetrahedron')
  })

  it('accepts every supported canonical solid identifier', () => {
    for (const solidId of ['tetrahedron', 'cube', 'octahedron', 'dodecahedron', 'icosahedron'] as const) {
      const result = validateProjectDocument({
        ...validProject,
        workspace: { solidId },
      })
      assert.equal(result.ok, true, solidId)
    }
  })

  it('rejects malformed JSON with a useful error code', () => {
    const result = parseProjectDocument('{not json')
    assert.equal(result.ok, false)
    if (!result.ok) assert.equal(result.error.code, 'invalid-json')
  })

  it('rejects an unknown or missing solid identifier', () => {
    const result = validateProjectDocument({
      ...validProject,
      workspace: { solidId: 'unknown-solid' },
    })
    assert.equal(result.ok, false)
    if (!result.ok) assert.equal(result.error.code, 'invalid-document')
  })

  it('rejects newer schema versions without attempting to interpret them', () => {
    const result = validateProjectDocument({
      ...validProject,
      schemaVersion: CURRENT_PROJECT_SCHEMA_VERSION + 1,
    })
    assert.equal(result.ok, false)
    if (!result.ok) assert.equal(result.error.code, 'unsupported-version')
  })

  it('rejects invalid timestamps and updatedAt values before createdAt', () => {
    const invalidTimestamp = validateProjectDocument({
      ...validProject,
      createdAt: 'yesterday',
    })
    assert.equal(invalidTimestamp.ok, false)

    const reversedTimestamp = validateProjectDocument({
      ...validProject,
      updatedAt: '2026-12-27T07:00:00.000Z',
    })
    assert.equal(reversedTimestamp.ok, false)
  })

  it('rejects unknown fields so schema changes require an explicit version', () => {
    const result = validateProjectDocument({
      ...validProject,
      rendererScene: {},
    })
    assert.equal(result.ok, false)
  })

  it('refuses to serialize invalid project data', () => {
    assert.throws(
      () => serializeProjectDocument({ ...validProject, workspace: { solidId: 'not-a-solid' } } as unknown as ProjectDocumentV1),
      TypeError,
    )
  })
})
