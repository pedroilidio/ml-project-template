# Benchmark example: scikit-learn classifiers on ten OpenML datasets

## Purpose

This is an end-to-end example of the template, not a manuscript result. It demonstrates:

- typed benchmark configuration under `config/benchmark/`;
- nested cross-validation over multiple datasets and models;
- repeated scikit-learn metrics;
- MLflow parent/nested runs;
- Friedman and Nemenyi comparisons with a critical-difference diagram.

## Data

Ten small public OpenML classification datasets:

| Name | OpenML ID | Rows | Features | Classes |
| --- | ---: | ---: | ---: | ---: |
| iris | 61 | 150 | 4 | 3 |
| wine | 187 | 178 | 13 | 3 |
| breast_w | 15 | 699 | 9 | 2 |
| diabetes | 37 | 768 | 8 | 2 |
| blood_transfusion | 1464 | 748 | 4 | 2 |
| ionosphere | 59 | 351 | 34 | 2 |
| sonar | 40 | 208 | 60 | 2 |
| heart_statlog | 53 | 270 | 13 | 2 |
| vehicle | 54 | 846 | 18 | 4 |
| segment | 36 | 2310 | 19 | 7 |

Feature columns are numeric or one-hot encoded. Missing feature values are imputed
inside each training fold. Targets are encoded as integers. The data are gitignored
under `data/raw/benchmark/`; run `scripts/examples/download_benchmark_data.py` to
recreate them.

## Models and protocol

The example compares five scikit-learn classifiers under a small nested-CV protocol.

- logistic regression with median imputation and standard scaling;
- random forest with median imputation;
- extra trees with median imputation;
- RBF SVM with median imputation, standard scaling, and probability estimates;
- k-nearest neighbours with median imputation and standard scaling.

Each model has a small Optuna search space and three trials per outer fold. The
protocol is three-fold stratified outer CV and two-fold stratified inner CV. The
primary comparison metric is accuracy; the other configured metrics are descriptive.

## Command

The two download and run commands regenerate the example benchmark.

```bash
uv run --extra examples python scripts/examples/download_benchmark_data.py
uv run python scripts/examples/run_model_comparison.py
```

Outputs:

- `reports/benchmark/critical_difference.pdf`
- `reports/benchmark/critical_difference.png`
- `reports/benchmark/mean_scores.csv`
- `reports/benchmark/average_ranks.csv`
- `reports/benchmark/nemenyi_pvalues.csv`
- `reports/benchmark/friedman_test.txt`

![Critical-difference diagram](../../reports/benchmark/critical_difference.png)

## Result

Friedman test over the ten datasets:

```text
statistic = 6.15228426396
p_value   = 0.188060577601
```

Average ranks (lower is better):

| Model | Average rank |
| --- | ---: |
| RBF SVM | 2.45 |
| Logistic regression | 2.70 |
| Extra trees | 2.90 |
| Random forest | 2.90 |
| K-nearest neighbours | 4.05 |

The Friedman test does **not** reject the null hypothesis at \(\alpha = 0.05\). The
Nemenyi pairwise p-values and critical-difference diagram are therefore descriptive
and must not be interpreted as evidence of significant model differences. The diagram
links all models because no pair is significantly separated at this alpha.

## Limitations

The example has low power and is not a representative or manuscript result.

- Only ten datasets and a three-by-two CV design; the test has low power.
- Hyperparameter tuning is deliberately small (three trials).
- Accuracy is the comparison metric; class imbalance is not addressed by the ranking.
- The SVM uses probability calibration to provide `predict_proba`; this adds cost and
  emits a scikit-learn deprecation warning in the installed version.
- The datasets are not a representative sample of any scientific domain.
- This example does not establish a best model or a manuscript claim.

## References

These references cover the statistical comparison used in the example.

- Demšar, J. (2006). Statistical Comparisons of Classifiers over Multiple Data Sets.
  *Journal of Machine Learning Research*, 7, 1-30.
- scikit-posthocs documentation: <https://scikit-posthocs.readthedocs.io/>.
