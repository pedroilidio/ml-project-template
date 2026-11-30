from pathlib import Path

import pytest
from mlproject_core.config import ConfigError, config_to_dict, load_config, load_toml_files

BASE_CONFIG = """
[datasets.example]
path_csv = "data/example.csv"
target_columns = ["target"]
index_columns = ["row_id"]
display_name = "Example"

[preprocessors.scaler]
import_path = "sklearn.preprocessing.StandardScaler"
parameters = { with_mean = true, with_std = true }

[wrappers.ovr]
import_path = "sklearn.multiclass.OneVsRestClassifier"
estimator_argument = "estimator"

[models.logreg]
display_name = "Logistic Regression"
import_path = "sklearn.linear_model.LogisticRegression"
preprocessors = ["scaler"]
wrappers = []
style = { color = "C0", marker = "o" }

[models.logreg.tuning]
n_trials = 3

[models.logreg.parameters.C]
default = 1.0
distribution = "float"
low = 1e-4
high = 1e2
log = true

[models.logreg.parameters.max_iter]
default = 1000

[metrics.accuracy]
import_path = "sklearn.metrics.accuracy_score"
higher_is_better = true
prediction_methods = ["predict"]

[metrics.auroc]
import_path = "sklearn.metrics.roc_auc_score"
higher_is_better = true
prediction_methods = ["predict_proba", "decision_function"]

[metrics.auroc.parameters]
average = "macro"
multi_class = "ovr"

[experiments.main]
kind = "nested_cross_validation"
task_type = "classification"
models = ["logreg"]
datasets = ["example"]
metrics = ["accuracy", "auroc"]

[experiments.main.tuning]
metric = "accuracy"
n_trials = 3
storage = "sqlite:///runs/optuna/main.db"

[experiments.main.cross_validation.outer]
import_path = "sklearn.model_selection.StratifiedKFold"
parameters = { n_splits = 5, shuffle = true, random_state = 1729 }

[experiments.main.cross_validation.inner]
import_path = "sklearn.model_selection.StratifiedKFold"
parameters = { n_splits = 5, shuffle = true, random_state = 1729 }

[plotting.defaults]
formats = ["pdf", "png"]
figure_size = [6.0, 4.0]
dpi = 300
"""


def write(path: Path, text: str) -> None:
    path.write_text(text, encoding="utf-8")


def test_load_and_merge_config(tmp_path: Path) -> None:
    write(tmp_path / "main.toml", BASE_CONFIG)

    config = load_config(tmp_path)

    assert config.datasets["example"].target_columns == ("target",)
    assert config.datasets["example"].index_columns == ("row_id",)
    assert config.models["logreg"].preprocessors == ("scaler",)
    assert config.models["logreg"].parameters["C"].distribution == "float"
    assert config.models["logreg"].parameters["max_iter"].distribution is None
    assert config.models["logreg"].tuning is not None
    assert config.models["logreg"].tuning.n_trials == 3
    assert config.metrics["auroc"].parameters["multi_class"] == "ovr"
    assert config.experiments["main"].tuning.metric == "accuracy"
    assert config.experiments["main"].cross_validation.outer.import_path.endswith("StratifiedKFold")
    assert config.plotting.defaults.formats == ("pdf", "png")
    assert config.plotting.defaults.figure_size == (6.0, 4.0)

    dumped = config_to_dict(config)
    assert dumped["datasets"]["example"]["target_columns"] == ["target"]
    assert dumped["metrics"]["auroc"]["prediction_methods"] == [
        "predict_proba",
        "decision_function",
    ]
    assert dumped["plotting"]["defaults"]["formats"] == ["pdf", "png"]


def test_subdirectories_are_ignored(tmp_path: Path) -> None:
    write(tmp_path / "main.toml", BASE_CONFIG)
    nested = tmp_path / "smoke"
    nested.mkdir()
    write(nested / "bad.toml", "this is not valid TOML = [\n")

    config = load_config(tmp_path)

    assert set(config.datasets) == {"example"}


def test_duplicate_keys_across_top_level_files_are_an_error(tmp_path: Path) -> None:
    write(tmp_path / "a.toml", '[datasets.example]\npath_csv = "a.csv"\n')
    write(tmp_path / "b.toml", '[datasets.example]\npath_csv = "b.csv"\n')

    with pytest.raises(ConfigError, match="duplicate configuration key"):
        load_toml_files(tmp_path)


def test_unknown_keys_are_rejected(tmp_path: Path) -> None:
    write(
        tmp_path / "config.toml",
        """
[datasets.example]
path_csv = "data/example.csv"
target_columns = ["target"]
typo = true
""",
    )

    with pytest.raises(ConfigError, match="validation failed"):
        load_config(tmp_path)


def test_missing_directory_is_an_error(tmp_path: Path) -> None:
    with pytest.raises(ConfigError, match="does not exist"):
        load_config(tmp_path / "missing")


def test_unknown_experiment_model_is_rejected(tmp_path: Path) -> None:
    write(
        tmp_path / "main.toml", BASE_CONFIG.replace('models = ["logreg"]', 'models = ["missing"]')
    )

    with pytest.raises(ConfigError, match="unknown model"):
        load_config(tmp_path)


def test_unknown_model_preprocessor_is_rejected(tmp_path: Path) -> None:
    write(
        tmp_path / "main.toml",
        BASE_CONFIG.replace('preprocessors = ["scaler"]', 'preprocessors = ["missing"]'),
    )

    with pytest.raises(ConfigError, match="unknown preprocessor"):
        load_config(tmp_path)


def test_tuning_metric_must_be_in_experiment_metrics(tmp_path: Path) -> None:
    write(tmp_path / "main.toml", BASE_CONFIG.replace('metric = "accuracy"', 'metric = "missing"'))

    with pytest.raises(ConfigError, match="not in its metrics list"):
        load_config(tmp_path)


@pytest.mark.parametrize(
    "parameter_block",
    [
        # fixed parameter with a search field
        "default = 1\nlow = 0\n",
        # tuned parameter without bounds
        'default = 1.0\ndistribution = "float"\n',
        # log with step
        'default = 1.0\ndistribution = "float"\nlow = 1e-4\nhigh = 1e2\nlog = true\nstep = 0.1\n',
        # log with non-positive lower bound
        'default = 1.0\ndistribution = "float"\nlow = 0.0\nhigh = 1e2\nlog = true\n',
        # integer distribution with a non-integral bound
        'default = 1\ndistribution = "int"\nlow = 0.5\nhigh = 2\n',
        # default outside bounds
        'default = 10.0\ndistribution = "float"\nlow = 0.0\nhigh = 1.0\n',
        # categorical default not in choices
        'default = 2\ndistribution = "categorical"\nchoices = [1, 3]\n',
    ],
)
def test_invalid_parameter_specs_are_rejected(tmp_path: Path, parameter_block: str) -> None:
    write(
        tmp_path / "config.toml",
        f"""
[models.example]
import_path = "sklearn.linear_model.LogisticRegression"

[models.example.parameters.x]
{parameter_block}
""",
    )

    with pytest.raises(ConfigError, match="validation failed"):
        load_config(tmp_path)


def test_metric_methods_are_left_to_the_preflight(tmp_path: Path) -> None:
    write(
        tmp_path / "config.toml",
        """
[metrics.example]
import_path = "sklearn.metrics.accuracy_score"
higher_is_better = true
prediction_methods = ["predict", "not_a_real_method"]
""",
    )

    metric = load_config(tmp_path).metrics["example"]

    assert metric.prediction_methods == ("predict", "not_a_real_method")


def test_metric_needs_at_least_one_prediction_method(tmp_path: Path) -> None:
    write(
        tmp_path / "config.toml",
        """
[metrics.example]
import_path = "sklearn.metrics.accuracy_score"
higher_is_better = true
prediction_methods = []
""",
    )

    with pytest.raises(ConfigError, match="at least one prediction method"):
        load_config(tmp_path)


def test_model_tuning_cannot_override_metric(tmp_path: Path) -> None:
    write(
        tmp_path / "config.toml",
        """
[models.example]
import_path = "sklearn.linear_model.LogisticRegression"

[models.example.tuning]
metric = "accuracy"
""",
    )

    with pytest.raises(ConfigError, match="validation failed"):
        load_config(tmp_path)


def test_minimal_config_with_no_experiments_is_valid(tmp_path: Path) -> None:
    write(
        tmp_path / "config.toml",
        """
[models.example]
import_path = "sklearn.linear_model.LogisticRegression"

[models.example.parameters.C]
default = 1.0
""",
    )

    config = load_config(tmp_path)

    assert config.models["example"].parameters["C"].default == 1.0
    assert config.experiments == {}


def test_repository_configuration_loads() -> None:
    repository_root = Path(__file__).resolve().parents[1]

    config = load_config(repository_root / "config")

    assert "iris" in config.datasets
    assert "main" in config.experiments
    assert config.experiments["main"].tuning.metric in config.experiments["main"].metrics


def test_dataset_accepts_group_and_time_columns(tmp_path: Path) -> None:
    write(
        tmp_path / "config.toml",
        """
[datasets.example]
path_csv = "data/example.csv"
target_columns = ["target"]
index_columns = ["row_id"]
group_column = "patient_id"
time_column = "visit_date"
""",
    )

    dataset = load_config(tmp_path).datasets["example"]

    assert dataset.group_column == "patient_id"
    assert dataset.time_column == "visit_date"


def test_regression_metric_can_request_predictions(tmp_path: Path) -> None:
    write(
        tmp_path / "config.toml",
        """
[metrics.mae]
import_path = "sklearn.metrics.mean_absolute_error"
higher_is_better = false
prediction_methods = ["predict"]
""",
    )

    metric = load_config(tmp_path).metrics["mae"]

    assert metric.prediction_methods == ("predict",)
