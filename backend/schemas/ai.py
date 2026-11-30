from pydantic import BaseModel, Field


class AIClassificationRequest(BaseModel):
    description: str = Field(
        min_length=5,
        max_length=2000,
        description="Customer's service problem in English, Hindi or Hinglish"
    )


class AIClassificationResponse(BaseModel):
    predicted_service: str
    confidence: float
    confirmation_required: bool
    message: str