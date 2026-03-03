# ADR 010: JSDoc Annotations for Domain Boundary Code

**Status:** Proposed

## Context

AI-assisted development tools (GitHub Copilot, agentic coding assistants) rely heavily on
in-context type information and natural-language hints to generate correct code. TypeScript
types communicate _shape_; they do not communicate _intent_, _invariants_, or _usage
constraints_.

During development of this project, several areas were identified where an agent could
misinterpret domain rules — particularly around:

- The finalization invariant (only one per WorkRequest).
- Attention model semantics (derived, never stored).
- The distinction between lifecycle status and selection state (`isFinalized`).
- Defensive normalization expectations at the API boundary.

JSDoc annotations on domain types, predicates, selectors, and normalizers would make
these constraints discoverable at the declaration site, reducing the chance of
AI-generated (or human-written) code violating them.

## Decision

This ADR proposes — but does not yet implement — adding targeted JSDoc annotations to
the **domain boundary layer**:

| Target                       | Annotation Goal                                        |
| ---------------------------- | ------------------------------------------------------ |
| `domain/types.ts`            | Document each type's role and key constraints          |
| `domain/rules.ts`            | Document the business rule each predicate encodes      |
| `state/selectors.ts`         | Document derived semantics and suppression logic       |
| `api/mockApi.ts` normalizers | Document defensive assumptions per normalizer          |
| Reducer action union members | One-line `@remarks` clarifying when each is dispatched |

### Guiding principles

- **Signal, not noise** — do not annotate self-evident code (`getId`, trivial props).
- **Invariants over implementation** — document _what must remain true_, not _how_.
- **Staleness risk** — JSDoc that drifts from code is worse than no JSDoc.
  If adopted, a review checklist item should enforce comment accuracy on domain changes.

## Consequences

### If adopted

- AI agents gain richer context at call sites, producing more accurate suggestions.
- Onboarding developers can understand domain intent without reading ADRs first.
- Adds a small maintenance burden — comments must stay in sync with logic.

### If not adopted

- No immediate impact; TypeScript types and the ADR set provide sufficient guidance today.
- Agents may occasionally misinterpret intent, requiring manual correction.
