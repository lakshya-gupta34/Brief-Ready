# Model card: BriefReady clause classifier (Round 3)

**Task.** Given one sentence from a client message, say which of 15 things it covers (deliverable, pages, features, content, deadline, budget, definition of done, platform, design, audience, revisions, hosting, integrations, scope out, vague wording). Multi-label.

**Model.** 15 logistic regressions on TF-IDF of word, word-pair, 3-letter and 4-letter features. Weights below 0.25 are pruned; the browser file is about 0.8 MB. The TypeScript scorer matches the Python one (parity test in `tests/ml.test.ts`).

**Languages.** English, romanised Hinglish, Hindi in Devanagari.

**Data.** About 17,500 synthetic sentences (templates, slot banks, noise: `ml/gen_train.py`, `ml/extra_en.py`, `ml/multi_data.py`). Tuning: 38 English + 36 Hinglish/Hindi hand-written sentences. Final tests, scored once: 103 English (`ml/test_set.json`) and 80 Hinglish/Hindi (`ml/test_set_hi.json`), all hand-written separately from the templates.

**Results (micro-F1).**

| Test set | Round 2 model | Round 3 model | Round 3 + rules |
|---|---|---|---|
| English (103) | 0.81 | 0.83 | 0.85 |
| Hinglish/Hindi (80) | 0.59 | 0.89 | 0.89 |

Three configurations were tried (more data; 3-letter features; 3+4-letter features). The last was kept because it was the most reasonable choice before looking at the test set; it was not tuned on it.

**"Not sure".** Each label has a threshold and a lower floor (threshold − 0.25, minimum 0.15). Between the two, the sentence is reported as undecided and changes nothing. On English test data, predictions above threshold were right about 90% of the time and those in the band about 35%.

**Safety rule.** The model can raise "Missing" to "Unclear" or list a sentence as "not sure". It can never create a "Confirmed" item.

**Limits.** Synthetic training data; test sets written by the team; unusual Hinglish spellings can be missed; short ambiguous sentences are the main failure mode.

**Retrain.** `cd ml && pip install -r requirements.txt && python train.py` (writes the model, report and parity fixtures), then `npm test`.
