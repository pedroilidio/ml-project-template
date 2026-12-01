import pytest

from mlproject.imports import ImportPathError, import_attribute


def test_import_attribute_returns_callable() -> None:
    assert import_attribute("sklearn.metrics.accuracy_score", "metric").__name__ == (
        "accuracy_score"
    )


def test_import_attribute_rejects_unknown_attribute() -> None:
    with pytest.raises(ImportPathError, match="has no attribute"):
        import_attribute("mlproject.evaluation.not_a_metric", "metric")
