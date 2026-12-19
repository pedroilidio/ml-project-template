from __future__ import annotations

import importlib.util
from pathlib import Path


def test_generated_reference_is_current() -> None:
    generator = Path(__file__).resolve().parents[1] / "generate_reference.py"
    spec = importlib.util.spec_from_file_location("generate_reference", generator)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    assert module.main(["--check"]) == 0
