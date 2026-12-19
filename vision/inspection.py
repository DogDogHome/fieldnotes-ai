"""KolektorSDD, Tabernik et al., CC BY-NC-SA 4.0. See docs/research-2026-h2.md.
Image-level triage benchmark. Labels come solely from masks. No line control."""
from io import BytesIO
import json
from pathlib import Path
import re
from time import perf_counter
from zipfile import ZipFile
import numpy as np
from PIL import Image
from scipy.ndimage import uniform_filter
from sklearn.ensemble import ExtraTreesClassifier
from sklearn.metrics import average_precision_score, roc_auc_score


def split_ids(z):
    # Read literal part IDs in the official ASCII split file, never execute pickle.
    parts = re.split(rb"\(lp\d+\n", z.read("split.pyb"))
    groups = [set(re.findall(r"'(kos\d+)'", p.decode("ascii"))) for p in parts]
    groups = [g for g in groups if 15 <= len(g) <= 35]
    assert len(groups) == 6
    folds = list(zip(groups[:3], groups[3:]))
    assert sum(len(test) for _, test in folds)==len(set.union(*groups[3:]))==50
    assert all(not train & test and len(train | test)==50 for train,test in folds)
    return folds


def features(img):
    # Custom low-resolution CPU baseline, not the original paper's protocol.
    gray = np.asarray(img.convert("L").resize((256,704),Image.Resampling.BILINEAR),
                      dtype=np.float32)[12:-12,10:-10]
    out = [gray.mean(),gray.std()]
    for box in [(3,15),(15,3),(9,9),(31,31)]:
        contrast = uniform_filter(gray, box) - gray
        for field in (contrast, -contrast):
            out.extend([field.std(),field.max(),*np.percentile(field,[99,99.9,99.99])])
            for patch in [(3,7),(7,3),(13,13)]:
                out.append(uniform_filter(np.maximum(field,0),patch).max())
    return out


def review(scores, fraction):
    if not 0 <= fraction <= 1:
        raise ValueError("Invalid fraction")
    chosen = np.zeros(len(scores),bool)
    chosen[np.argsort(-scores, kind="stable")[:int(fraction*len(scores))]] = True
    return chosen


def run():
    with ZipFile(".data/folds.zip") as f:
        folds = split_ids(f)
    rows, labels, times = [], [], []
    with ZipFile(".data/ksdd.zip") as z:
        names = sorted(n for n in z.namelist() if re.fullmatch(r"kos\d+/Part\d+\.jpg",n))
        for name in names:
            with Image.open(BytesIO(z.read(name[:-4]+"_label.bmp"))) as mask:
                labels.append(int(mask.convert("L").getbbox() is not None))
            start = perf_counter()
            with Image.open(BytesIO(z.read(name))) as im:
                rows.append(features(im))
            times.append(1000*(perf_counter()-start))
    assert len(rows)==399 and sum(labels)==52, (len(rows),sum(labels))
    x, y = np.asarray(rows), np.asarray(labels)
    ids = np.asarray([n.split("/")[0] for n in names])
    pred, assignment = np.zeros(len(y)), np.full(len(y), -1)
    ap = []
    for i,(train,test) in enumerate(folds):
        a,b = np.isin(ids,list(train)),np.isin(ids,list(test))
        assert np.all(a ^ b)
        model = ExtraTreesClassifier(n_estimators=150,class_weight="balanced",
                                     random_state=19,n_jobs=1).fit(x[a],y[a])
        pred[b] = model.predict_proba(x[b])[:,1]
        assignment[b]=i
        ap.append(average_precision_score(y[b],pred[b]))
    assert (assignment>=0).all()
    budgets = {}
    for fraction in (.1,.2,.3):
        picked = np.zeros(len(y),bool)
        for i in range(3):
            b=assignment==i
            picked[b]=review(pred[b],fraction)
        missed = (y==1) & ~picked
        budgets[str(fraction)] = dict(reviewed=int(picked.sum()), missed=int(missed.sum()),
                                      defect_recall=float(y[picked].sum()/y.sum()),
                                      missed_images=np.array(names)[missed].tolist())
    return dict(dataset="KolektorSDD", unit="view", n=len(y), positives=int(y.sum()),
                fold_AP=ap, mean_AP=float(np.mean(ap)), pooled_AP=average_precision_score(y,pred),
                pooled_AUROC=roc_auc_score(y,pred), budgets=budgets,
                decode_features_p95_ms=float(np.percentile(times,95)),
                predictions=[dict(image=n, fold=int(f), score=float(p), label=int(v))
                             for n,f,p,v in zip(names,assignment,pred,y)])


if __name__=="__main__":
    r=run()
    Path("results").mkdir(exist_ok=True)
    Path("results/inspection.json").write_text(json.dumps(r,indent=2),encoding="utf8")
    print({k:v for k,v in r.items() if k!="predictions"})
