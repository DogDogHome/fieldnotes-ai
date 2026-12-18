"""Rebuild browser fixtures and metrics. Run from repository root."""
import json
from pathlib import Path
import numpy as np
from sklearn.datasets import load_digits
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, f1_score, confusion_matrix
from sklearn.neighbors import KNeighborsClassifier

X, y = load_digits(return_X_y=True)
train, test = train_test_split(np.arange(len(y)), test_size=.25, stratify=y, random_state=42)
model = KNeighborsClassifier(5, algorithm='brute').fit(X[train], y[train])
pred = model.predict(X[test])
metrics = dict(n_train=len(train), n_test=len(test), accuracy=accuracy_score(y[test], pred),
               macro_f1=f1_score(y[test], pred, average='macro'), matrix=confusion_matrix(y[test], pred).tolist())
print({k:v for k,v in metrics.items() if k!='matrix'})
# Store one pixel as one character. Each row starts with its ground truth.
def encode(indices):
    return [str(y[i]) + ''.join('0123456789abcdefg'[int(p)] for p in X[i]) for i in indices]

Path('public/digits.json').write_text(json.dumps(dict(train=encode(train),test=encode(test),metrics=metrics),separators=(',',':')),encoding='utf8')
