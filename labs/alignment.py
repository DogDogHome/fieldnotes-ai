"""Two offline reproductions of collection and annotation problems."""
import json
import re
import unicodedata
from pathlib import Path

import numpy as np
from sklearn.datasets import load_digits
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline

OUT = Path(__file__).resolve().parents[1] / "public" / "learn"


def normalize(value):
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", value)).casefold()


def clean(rows):
    grouped = {}
    rejected = 0
    for code, title, label in rows:
        key = normalize(code)
        item = (normalize(title), label)
        if not key or not item[0] or label not in ("catalog", "photo", "source"):
            rejected += 1
            continue
        grouped.setdefault(key, []).append(item)
    kept = {k: items[0] for k, items in grouped.items() if len(set(items)) == 1}
    conflicts = [k for k in grouped if k not in kept]
    return kept, {"raw": len(rows), "kept": len(kept), "missing": rejected,
                  "duplicates": sum(len(grouped[k]) - 1 for k in kept),
                  "conflict_rows": sum(len(grouped[k]) for k in conflicts)}


def catalog():
    # Synthetic metadata. Split by material, never by individual title.
    names = "陈皮 茯苓 当归 黄芪 桔梗 甘草 白芍 山药 党参 麦冬 薄荷 菊花".split()
    templates = [
        ("catalog", ["目录索引", "条目名称", "名称索引", "目录条目"]),
        ("photo", ["标本照片", "图像采集", "标本图像", "采集照片"]),
        ("source", ["文献出处", "参考文献", "出处页码", "文献页码"]),
    ]
    rows = [(f"M{i:02}-{j}", name + titles[i % 4], label)
            for i, name in enumerate(names) for j, (label, titles) in enumerate(templates)]
    rows += [("Ｍ００-０", " 陈 皮 目录索引 ", "catalog"), rows[1],
             ("M12-1", "索引", "catalog"), ("m12-1", "索引", "photo"),
             ("M13-2", "", "photo"), ("", "参考文献", "source")]
    kept, summary = clean(rows)
    training = [v for k, v in kept.items() if int(k[1:3]) < 9]
    test = [v for k, v in kept.items() if int(k[1:3]) >= 9]
    pipe = make_pipeline(TfidfVectorizer(analyzer="char", ngram_range=(1, 2)),
                         LogisticRegression(max_iter=300))
    x, y = zip(*training)
    pipe.fit(x, y)
    tx, ty = zip(*test)
    predictions = pipe.predict(tx)
    summary.update(n=len(ty), correct=int(sum(predictions == ty)), train=len(training),
                   examples=[dict(title=v, expected=a, predicted=b)
                             for v, a, b in zip(tx, ty, predictions)])
    return summary


def describe(image):
    # Independent of the digit label. Describe a complete view before masking it.
    return " ".join(f"region{i}level{int(piece.mean() // 3)}"
                    for i, piece in enumerate(image.reshape(4, 2, 4, 2)
                                              .transpose(0, 2, 1, 3).reshape(16, 4)))


def paired():
    data = load_digits()
    y = data.target
    train, test = train_test_split(np.arange(len(y)), stratify=y, test_size=0.2, random_state=41)
    notes = {int(i): describe(img) for i, img in enumerate(data.images)}
    partial = data.images.copy()
    partial[:, :, 4:] = 0
    partial = partial.reshape(len(y), -1) / 16
    image_model = LogisticRegression(max_iter=500).fit(partial[train], y[train])
    text_model = make_pipeline(TfidfVectorizer(), LogisticRegression(max_iter=500))
    text_model.fit([notes[i] for i in train], y[train])
    image = image_model.predict_proba(partial[test])
    result = {"n": len(test), "image": int(sum(image.argmax(1) == y[test]))}
    for name, ids in [("aligned", test), ("offset", np.roll(test, 1))]:
        text = text_model.predict_proba([notes[i] for i in ids])
        pred = ((text + image) / 2).argmax(1)
        result[name] = {"text": int(sum(text.argmax(1) == y[test])),
                        "fusion": int(sum(pred == y[test])),
                        "mismatched": int(sum(test != ids))}
    return result


if __name__ == "__main__":
    replay = {"catalog": catalog(), "paired": paired()}
    (OUT / "alignment.json").write_text(json.dumps(replay, ensure_ascii=False, indent=2) + "\n",
                                         encoding="utf-8")
    print(replay["paired"])
    print({k: v for k, v in replay["catalog"].items() if k != "examples"})
