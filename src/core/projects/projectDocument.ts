import { PLATONIC_SOLIDS, type PlatonicSolidId } from '../polyhedra/platonicSolids'

export const PROJECT_FILE_FORMAT = 'polyforge-project' as const
export const CURRENT_PROJECT_SCHEMA_VERSION = 1 as const

export interface ProjectDocumentV1 {
  readonly format: typeof PROJECT_FILE_FORMAT
  readonly schemaVersion: typeof CURRENT_PROJECT_SCHEMA_VERSION
  readonly id: string
  readonly name: string
  readonly createdAt: string
  readonly updatedAt: string
  readonly workspace: {
    readonly solidId: PlatonicSolidId
  }
}

export type ProjectDocumentErrorCode =
  | 'invalid-json'
  | 'invalid-document'
  | 'unsupported-version'

export interface ProjectDocumentError {
  readonly code: ProjectDocumentErrorCode
  readonly message: string
}

export type ProjectDocumentResult =
  | { readonly ok: true; readonly document: ProjectDocumentV1 }
  | { readonly ok: false; readonly error: ProjectDocumentError }

function failure(code: ProjectDocumentErrorCode, message: string): ProjectDocumentResult {
  return { ok: false, error: { code, message } }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasExactKeys(value: Record<string, unknown>, expected: readonly string[]): boolean {
  const actual = Object.keys(value).sort()
  const wanted = [...expected].sort()
  return actual.length === wanted.length && actual.every((key, index) => key === wanted[index])
}

function isIsoDateTime(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const parsed = new Date(value)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString() === value
}

function isSolidId(value: unknown): value is PlatonicSolidId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(PLATONIC_SOLIDS, value)
}

/** Validates an untrusted in-memory value against the current project schema. */
export function validateProjectDocument(value: unknown): ProjectDocumentResult {
  if (!isRecord(value) || value.format !== PROJECT_FILE_FORMAT) {
    return failure('invalid-document', 'The file is not a PolyForge project document.')
  }

  if (typeof value.schemaVersion === 'number' && value.schemaVersion > CURRENT_PROJECT_SCHEMA_VERSION) {
    return failure(
      'unsupported-version',
      'This project was created by a newer PolyForge version. Update PolyForge before opening it.',
    )
  }

  if (value.schemaVersion !== CURRENT_PROJECT_SCHEMA_VERSION) {
    return failure('unsupported-version', 'This project schema version is not supported.')
  }

  if (!hasExactKeys(value, [
    'format',
    'schemaVersion',
    'id',
    'name',
    'createdAt',
    'updatedAt',
    'workspace',
  ])) {
    return failure('invalid-document', 'The project contains missing or unknown top-level fields.')
  }

  if (typeof value.id !== 'string' || value.id.trim().length === 0 || value.id.length > 128) {
    return failure('invalid-document', 'Project id must be a non-empty string of at most 128 characters.')
  }

  if (typeof value.name !== 'string' || value.name.trim().length === 0 || value.name.length > 80) {
    return failure('invalid-document', 'Project name must be a non-empty string of at most 80 characters.')
  }

  if (!isIsoDateTime(value.createdAt) || !isIsoDateTime(value.updatedAt)) {
    return failure('invalid-document', 'Project timestamps must be valid ISO 8601 UTC date-time strings.')
  }

  if (value.updatedAt < value.createdAt) {
    return failure('invalid-document', 'Project updatedAt cannot be earlier than createdAt.')
  }

  if (
    !isRecord(value.workspace) ||
    !hasExactKeys(value.workspace, ['solidId']) ||
    !isSolidId(value.workspace.solidId)
  ) {
    return failure('invalid-document', 'Project workspace must reference a supported solid id.')
  }

  return {
    ok: true,
    document: {
      format: PROJECT_FILE_FORMAT,
      schemaVersion: CURRENT_PROJECT_SCHEMA_VERSION,
      id: value.id,
      name: value.name,
      createdAt: value.createdAt,
      updatedAt: value.updatedAt,
      workspace: { solidId: value.workspace.solidId },
    },
  }
}

/** Parses JSON from an untrusted project file and validates its schema. */
export function parseProjectDocument(source: string): ProjectDocumentResult {
  let value: unknown
  try {
    value = JSON.parse(source)
  } catch {
    return failure('invalid-json', 'The selected file is not valid JSON.')
  }

  return validateProjectDocument(value)
}

/** Serializes only a valid v1 project document into stable, readable JSON. */
export function serializeProjectDocument(document: ProjectDocumentV1): string {
  const result = validateProjectDocument(document)
  if (!result.ok) throw new TypeError(result.error.message)
  return JSON.stringify(result.document, null, 2) + '\n'
}
