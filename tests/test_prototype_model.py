from sklearn.datasets import load_iris

from mlproject.models.prototype import PrototypeClassifier


def test_prototype_classifier_fits_and_predicts() -> None:
    X, y = load_iris(return_X_y=True)
    model = PrototypeClassifier(alpha=1.0, max_iter=1000).fit(X, y)

    assert model.predict(X).shape == (len(y),)
    assert model.predict_proba(X).shape == (len(y), 3)
    assert model.get_params()["alpha"] == 1.0
