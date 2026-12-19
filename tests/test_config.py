from pathlib import Path

import pytest

from mlproject.config import (
    ConfigError,
    config_to_dict,
    load_config,
    load_toml_files,
    resolve_experiment_selection,
)

BASE_CONFIG = """
[datasets.example]
path_csv = "data/example.csv"
target_columns = ["target"]
index_columns = ["row_id"]
display_name = "Example"

[preprocessors.scaler]
import_path = "sklearn.preprocessing.StandardScaler"

[preprocessors.scaler.parameters.with_mean]
default = true

[preprocessors.scaler.parameters.with_std]
default = true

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

[models.logreg.parameters.alpha]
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

[experiments.classification]
kind = "nested_cross_validation"
task_type = "classification"

[experiments.classification.tuning]
metric = "accuracy"
n_trials = 3
storage = "sqlite:///runs/optuna/main.db"

[experiments.classification.cross_validation.outer]
import_path = "sklearn.model_selection.StratifiedKFold"
parameters = { n_splits = 5, shuffle = true, random_state = 1729 }

[experiments.classification.cross_validation.inner]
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
    assert config.models["logreg"].parameters["alpha"].distribution == "float"
    assert config.models["logreg"].parameters["max_iter"].distribution is None
    assert config.models["logreg"].tuning is not None
    assert config.models["logreg"].tuning.n_trials == 3
    assert config.metrics["auroc"].parameters["multi_class"] == "ovr"
    assert config.experiments["classification"].tuning.metric == "accuracy"
    assert config.experiments["classification"].cross_validation.outer.import_path.endswith(
        "StratifiedKFold"
    )
    selection = resolve_experiment_selection(
        config, config.experiments["classification"], "classification"
    )
    assert selection.models == ("logreg",)
    assert selection.datasets == ("example",)
    assert selection.metrics == ("accuracy", "auroc")
    assert config.plotting.defaults.formats == ("pdf", "png")
    assert config.plotting.defaults.figure_size == (6.0, 4.0)

    dumped = config_to_dict(config)
    assert dumped["datasets"]["example"]["target_columns"] == ["target"]
    assert dumped["metrics"]["auroc"]["prediction_methods"] == [
        "predict_proba",
        "decision_function",
    ]
    assert dumped["plotting"]["defaults"]["formats"] == ["pdf", "png"]


def test_nested_toml_files_are_merged(tmp_path: Path) -> None:
    write(tmp_path / "main.toml", BASE_CONFIG)
    nested = tmp_path / "models"
    nested.mkdir()
    write(
        nested / "extra.toml",
        """
[models.extra]
import_path = "sklearn.linear_model.LogisticRegression"
""",
    )

    config = load_config(tmp_path)

    assert "extra" in config.models
    assert "logreg" in config.models


def test_single_toml_file_path_is_supported(tmp_path: Path) -> None:
    path = tmp_path / "single.toml"
    write(
        path,
        """
[models.single]
import_path = "sklearn.linear_model.LogisticRegression"
""",
    )

    config = load_config(path)

    assert set(config.models) == {"single"}


def test_sibling_config_roots_are_loaded_separately(tmp_path: Path) -> None:
    main = tmp_path / "classification"
    minimal = tmp_path / "minimal"
    main.mkdir()
    minimal.mkdir()
    write(main / "main.toml", BASE_CONFIG)
    write(
        minimal / "config.toml",
        """
[models.only_minimal]
import_path = "sklearn.linear_model.LogisticRegression"
""",
    )

    main_config = load_config(main)
    minimal_config = load_config(minimal)

    assert "logreg" in main_config.models
    assert "only_minimal" not in main_config.models
    assert set(minimal_config.models) == {"only_minimal"}


def test_parent_with_conflicting_roots_reports_duplicate_keys(tmp_path: Path) -> None:
    main = tmp_path / "classification"
    minimal = tmp_path / "minimal"
    main.mkdir()
    minimal.mkdir()
    write(main / "main.toml", BASE_CONFIG)
    write(minimal / "config.toml", BASE_CONFIG)

    with pytest.raises(ConfigError, match="duplicate configuration key"):
        load_config(tmp_path)


def test_non_toml_file_path_is_rejected(tmp_path: Path) -> None:
    path = tmp_path / "config.txt"
    write(path, "")

    with pytest.raises(ConfigError, match=r"must end in \.toml"):
        load_config(path)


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


def test_only_selection_rejects_unknown_model(tmp_path: Path) -> None:
    write(
        tmp_path / "main.toml",
        BASE_CONFIG + '\n[experiments.classification.only]\nmodels = ["missing"]\n',
    )

    with pytest.raises(ConfigError, match="only selects unknown models"):
        load_config(tmp_path)


def test_exclude_selection_rejects_unknown_metric(tmp_path: Path) -> None:
    write(
        tmp_path / "main.toml",
        BASE_CONFIG + '\n[experiments.classification.exclude]\nmetrics = ["missing"]\n',
    )

    with pytest.raises(ConfigError, match="excludes unknown metrics"):
        load_config(tmp_path)


def test_selection_names_must_be_unique(tmp_path: Path) -> None:
    write(
        tmp_path / "main.toml",
        BASE_CONFIG + '\n[experiments.classification.only]\nmetrics = ["accuracy", "accuracy"]\n',
    )

    with pytest.raises(ConfigError, match="validation failed"):
        load_config(tmp_path)


def test_only_selection_defaults_omitted_dimensions_to_all(tmp_path: Path) -> None:
    write(
        tmp_path / "main.toml",
        BASE_CONFIG + '\n[experiments.classification.only]\nmetrics = ["accuracy"]\n',
    )

    config = load_config(tmp_path)
    selection = resolve_experiment_selection(
        config, config.experiments["classification"], "classification"
    )

    assert selection.models == ("logreg",)
    assert selection.datasets == ("example",)
    assert selection.metrics == ("accuracy",)


def test_exclude_selection_removes_names(tmp_path: Path) -> None:
    write(
        tmp_path / "main.toml",
        BASE_CONFIG + '\n[experiments.classification.exclude]\nmetrics = ["auroc"]\n',
    )

    config = load_config(tmp_path)
    selection = resolve_experiment_selection(
        config, config.experiments["classification"], "classification"
    )

    assert selection.metrics == ("accuracy",)


def test_only_and_exclude_are_mutually_exclusive(tmp_path: Path) -> None:
    write(
        tmp_path / "main.toml",
        BASE_CONFIG
        + '\n[experiments.classification.only]\nmodels = ["logreg"]\n'
        + '\n[experiments.classification.exclude]\nmetrics = ["auroc"]\n',
    )

    with pytest.raises(ConfigError, match="cannot define both"):
        load_config(tmp_path)


def test_excluding_the_only_dataset_is_rejected(tmp_path: Path) -> None:
    write(
        tmp_path / "main.toml",
        BASE_CONFIG + '\n[experiments.classification.exclude]\ndatasets = ["example"]\n',
    )

    with pytest.raises(ConfigError, match="has no datasets"):
        load_config(tmp_path)


def test_unknown_model_preprocessor_is_rejected(tmp_path: Path) -> None:
    write(
        tmp_path / "main.toml",
        BASE_CONFIG.replace('preprocessors = ["scaler"]', 'preprocessors = ["missing"]'),
    )

    with pytest.raises(ConfigError, match="unknown preprocessor"):
        load_config(tmp_path)


def test_tuning_metric_must_be_in_effective_metrics(tmp_path: Path) -> None:
    write(
        tmp_path / "main.toml",
        BASE_CONFIG + '\n[experiments.classification.only]\nmetrics = ["auroc"]\n',
    )

    with pytest.raises(ConfigError, match="not in its effective metrics"):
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

[models.example.parameters.alpha]
default = 1.0
""",
    )

    config = load_config(tmp_path)

    assert config.models["example"].parameters["alpha"].default == 1.0
    assert config.experiments == {}


def test_repository_configuration_roots_load() -> None:
    repository_root = Path(__file__).resolve().parents[1]

    main = load_config(repository_root / "config/classification")
    minimal = load_config(repository_root / "config/minimal")
    tabpfn = load_config(repository_root / "config/tabpfn")

    assert "iris" in main.datasets
    assert "classification" in main.experiments
    main_selection = resolve_experiment_selection(
        main, main.experiments["classification"], "classification"
    )
    assert main.experiments["classification"].tuning.metric in main_selection.metrics
    assert "minimal" in minimal.experiments
    minimal_selection = resolve_experiment_selection(
        minimal, minimal.experiments["minimal"], "minimal"
    )
    assert minimal.experiments["minimal"].tuning.metric in minimal_selection.metrics
    tabpfn_selection = resolve_experiment_selection(tabpfn, tabpfn.experiments["tabpfn"], "tabpfn")
    assert tabpfn.models["tabpfn"].import_path == "tabpfn.TabPFNClassifier"
    assert tabpfn.experiments["tabpfn"].tuning.metric in tabpfn_selection.metrics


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


def test_nested_component_definitions_are_parsed(tmp_path: Path) -> None:
    write(
        tmp_path / "config.toml",
        """
[preprocessors.imputer]
import_path = "sklearn.impute.SimpleImputer"

[preprocessors.imputer.parameters.strategy]
default = "mean"

[preprocessors.scaler]
import_path = "sklearn.preprocessing.StandardScaler"
preprocessors = ["imputer"]

[preprocessors.scaler.parameters.with_mean]
default = true
distribution = "categorical"
choices = [true, false]

[wrappers.ovr]
import_path = "sklearn.multiclass.OneVsRestClassifier"
preprocessors = ["scaler"]

[wrappers.ovr.parameters.n_jobs]
default = 1
distribution = "int"
low = 1
high = 4
step = 1
""",
    )

    config = load_config(tmp_path)

    assert config.preprocessors["scaler"].preprocessors == ("imputer",)
    assert config.preprocessors["scaler"].parameters["with_mean"].distribution == ("categorical")
    assert config.wrappers["ovr"].preprocessors == ("scaler",)
    assert config.wrappers["ovr"].parameters["n_jobs"].distribution == "int"


def test_unknown_nested_preprocessor_is_rejected(tmp_path: Path) -> None:
    write(
        tmp_path / "config.toml",
        """
[preprocessors.example]
import_path = "sklearn.preprocessing.StandardScaler"
preprocessors = ["missing"]
""",
    )

    with pytest.raises(ConfigError, match="references unknown preprocessor"):
        load_config(tmp_path)


def test_component_reference_cycle_is_rejected(tmp_path: Path) -> None:
    write(
        tmp_path / "config.toml",
        """
[preprocessors.a]
import_path = "sklearn.preprocessing.StandardScaler"
preprocessors = ["b"]

[preprocessors.b]
import_path = "sklearn.preprocessing.StandardScaler"
wrappers = ["w"]

[wrappers.w]
import_path = "sklearn.multiclass.OneVsRestClassifier"
preprocessors = ["a"]
""",
    )

    with pytest.raises(ConfigError, match="configuration cycle detected"):
        load_config(tmp_path)


def test_self_referential_preprocessor_is_rejected(tmp_path: Path) -> None:
    write(
        tmp_path / "config.toml",
        """
[preprocessors.a]
import_path = "sklearn.preprocessing.StandardScaler"
preprocessors = ["a"]
""",
    )

    with pytest.raises(ConfigError, match="configuration cycle detected"):
        load_config(tmp_path)


def test_duplicate_nested_component_names_are_rejected(tmp_path: Path) -> None:
    write(
        tmp_path / "config.toml",
        """
[preprocessors.a]
import_path = "sklearn.preprocessing.StandardScaler"
preprocessors = ["b", "b"]

[preprocessors.b]
import_path = "sklearn.preprocessing.MinMaxScaler"
""",
    )

    with pytest.raises(ConfigError, match="validation failed"):
        load_config(tmp_path)


def test_component_parameter_values_must_be_spec_tables(tmp_path: Path) -> None:
    write(
        tmp_path / "config.toml",
        """
[preprocessors.example]
import_path = "sklearn.preprocessing.StandardScaler"
parameters = { with_mean = true }
""",
    )

    with pytest.raises(ConfigError, match="validation failed"):
        load_config(tmp_path)


def test_component_parameter_spec_needs_a_default(tmp_path: Path) -> None:
    write(
        tmp_path / "config.toml",
        """
[preprocessors.example.parameters.with_mean]
distribution = "categorical"
choices = [true, false]
""",
    )

    with pytest.raises(ConfigError, match="validation failed"):
        load_config(tmp_path)


def test_wrapper_estimator_argument_cannot_be_a_parameter(tmp_path: Path) -> None:
    write(
        tmp_path / "config.toml",
        """
[wrappers.example]
import_path = "sklearn.multiclass.OneVsRestClassifier"
estimator_argument = "estimator"

[wrappers.example.parameters.estimator]
default = 1
""",
    )

    with pytest.raises(ConfigError, match="validation failed"):
        load_config(tmp_path)
