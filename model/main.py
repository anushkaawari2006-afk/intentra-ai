"""Anomaly signal for the local lab. Synthetic examples, no personal data."""
import numpy as np
from fastapi import FastAPI
from pydantic import BaseModel, Field
from sklearn.ensemble import IsolationForest

app = FastAPI()
rand = np.random.default_rng(24)
rates = rand.integers(1, 45, size=1500)
baseline = np.column_stack([rates, rand.binomial(rates, 0.10)])
model = IsolationForest(n_estimators=100, random_state=24, contamination=0.03).fit(baseline)

class Signals(BaseModel):
    rate: int = Field(ge=0, le=1000000)
    repeats: int = Field(ge=0, le=1000000)

@app.post("/analyze")
def analyze(sample: Signals):
    value = model.decision_function([[sample.rate, sample.repeats]])[0]
    return {"unusual": bool(value < 0)}
