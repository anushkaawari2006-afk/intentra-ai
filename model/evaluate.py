"""Rebuild the browser evaluation fixture from independent synthetic sessions."""
from pathlib import Path
import json
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from time import perf_counter
rng=np.random.default_rng(741)
# Synthetic classes with deliberate overlap. Class set before sampling signals.
y=rng.binomial(1,.25,2400)
rate=np.maximum(1,rng.normal(28+27*y,14+9*y).astype(int))
repeat=rng.binomial(rate,np.clip(rng.normal(.11+.12*y,.07),0,1))
X=np.column_stack([rate,repeat])
a,b,c,d=train_test_split(X,y,test_size=.25,stratify=y,random_state=91)
iso=IsolationForest(random_state=42,contamination=.05).fit(a[c==0])
lr=make_pipeline(StandardScaler(),LogisticRegression()).fit(a,c)
start=perf_counter()
scores=lr.predict_proba(b)[:,1]
mid=perf_counter()
anom=iso.decision_function(b)
end=perf_counter()
out=dict(latency=[round((t*1e6)/len(b),2) for t in (mid-start,end-mid)],rows=np.column_stack([d,scores,anom]).round(5).tolist())
Path(__file__).resolve().parents[1].joinpath('src/results.json').write_text(json.dumps(out))
