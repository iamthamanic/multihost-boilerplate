# Domain Glossary — Multihost Boilerplate

> Replace/extend this file when bootstrapping a real app.

## Entities

| Entity | Description |
|--------|-------------|
| **Project** | A workspace-bound container with `hostingMode` and manifest metadata |
| **Item** | Example domain record (title + body) stored in local SQLite or cloud API |

## Verbs (domain language)

| Verb | Meaning |
|------|---------|
| `openProject` | Load manifest + database |
| `createProject` | Initialize LOCAL project folder |
| `listItems` | Read all items |
| `addItem` | Create item (respects placement + archive guard) |
| `patchItem` | Update item |
| `removeItem` | Delete item |
| `promoteProject` | Model A: LOCAL → CLOUD + LOCAL_ARCHIVED (stub) |

## Forbidden in UI layer

- Provider SDK imports
- HTTP path strings as module names
- `sync.*` / bidirectional LWW flags
