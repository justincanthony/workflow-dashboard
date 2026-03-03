# Architecture Decision Records

This directory contains Architecture Decision Records (ADRs) for the Workflow Dashboard UI project.

## Index

| ADR                                             | Title                                               | Status            |
| ----------------------------------------------- | --------------------------------------------------- | ----------------- |
| [001](001-use-adrs.md)                          | Use ADRs to document architectural decisions        | Accepted          |
| [002](002-single-call-work-requests.md)         | API strategy — Load Work Requests in one call       | Accepted          |
| [003](003-finalization-clears-attention.md)     | Finalization clears attention flags                 | Superseded by 008 |
| [004](004-semantic-mui-components.md)           | Semantic MUI Components                             | Accepted          |
| [005](005-folder-per-component.md)              | Folder-per-Component Structure                      | Accepted          |
| [006](006-caller-supplied-finalization-data.md) | Caller-supplied finalization data                   | Accepted          |
| [007](007-unrestricted-status-transitions.md)   | Unrestricted status transitions                     | Accepted          |
| [008](008-two-level-attention-model.md)         | Two-level attention model with per-WR item cache    | Superseded by 015 |
| [009](009-transient-update-errors.md)           | Transient update errors (Snackbar)                  | Accepted          |
| [010](010-jsdoc-annotations.md)                 | JSDoc annotations for domain boundary code          | Accepted          |
| [011](011-css-grid-kanban-layout.md)            | CSS Grid kanban layout                              | Accepted          |
| [012](012-context-rerender-tradeoff.md)         | Context re-render tradeoff & selector migration     | Accepted          |
| [013](013-organization-as-domain-entity.md)     | Promote Organization to a first-class domain entity | Accepted          |
| [014](014-domain-authority-tradeoffs.md)        | Domain authority tradeoffs                          | Accepted          |
| [015](015-single-fetch-replaces-prefetch-cache.md) | Single-fetch item loading replaces prefetch cache | Accepted          |

## Format

Each ADR follows the format:

- **Title** — Short descriptive name
- **Status** — Proposed · Accepted · Deprecated · Superseded
- **Context** — What prompted the decision
- **Decision** — What was decided
- **Consequences** — Trade-offs and implications
