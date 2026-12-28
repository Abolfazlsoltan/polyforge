# PolyForge project file format

PolyForge project files are UTF-8 JSON documents. Version 1 intentionally stores only durable application data: a stable project identifier, a user-facing name, timestamps, and the canonical solid identifier selected in the workspace. It does not serialize Three.js objects, DOM nodes, renderer state, or other runtime instances.

## Version 1

- `format`: always `polyforge-project`.
- `schemaVersion`: integer `1`.
- `id`: non-empty project identifier, up to 128 characters.
- `name`: non-empty project name, up to 80 characters.
- `createdAt` and `updatedAt`: canonical ISO 8601 UTC date-time strings; update time cannot precede creation time.
- `workspace.solidId`: one of the stable canonical IDs: `tetrahedron`, `cube`, `octahedron`, `dodecahedron`, or `icosahedron`.

The parser validates all input as untrusted data. Invalid JSON, unsupported versions, unknown fields, invalid timestamps, and unknown solid IDs return explicit errors. A document declaring a newer schema version is not silently downgraded or partially loaded.

## Compatibility and migration policy

The current parser supports version 1 only. When a future schema is introduced, add an explicit migration function for each adjacent version (for example, v1 → v2), test each migration with representative fixtures, and validate the migrated document against the new schema before returning it. Never reinterpret a newer document as an older version. Unknown fields are rejected so a schema change cannot accidentally become an undocumented behavior change.

## Scope of this implementation

This module defines and validates the durable document contract and provides JSON parse/serialize helpers. It does not yet implement file picker/download UI, browser storage, save/open/duplicate flows, or migration functions. Persistence adapters belong behind an application-level interface so browser storage and future file-based storage can be changed without moving persistence concerns into the geometry core.
