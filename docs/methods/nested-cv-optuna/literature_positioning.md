---
id: literature-nested-cv-optuna
type: literature_positioning
title: Nested cross-validation literature positioning
created: 2026-12-19T18:40:00+01:00
aliases: [literature-nested-cv-optuna]
method: nested-cv-optuna
---

# Current literature positioning

The method is an implementation of nested cross-validation with per-outer-fold
hyperparameter tuning. It is not a new nested-CV estimator; its value is the
leakage-safe, reproducible template implementation and its explicit split, metric,
and per-fold tuning contracts.

Nested cross-validation is used here to avoid the selection bias that arises when
the same folds select hyperparameters and estimate performance
[@cawley2010selection; @varma2006bias]. The outer folds estimate the full
training-and-tuning procedure, while each inner fold selects hyperparameters.

The tuning implementation uses Optuna studies
[@akiba2019optuna] with TPE-style sampling
[@bergstra2011algorithms]. Per-fold study isolation is important because sharing
sampler history across outer folds can leak information into the outer estimate.

The split, metric, and preprocessing contracts follow standard leakage controls.
Grouped and temporal data need split strategies that respect dependence structure
[@roberts2017crossvalidation], and preprocessing must be fit inside training folds
[@kaufman2012leakage].

Inference for comparisons on the same folds should not treat folds as independent
samples [@nadeau2003inference; @dietterich1998approximate]. Those comparisons are
not yet part of this template's current results.
