from pathlib import Path
import joblib

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline, FeatureUnion
from sklearn.model_selection import (
    train_test_split,
    StratifiedKFold,
    cross_val_score
)
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix
)


from training_data import TRAINING_DATA


# ==========================================
# 1. PREPARE DATASET
# ==========================================

X = [item[0].strip().lower() for item in TRAINING_DATA]
y = [item[1] for item in TRAINING_DATA]

print("\n========== DATASET INFORMATION ==========")
print(f"Total examples: {len(X)}")
print(f"Service categories: {len(set(y))}")


# ==========================================
# 2. SPLIT DATASET
# ==========================================

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.25,
    random_state=42,
    stratify=y
)


# ==========================================
# 3. COMBINE WORD AND CHARACTER FEATURES
# ==========================================

features = FeatureUnion([
    (
        "word_features",
        TfidfVectorizer(
            analyzer="word",
            ngram_range=(1, 2),
            sublinear_tf=True,
            strip_accents="unicode"
        )
    ),
    (
        "character_features",
        TfidfVectorizer(
            analyzer="char_wb",
            ngram_range=(2, 5),
            sublinear_tf=True
        )
    )
])


# ==========================================
# 4. CREATE CLASSIFICATION MODEL
# ==========================================

model = Pipeline([
    ("features", features),

    (
        "classifier",
        LogisticRegression(
            C=2.0,
            max_iter=3000,
            class_weight="balanced",
            solver="lbfgs"
        )
    )
])


# ==========================================
# 5. TRAIN AND TEST MODEL
# ==========================================

print("\n========== TRAINING MODEL ==========")

model.fit(X_train, y_train)

predictions = model.predict(X_test)

accuracy = accuracy_score(y_test, predictions)

print("\n========== TEST RESULTS ==========")

print(f"Test Accuracy: {accuracy * 100:.2f}%")

print("\nClassification Report:")

print(
    classification_report(
        y_test,
        predictions,
        zero_division=0
    )
)

print("\nConfusion Matrix:")

print(
    confusion_matrix(
        y_test,
        predictions,
        labels=sorted(set(y))
    )
)


# ==========================================
# 6. CROSS-VALIDATION
# ==========================================

print("\n========== CROSS VALIDATION ==========")

cv = StratifiedKFold(
    n_splits=3,
    shuffle=True,
    random_state=42
)

cv_scores = cross_val_score(
    model,
    X,
    y,
    cv=cv,
    scoring="accuracy"
)

print(f"Fold scores: {cv_scores}")
print(f"Mean CV Accuracy: {cv_scores.mean() * 100:.2f}%")
print(f"Standard Deviation: {cv_scores.std() * 100:.2f}%")


# ==========================================
# 7. TRAIN FINAL MODEL ON FULL DATASET
# ==========================================

print("\n========== TRAINING FINAL MODEL ==========")

model.fit(X, y)


# ==========================================
# 8. SAVE MODEL
# ==========================================

MODEL_PATH = (
    Path(__file__).resolve().parent
    / "service_classifier.joblib"
)

joblib.dump(model, MODEL_PATH)


print("\n=========================================")
print("AI MODEL TRAINED SUCCESSFULLY!")
print(f"Total examples: {len(X)}")
print(f"Categories: {len(set(y))}")
print(f"Test accuracy: {accuracy * 100:.2f}%")
print(f"Mean CV accuracy: {cv_scores.mean() * 100:.2f}%")
print(f"Model saved at: {MODEL_PATH}")
print("=========================================")