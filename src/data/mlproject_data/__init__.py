"""Dataset loading and cross-validation split planning."""

from .loader import DatasetError, LoadedDataset, load_dataset
from .splits import (
    CVPlan,
    Fold,
    OuterFold,
    build_splitter,
    make_cv_plan,
    make_inner_folds,
    make_outer_folds,
)

__all__ = [
    "CVPlan",
    "DatasetError",
    "Fold",
    "LoadedDataset",
    "OuterFold",
    "build_splitter",
    "load_dataset",
    "make_cv_plan",
    "make_inner_folds",
    "make_outer_folds",
]
