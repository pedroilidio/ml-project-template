"""Example project-specific estimator for notebook prototypes."""

from __future__ import annotations

from typing import Any

from sklearn.base import BaseEstimator, ClassifierMixin
from sklearn.linear_model import LogisticRegression


class PrototypeClassifier(ClassifierMixin, BaseEstimator):
    """Logistic regression with an explicit, simple wrapper."""

    def __init__(self, alpha: float = 1.0, max_iter: int = 1000) -> None:
        self.alpha = alpha
        self.max_iter = max_iter

    def fit(self, X: Any, y: Any) -> PrototypeClassifier:
        self.estimator_ = LogisticRegression(
            alpha=self.alpha, max_iter=self.max_iter
        )
        self.estimator_.fit(X, y)
        self.classes_ = self.estimator_.classes_
        return self

    def predict(self, X: Any) -> Any:
        return self.estimator_.predict(X)

    def predict_proba(self, X: Any) -> Any:
        return self.estimator_.predict_proba(X)
