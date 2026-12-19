from __future__ import annotations

import importlib.util
from pathlib import Path


def test_generated_indexes_are_current() -> None:
    generator = Path(__file__).resolve().parents[1] / "generate_indexes.py"
    spec = importlib.util.spec_from_file_location("generate_indexes", generator)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    assert module.main(["--check"]) == 0
