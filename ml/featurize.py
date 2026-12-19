"""Feature extraction shared (by design) with src/ml/featurize.ts. Keep the two identical."""
import math, re
NUM = re.compile(r"[0-9]+(?:[.,][0-9]+)*")
TOK = re.compile(r"[a-z\u0900-\u0963\u0966-\u097f]+|0|[₹$€£]")

def tokens(text: str):
    return TOK.findall(NUM.sub("0", text.lower()))

def feature_counts(text: str):
    t = tokens(text)
    c = {}
    def add(k):
        c[k] = c.get(k, 0) + 1
    for i, w in enumerate(t):
        add("w:" + w)
        if i + 1 < len(t):
            add("b:" + w + "_" + t[i + 1])
        if re.fullmatch(r"[a-z\u0900-\u0963\u0966-\u097f]+", w):
            s = "<" + w + ">"
            for j in range(len(s) - 2):
                add("c:" + s[j:j + 3])
            for j in range(len(s) - 3):
                add("d:" + s[j:j + 4])
    return c

def vectorize(text, vocab, idf):
    """Returns sparse {index: value}, L2 normalised."""
    v = {}
    for k, n in feature_counts(text).items():
        i = vocab.get(k)
        if i is not None:
            v[i] = (1 + math.log(n)) * idf[i]
    norm = math.sqrt(sum(x * x for x in v.values()))
    return {i: x / norm for i, x in v.items()} if norm else {}
