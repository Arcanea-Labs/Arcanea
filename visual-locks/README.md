# Character visual locks — derived layer, not canon

**Status:** `derived` · **Approval:** `pending-canon-owner` · **Derived:** 2026-12-03

> **Canon wins. Always.**
> These records are a *derived visual lock* for image generation. They do not define the
> characters and they are not a second source of truth. Where a record and canon disagree,
> canon is correct and the record is a bug.

---

## Why this exists

Canon already describes the cast in prose, richly and specifically —
`.arcanea/lore/FLAGSHIP_TEAM.md` gives build, skin, hair, eyes, distinguishing marks,
wardrobe and a signature silhouette for all seven founding members.

What canon does not give an image model is what it actually needs to stay consistent:

| A model needs | Canon provides | This layer adds |
| --- | --- | --- |
| A silhouette it can recognise at thumbnail size | prose description | a single locked sentence |
| Exact colours | colour *words* ("obsidian", "gold lattice") | proposed **hex** values |
| Which details are load-bearing | scattered across paragraphs | the one `mark` that settles identity |
| What must never appear | nothing | a mandatory **forbidden** list |
| Fixed vs free | implied | explicit `fixed` / `variable` split |

The gap this fills is not canon and not taste. It is the difference between a sentence a
human reads and the same information a model can act on repeatedly.

---

## The five fixed parts

Every record locks exactly these. Nothing outside them is fixed, and nothing inside them may
drift between generations.

1. **Silhouette** — one sentence, recognisable in shadow at thumbnail size.
2. **Palette** — hex, each carrying the canon phrase it came from. Never adjectives.
3. **Face** — eyes, hair, skin, in canon's own terms.
4. **Wardrobe** — the default state, not the formal one.
5. **Mark** — the single tie-breaker detail. A scar, a ring, a removed designation, scale
   patches. It is what makes a viewer certain two images are the same person when everything
   else changed.

Plus a mandatory **`forbidden`** list. A record without one drifts inside five generations.

---

## Provenance and honesty rules

- **Every fixed field quotes or condenses canon.** The `canon_phrase` key on each palette
  entry is not decoration; it is the audit trail back to the source sentence.
- **Hex values are derived, not canon.** Canon says "obsidian"; `#14161a` is a design
  decision made here. Every one is marked `derived: true` and none is authoritative until the
  canon owner accepts it.
- **No invented characters.** Only names that exist in canon appear here.
- **No canon file was modified.** This directory is additive; `.arcanea/lore/` is untouched
  and remains read-only to agents.

### One inconsistency found while deriving

The team overview table in `FLAGSHIP_TEAM.md` names member six **Auren Vorath**. The character
section header 60 lines later names the same member **Caelum Vorath**. Both appear in the same
file at the same commit.

This layer uses **Caelum Vorath**, because the character section is where the full record
lives and the name is repeated within it. **This is a canon inconsistency, not a decision this
layer can make.** It is flagged here so the canon owner can resolve it, and the record will
follow whichever name wins.

---

## Validation

```bash
node visual-locks/validate.mjs
```

Checks that every record has the five fixed parts, a `forbidden` list of at least three
entries, well-formed six-digit hex, a non-zero `source_commit`, and the `derived` /
`pending-canon-owner` status. Exits non-zero on any violation.

A derived layer that cannot be checked is just another opinion.

---

## Source

| | |
| --- | --- |
| Canon file | `.arcanea/lore/FLAGSHIP_TEAM.md` |
| Commit | `57f2ec88` |
| Schema reference | `.arcanea/lore/CHARACTER_TEMPLATE.md` (12-field character stack) |
| Cast | seven founding members, one per origin class |

The twelve-field character stack in canon remains the complete record. This directory is a
narrow projection of it for one job: keeping a character looking like themselves.
