from fastapi import APIRouter, HTTPException

from backend.schemas.ai import (
    AIClassificationRequest,
    AIClassificationResponse
)

from ai_engine.classification.classifier import classify_service


router = APIRouter(
    prefix="/ai",
    tags=["AI Classification"]
)


@router.post(
    "/classify",
    response_model=AIClassificationResponse
)
def classify_customer_request(data: AIClassificationRequest):

    try:
        result = classify_service(data.description)

        confidence = result["confidence"]

        return AIClassificationResponse(
            predicted_service=result["predicted_service"],
            confidence=confidence,
            confirmation_required=confidence < 70,
            message=(
                "Please confirm the suggested service category."
                if confidence < 70
                else "Service category identified successfully."
            )
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"AI classification failed: {str(error)}"
        )