"""Round 3 training: English + Hindi/Hinglish, calibrated 'not sure' band, side-by-side comparison with the Round 2 model.
Run from the ml/ folder:  python train.py"""
import json, math, random
import numpy as np
from scipy.sparse import csr_matrix
from sklearn.linear_model import LogisticRegression
from featurize import feature_counts, vectorize
import featurize_v1
from gen_train import make, LABELS
from hand_data import VAL, TEST
from multi_data import make_multi, VAL_HI, TEST_HI
from extra_en import make_extra

random.seed(11)
train = make(9000) + make_extra(3500) + make_multi(5000)
random.Random(3).shuffle(train)
VAL_ALL = VAL + VAL_HI
print("train", len(train), "val en/hi", len(VAL), len(VAL_HI), "test en/hi", len(TEST), len(TEST_HI))
for ds in (VAL, VAL_HI, TEST, TEST_HI):
    for t, l in ds: assert all(x in LABELS for x in l), (t, l)

df = {}
for t, _ in train:
    for k in feature_counts(t): df[k] = df.get(k, 0) + 1
keys = sorted(k for k, n in df.items() if n >= 3)
vocab = {k: i for i, k in enumerate(keys)}
idf = [math.log((1 + len(train)) / (1 + df[k])) + 1 for k in keys]
print("vocab", len(vocab))

def matrix(ds, voc=vocab, idf_=idf, vec=vectorize):
    rows, cols, vals = [], [], []
    for r, (t, _) in enumerate(ds):
        for i, v in vec(t, voc, idf_).items(): rows.append(r); cols.append(i); vals.append(v)
    return csr_matrix((vals, (rows, cols)), shape=(len(ds), len(voc)))
def Y(ds): return np.array([[1 if l in labs else 0 for l in LABELS] for _, labs in ds])

Xtr, Ytr, Xv, Yv = matrix(train), Y(train), matrix(VAL_ALL), Y(VAL_ALL)

def fit(C):
    ms = []
    for j in range(len(LABELS)):
        m = LogisticRegression(C=C, max_iter=3000, class_weight="balanced"); m.fit(Xtr, Ytr[:, j]); ms.append(m)
    return ms
def probs(ms, X, prune=0.0):
    out = []
    for m in ms:
        w = m.coef_[0].copy(); w[np.abs(w) < prune] = 0
        out.append(1 / (1 + np.exp(-(X @ w + m.intercept_[0]))))
    return np.array(out).T
def micro_f1(P, Yt, th):
    pred = P >= th; tp = (pred & (Yt == 1)).sum(); fp = (pred & (Yt == 0)).sum(); fn = (~pred & (Yt == 1)).sum()
    return 2 * tp / max(1, 2 * tp + fp + fn)

best = None
for C in (2, 4, 8, 16, 32, 64):
    ms = fit(C); f = micro_f1(probs(ms, Xv), Yv, 0.5)
    print("C", C, "val micro-F1", round(f, 3))
    if best is None or f > best[0]: best = (f, C, ms)
_, C, ms = best
print("chosen C", C)

PRUNE = 0.25
Pv = probs(ms, Xv, PRUNE)
ths, los = [], []
for j in range(len(LABELS)):
    cands = [(micro_f1(Pv[:, [j]], Yv[:, [j]], t), -abs(t - .5), t) for t in (0.3, 0.4, 0.5, 0.6, 0.7)]
    th = max(cands)[2] if Yv[:, j].sum() >= 3 else 0.5
    ths.append(th); los.append(round(max(0.15, th - 0.25), 2))
print("thresholds", dict(zip(LABELS, ths)))

model = {"version": 2, "labels": LABELS, "thresholds": ths, "lo": los, "vocab": vocab, "idf": [round(x, 5) for x in idf],
         "intercept": [round(float(m.intercept_[0]), 5) for m in ms], "weights": []}
nz = 0
for m in ms:
    w = m.coef_[0]; items = {int(i): round(float(w[i]), 4) for i in np.nonzero(np.abs(w) >= PRUNE)[0]}
    nz += len(items); model["weights"].append(items)
print("non-zero weights", nz)
json.dump(model, open("../public/model/clause-model.json", "w"), separators=(",", ":"), ensure_ascii=False)

def predict_with(mdl, vec, texts):
    out = []
    for t in texts:
        v = vec(t, mdl["vocab"], mdl["idf"]); row = []
        for j in range(len(mdl["labels"])):
            z = mdl["intercept"][j] + sum(mdl["weights"][j].get(i, 0) * x for i, x in v.items())
            row.append(1 / (1 + math.exp(-z)))
        out.append(row)
    return np.array(out)

# the Round 2 model, loaded the way it was: JSON keys are strings
base = json.load(open("baseline_model_v1.json"))
for w in base["weights"]:
    for k in list(w): w[int(k)] = w.pop(k)

def score(P, ds, th, lo=None):
    Yt = Y(ds); pred = P >= th
    per = {}; TP = FP = FN = 0
    for j, l in enumerate(LABELS):
        tp = int((pred[:, j] & (Yt[:, j] == 1)).sum()); fp = int((pred[:, j] & (Yt[:, j] == 0)).sum()); fn = int((~pred[:, j] & (Yt[:, j] == 1)).sum())
        p = tp / max(1, tp + fp); r = tp / max(1, tp + fn); f1 = 2 * p * r / max(1e-9, p + r)
        per[l] = {"support": int(Yt[:, j].sum()), "precision": round(p, 3), "recall": round(r, 3), "f1": round(f1, 3)}
        TP += tp; FP += fp; FN += fn
    res = {"micro_f1": round(2 * TP / max(1, 2 * TP + FP + FN), 3), "macro_f1": round(sum(v["f1"] for v in per.values()) / len(LABELS), 3),
           "exact_match": round(float((pred == (Yt == 1)).all(axis=1).mean()), 3), "labels": per}
    if lo is not None:   # the "not sure" band: lo <= p < threshold
        band = (P >= lo) & (P < th)
        conf = pred
        res["abstain"] = {
            "band_pairs": int(band.sum()),
            "band_precision": round(float(((Yt == 1) & band).sum() / max(1, band.sum())), 3),
            "confident_precision": round(float(((Yt == 1) & conf).sum() / max(1, conf.sum())), 3),
            "positives_in_band": int(((Yt == 1) & band).sum()), "positives_total": int((Yt == 1).sum()),
        }
    return res

th = np.array(ths); lo = np.array(los)
report = {"train_size": len(train), "val_size": len(VAL_ALL), "C": C, "sets": {}}
for name, ds in (("english", TEST), ("hinglish", TEST_HI)):
    new = score(predict_with(model, vectorize, [t for t, _ in ds]), ds, th, lo)
    old = score(predict_with(base, featurize_v1.vectorize, [t for t, _ in ds]), ds, np.array(base["thresholds"]))
    report["sets"][name] = {"size": len(ds), "round2": old, "round3": new}
    print(f"{name:9s} n={len(ds)}  Round 2 micro-F1 {old['micro_f1']}   Round 3 micro-F1 {new['micro_f1']}   abstain {new['abstain']}")
report["test_size"] = len(TEST); report["micro_f1"] = report["sets"]["english"]["round3"]["micro_f1"]
report["labels"] = report["sets"]["english"]["round3"]["labels"]
json.dump(report, open("model_report.json", "w"), indent=1)
json.dump(report, open("../src/ml/report.json", "w"), indent=1)

fx = [t for t, _ in TEST[:20]] + [t for t, _ in TEST_HI[:10]] + [t for t, _ in TEST_HI[-8:]] + ["Need it by 20 January, budget ₹25,000.", "Hello", "Mujhe ek website chahiye jaldi", "20 जनवरी तक चाहिए।"]
json.dump([{"text": t, "probs": [round(float(x), 6) for x in p]} for t, p in zip(fx, predict_with(model, vectorize, fx))], open("parity.json", "w"), ensure_ascii=False)
json.dump([{"text": t, "labels": l} for t, l in TEST], open("test_set.json", "w"), indent=1, ensure_ascii=False)
json.dump([{"text": t, "labels": l} for t, l in TEST_HI], open("test_set_hi.json", "w"), indent=1, ensure_ascii=False)
