"""CPU teaching experiments. No downloads, no patient records."""
import json
from pathlib import Path
from itertools import permutations

import numpy as np
import torch
from torch import nn
from sklearn.datasets import load_digits
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline

SEED = 41
OUT = Path(__file__).resolve().parents[1] / "public" / "learn"


def fit(model, x, y, epochs, lr):
    optimizer = torch.optim.Adam(model.parameters(), lr=lr)
    model.train()
    for _ in range(epochs):
        optimizer.zero_grad()
        loss = nn.functional.cross_entropy(model(x), y)
        loss.backward()
        optimizer.step()
    model.eval()
    return model


def routes():
    # Both directions share a token multiset. Targets depend on the first stop.
    names = ["oslo", "lima", "perth", "kyoto", "accra", "rome", "busan", "dubai"]
    pairs = list(permutations(range(len(names)), 2))
    train = [(a, b) for a, b in pairs if (a + b) % 2 == 0]
    test = [p for p in pairs if p not in train]
    def sentences(rows):
        return [f"{names[a]} to {names[b]}" for a, b in rows]

    x, y = torch.tensor(train), torch.tensor(train)[:, 0]
    z, target = torch.tensor(test), torch.tensor(test)[:, 0]
    bow = make_pipeline(CountVectorizer(), LogisticRegression())
    bow.fit(sentences(train), y.numpy())
    baseline = bow.predict(sentences(test))
    results = {"n": len(test), "bow": int(sum(baseline == target.numpy()))}
    samples = [{"route": s, "gold": names[a], "bow": names[b]}
               for s, (a, _), b in zip(sentences(test), test, baseline)]
    for use_position in (False, True):
        torch.manual_seed(SEED)
        class Reader(nn.Module):
            def __init__(self):
                super().__init__()
                self.token = nn.Embedding(8, 16)
                self.pos = nn.Embedding(2, 16)
                self.block = nn.TransformerEncoderLayer(16, 2, 32, dropout=0, batch_first=True)
                self.head = nn.Linear(16, 8)

            def forward(self, ids):
                hidden = self.token(ids)
                if use_position:
                    hidden = hidden + self.pos(torch.arange(2))
                return self.head(self.block(hidden).mean(dim=1))

        model = fit(Reader(), x, y, 120, 0.008)
        pred = model(z).argmax(1)
        key = "position" if use_position else "unordered"
        results[key] = int((pred == target).sum())
        for record, guess in zip(samples, pred):
            record[key] = names[int(guess)]
    results["examples"] = samples
    return results


def digits():
    torch.manual_seed(SEED)
    data = load_digits()
    a, b = train_test_split(np.arange(len(data.target)), test_size=0.2,
                            stratify=data.target, random_state=SEED)
    images = torch.tensor(data.images / 16, dtype=torch.float32).unsqueeze(1)
    labels = torch.tensor(data.target, dtype=torch.long)
    base = KNeighborsClassifier(3).fit(data.data[a], data.target[a])
    model = nn.Sequential(nn.Conv2d(1, 12, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
                          nn.Conv2d(12, 24, 3, padding=1), nn.ReLU(), nn.Flatten(),
                          nn.Linear(24 * 4 * 4, 10))
    fit(model, images[a], labels[a], 55, 0.01)
    scores = {"n": len(b)}
    for key, batch in [("clean", images[b]), ("shift", nn.functional.pad(
            images[b, :, :, :-1], (1, 0)))]:
        knn = base.predict(batch.flatten(1).numpy() * 16)
        cnn = model(batch).argmax(1).numpy()
        scores[key] = {"knn": int(sum(knn == data.target[b])),
                       "cnn": int(sum(cnn == data.target[b]))}
    return scores


def leakage():
    # Independent random labels. Neighbours can match subject fingerprints only.
    rng = np.random.default_rng(SEED)
    people = np.repeat(np.arange(120), 5)
    x = rng.normal(size=(120, 64))[people] + rng.normal(scale=0.08, size=(600, 64))
    y = rng.permutation(np.arange(120) % 2)[people]
    rows = np.arange(len(people))
    scores = {}
    for key, mask in [("slice", rows % 5 == 0), ("group", people % 5 == 0)]:
        overlap = len(set(people[mask]) & set(people[~mask]))
        model = KNeighborsClassifier(1).fit(x[~mask], y[~mask])
        scores[key] = {"shared": overlap, "n": int(mask.sum()),
                       "correct": int(sum(model.predict(x[mask]) == y[mask]))}
    return scores


if __name__ == "__main__":
    torch.set_num_threads(2)
    result = {"route": routes(), "digits": digits(), "split": leakage()}
    (OUT / "models.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print({k: v for k, v in result["route"].items() if k != "examples"})
    print(result["digits"], result["split"])
