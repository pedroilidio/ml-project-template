# Method motivation

File: `docs/methods/<method-id>/motivation.md`

The motivation record holds the method's claims: gaps, limitations, research
questions, and objectives.

| Field | Requirement |
| --- | --- |
| `type` | `method_motivation` |
| `method` | Method-unit id |
| `items` | Non-empty list of claim items |

Each claim item has:

- `id`: globally unique claim id;
- `kind`: `gap`, `limitation`, `research_question`, or `objective`;
- `statement`: the claim in plain language;
- `status`: `open`, `proposed`, `under_analysis`, `tested`, or `retired`;
- `evidence`: `none`, `supports`, `partially_supports`, `contradicts`, or
  `inconclusive`;
- `status_history`: time-ordered events whose last status and evidence match the
  current values;
- optional `contribution`, `expected_solution`, and `addressed_by` method ids.

A tested claim must have a non-`none` evidence outcome. Status-history events may
cite experiment ids. Claims may update after each analysed experiment; they are
not part of the finalization-only current view sync.

A revision may add new claims or retire existing claims in this record, using a
status-history event. The pre-approval review checks the change and the user
approves the revision with it. A retired claim remains in history.

The loader validates that `method`, `addressed_by`, and cited experiments exist.
