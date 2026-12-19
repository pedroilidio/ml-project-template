---
name: literature-review
description: Use when searching for, verifying, citing, or summarizing related work; adding BibTeX entries; writing a revision's literature rationale; or updating the current literature positioning.
---

# Literature review

Load this skill before adding citations, writing literature rationale or
positioning, or changing the bibliography.

## Where literature lives

- The global bibliography is a shared bank of verified references. Keep all
  verified papers, including those considered by rejected or deferred revisions.
- A revision carries one focused `Literature rationale` section explaining what
  the proposed change builds on, the limitation it addresses, and what is new.
- The method's current `literature_positioning.md` is part of the current method
  view. Update it only at revision finalization, together with the method
  description and results.
- Do not create a separate literature positioning file for every revision by
  default.

The default paths are `docs/bibliography.bib`,
`docs/methods/<method-id>/literature_positioning.md`, and the
`Literature rationale` section of a revision record. See the `method-docs`
layout reference.

## Evidence and citations

- Never invent papers, citation keys, metadata, or BibTeX. Verify each paper and
  its bibliographic details.
- Add verified metadata to the global bibliography and keep citation keys stable.
- Use `[@key]` citations in prose. A key must exist in the global bibliography
  and must have been verified before it is used.
- Distinguish verified facts from interpretation or open questions.
- The literature rationale should cite the global bibliography and link to the
  claims or gaps it supports.
- Cite only what supports the argument; do not pad the review.

## Procedure

1. State the literature question, the claims or methods it concerns, and the
   closest known prior work. If the scope is unclear, stop and ask.
2. Search for the closest primary sources. Prefer peer-reviewed papers and
   official technical reports; use secondary summaries only to find them.
3. Verify each paper's authors, title, venue, year, identifier, and Bibliographic
   metadata against a reliable source. If verification is impossible, record what
   remains unverified rather than adding a confident citation.
4. Add verified entries to the global bibliography. Keep papers considered by
   rejected or deferred revisions; they are useful history.
5. Write the revision's `Literature rationale`: what it builds on, what limitation
   it addresses, what is new, and the closest alternative.
6. State the contribution type and the specific delta from the closest work. Do
   not present an application or routine combination as a novel method. If the
   work is applied, say so and explain its scientific value.
7. At finalization, update the current literature positioning with accepted work
   only. Do not rewrite it to reflect preliminary or unaccepted claims.

## Boundaries

- Use `method-docs` for citation fields, document contracts, and validation.
- Use `method-revisions` for finalization; do not update the current positioning
  while a revision is still active.
- Do not silently rewrite accepted positioning to reflect preliminary results.

## Workflow

1. Identify the question and scope of the review.
2. Search, verify, and add references to the global bibliography.
3. Write the revision's `Literature rationale` section.
4. At revision finalization, update the current literature positioning together
   with the current method view.
5. After changing citations, run
   `python .agents/skills/method-docs/scripts/method_docs_cli.py bib --check`
   and resolve unknown or duplicate keys. The checker does not verify
   bibliographic truth; verification remains your responsibility.

When a revision adds or retires claims in `motivation.md`, reflect that change in
the revision's literature rationale so the user can see the prior work behind the
new or retired claim.

For the documentation map, see [docs/README.md](../../../docs/README.md).
