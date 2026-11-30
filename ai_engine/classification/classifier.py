from pathlib import Path
import joblib

MODEL_PATH = Path(__file__).resolve().parent / "service_classifier.joblib"

model = joblib.load(MODEL_PATH)


def classify_service(description: str):

    if not description or not description.strip():
        raise ValueError("Service description cannot be empty.")

    cleaned_description = description.strip()

    prediction = str(model.predict([cleaned_description])[0])

    probabilities = model.predict_proba([cleaned_description])[0]

    confidence = float(max(probabilities))

    return {
        "predicted_service": prediction,
        "confidence": round(confidence * 100, 2)
    }