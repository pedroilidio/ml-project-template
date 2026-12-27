# Tuning and plotting

[Back to using the template](README.md)

This page covers custom tuning objectives and the declarative plotting helpers. The
runner and its configuration are described in [Running experiments](running.md).

## Tuning

Custom tuning should use the provided Optuna study helpers on training data, not custom search loops.

The nested-CV runner already tunes every model on the inner folds. For custom
objectives, use Optuna `Study` objects through `mlproject.tuning`; do not write custom
search loops. Tune inside training data, use nested CV when estimating performance,
and evaluate the test set once. The helpers accept the study name and direction
explicitly.

```python
import optuna
from mlproject.config import load_config
from mlproject.tuning import run_study

config = load_config("config/classification")
spec = config.experiments["classification"].tuning


def objective(trial: optuna.Trial) -> float:
    c = trial.suggest_float("C", 1e-4, 1e2, log=True)
    return train_and_validate(c)


result = run_study(spec, objective, study_name="example", direction="maximize")
```

## Plotting

Figures and tables are declarative frozen dataclasses. The base helpers handle facet
iteration, stable filenames, and saving. Keep rendering separate from MLflow logging.

```python
from mlproject.plotting import HistogramFigure, iter_subsets, save_figure

spec = HistogramFigure(column="score", facet_by=("metric",))
for subset, info in iter_subsets(results, spec.facet_by):
    figure = spec.render(subset, info)
    save_figure(figure, spec, info, "reports/figures")
```
