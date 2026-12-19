---
id: motivation-nested-cv-optuna
type: method_motivation
title: Nested cross-validation motivation
created: 2026-12-19T18:40:00+01:00
aliases: [motivation-nested-cv-optuna]
method: nested-cv-optuna
items:
  - id: rq-nested-cv
    kind: objective
    statement: >-
      Provide a leakage-safe nested cross-validation protocol that tunes within
      each outer training fold and estimates the performance of the full
      training-and-tuning procedure.
    status: open
    evidence: none
    addressed_by: [nested-cv-optuna]
    contribution: >-
      A reproducible nested-CV implementation with independent per-fold Optuna
      studies, leakage controls, and metric and split contracts.
    expected_solution: >-
      Outer-fold estimates that include the tuning procedure and remain
      comparable across model-dataset pairs.
    status_history:
      - at: 2026-12-19T18:40:00+01:00
        status: open
        evidence: none
---

# Motivation

This claim was migrated from the template's canonical method description. No
formal claim status or evidence evaluation existed before the structured method
documentation was introduced.
