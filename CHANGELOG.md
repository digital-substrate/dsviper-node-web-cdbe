# Changelog — dsviper-node-web-cdbe

All notable changes to this reference app. Format: [Keep a Changelog](https://keepachangelog.com/),
[SemVer](https://semver.org/).

## [Unreleased]

### Changed

- **Requires `@digitalsubstrate/dsviper` >= 1.2.13,** the release whose declarations the
  package is typed against, and the first to return id sets as `ValueSet`.
- **Typed against the binding's declarations.** `npm run typecheck` runs TypeScript over the
  package's `.mjs` through JSDoc; no call into the binding is made on an untyped receiver.

### Added

- Initial Node/Express port of the Python `dsviper-web-cdbe` reference app, over `@digitalsubstrate/dsviper`.
  Pure HTML5, no client JavaScript.
- **Abstractions** view (`/`) — the database's concepts, clubs and any-concept, sorted by
  representation, each linking to its keys.
- **Keys** view (`/keys/:abstractionRuntimeId`) — the instance keys of one abstraction, collected
  across attachments (`ValueSet.update` union) and named via `KeyNamer.smartName`.
- **Documents** view (`/documents/:a/:c/:i` and `/documents_node/…/:nodeUuid`) — the collapsible
  attached-document tree rendered from `DocumentNode`, with per-scalar in-place editing.
- **Edit / commit** (`POST /update`) — writes a scalar back through `CommitMutableState`
  (`attachmentMutating().update`) and `commitMutations`, then redirects to the edited node.
- Validated end to end on a real 3D commit database (`.rapmc`): all three views render and the
  edit persists to a new commit.

### Requirements

- Node.js >= 22; `express` >= 4.19.
- `@digitalsubstrate/dsviper` >= 1.2.13.
