import pytest
from mlproject_experiments import Experiment, ExperimentContext, ExperimentResult
from mlproject_experiments.registry import available, get, register


class DummyExperiment:
    kind = "dummy"

    def run(self, context: ExperimentContext) -> ExperimentResult:
        return ExperimentResult(summary="ok")


def test_register_and_lookup() -> None:
    register(DummyExperiment)

    assert get("dummy") is DummyExperiment
    assert "dummy" in available()
    assert isinstance(DummyExperiment(), Experiment)


def test_unknown_kind_lists_available() -> None:
    with pytest.raises(KeyError, match="unknown experiment kind"):
        get("does-not-exist")
