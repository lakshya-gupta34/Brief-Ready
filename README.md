# BriefReady

**Clarify the request before you build it.**
Paste a project request from chat or email. BriefReady shows what the client *confirmed*, what is *unclear* and what is *missing*, quotes their exact words, and drafts an editable brief, a deliverables checklist and the questions to send back. It never fills a gap with a guess.

## What makes it different

| Feature | What it does |
|---|---|
| **Quote-or-nothing rule** | Every "Confirmed" or "Unclear" point carries a quote that is checked against the pasted text. A point without a real quote cannot be Confirmed. |
| **Highlighted original** | The original request sits beside the review. Quotes are highlighted; click a highlight or a card to jump between them. |
| **Brief Readiness score** | A 0–100 meter from 14 decision areas (deliverable, pages, features, content owner, deadline, budget, definition of done, devices and tech, look and feel, audience, revisions, hosting, third-party services, exclusions). Areas that do not apply (for example "pages" for a logo) are skipped. |
| **Vague-word detector** | 90+ terms in 9 groups ("modern", "ASAP", "simple", "cheap", "etc", "like Airbnb"…). Each comes with a better way to say it and a question. |
| **Tension detector** | Spots contradictions: "simple" but 4+ features, urgent but large scope, "cheap" and "premium", two different dates, single page vs many pages. |
| **Assumption audit** | The brief ends with how many quoted statements it used, how many assumptions it made (always 0) and how many items are "To be confirmed". |
| **Prioritised questions** | Ranked "Ask first / Important / Nice to know", copyable as a WhatsApp or email message in a friendly or formal tone. |
| **Client-reply round trip** | Paste the client's answer; BriefReady re-reads everything and shows which open areas got resolved and how the readiness score moved. |
| **On-device trained model** | A small classifier trained for this project reads each sentence and says which of 15 things it covers. It runs in the browser (no API, no key), catches wording the rules miss (for example Hinglish "kal tak chahiye"), and explains what it picked up. It can raise Missing to Unclear but can never create Confirmed. See `docs/MODEL_CARD.md`. |
| **Optional AI assist** | An LLM may suggest extra items, but each one is kept only if its quote is found in the text. Rejections are counted and shown. |
| **Export** | PDF and Word with sources, plus copy, `.md` and JSON. Dark mode, keyboard friendly, responsive. |


## Round 3: what was added

| Feature | What it does | Where |
|---|---|---|
| **1. Smarter model** | Retrained on English + Hinglish + Hindi (Devanagari). Adds a calibrated **"not sure"** band: sentences the model cannot decide on are listed for a human instead of being guessed. Same hand-written English test set: 0.81 → 0.83. New Hinglish/Hindi test set (80 sentences): 0.59 → 0.89. | `ml/`, `src/ml/`, Evidence tab |
| **2. Whole conversations** | Paste a WhatsApp export or an email thread. Messages are split by sender, the client is detected (switchable), and what they asked for is tracked message by message. Flags **changed** values (budget, deadline, pages, technology), **added** and **dropped** features, and **conflicts** (two values, no sign which is right). The brief uses the latest value. Also available as `POST /api/conversation`. | `src/engine/thread.ts`, `conversation.ts`, `api/conversation.ts` |
| **3. Client questionnaire** | One link carries the questions. The client answers on their phone (taps, date picker, short text) and sends the answers back; the link in their message reloads everything and updates the brief. Export to **PDF and Word**, every line with its quote and source. | `src/questionnaire/`, `src/views/ClientForm.tsx`, `src/export/` |

Honest notes:

- The model is a linear classifier on word and letter n-grams, not a fine-tuned transformer. It runs in the browser in about 0.8 MB.
- The "not sure" band exists because predictions in it were right only about a third of the time, against about 90% above the threshold.
- The 15 labelled conversations and both test sets were written by the team. Scores are estimates.
- The questionnaire needs no database: questions and answers travel inside the link. Very long conversations are left out of the link and must be pasted again.
- PDF cannot print Devanagari; those quotes appear in the Word file.

Run `npm test` for all checks (174 tests), including the 15 labelled conversations, the questionnaire round trip, and the PDF/Word export.

## How it works

```
 pasted request
      │
      ▼
 ┌─────────────┐   quotes + positions   ┌───────────────┐
 │ Rule engine │ ────────────────────>  │ Findings      │
 │ (TypeScript)│  deliverables, features│ Confirmed /   │
 └─────────────┘  dates, constraints,   │ Unclear /     │
      ▲           responsibilities,     │ Missing       │
      │           vague words           └───────┬───────┘
      │                                         │
 ┌────┴─────────────┐                           ▼
 │ AI assist        │  quote check     ┌──────────────────┐
 │ (optional, /api) │ ───────────────> │ Decision areas,  │──> readiness score
 └──────────────────┘  keep only real  │ tensions         │
                       quotes          └────────┬─────────┘
                                                ▼
                         brief (confirmed facts only) · checklist · questions
```

Key technical decisions:

1. **Rules first, models second.** The core works with no network and no API key, so it is fast, free, testable and deterministic. The trained model and the optional LLM can only *add* suggestions (Missing to Unclear, extra vague words); they never create a Confirmed fact.
1b. **A model that is trained, measured and explainable.** 9,000 synthetic training sentences, 38 hand-written validation and 103 hand-written test sentences. On the test set: rules only 0.70, model only 0.81, rules + model 0.85 (micro-F1). See `docs/MODEL_CARD.md` and the in-app Evidence tab.
2. **Verification, not trust.** AI output is untrusted. The quote must match the request (case and spacing ignored) or it is thrown away.
3. **The brief is generated by plain code.** It cannot hallucinate because no language model writes it.
4. **Privacy.** Analysis runs in the browser and nothing is stored. Only the optional AI button sends text to your own server function. The API key never reaches the browser.
5. **Prompt-injection safe.** The request is sent to the model as data inside tags and the model is told never to follow instructions in it. Even so, its output is verified before use.

## Run it

```bash
npm install
npm run dev        
npm test           
npm run build
```
## Enabling AI assist (optional)

AI assist runs in `api/ai.ts` and needs one key on the server. Pick one:

- **Free:** create a key at https://aistudio.google.com and set `GEMINI_API_KEY`. Optionally set `GEMINI_MODEL` (default `gemini-3.5-flash-lite`; if you get an error, pick a free model listed in AI Studio).
- **Paid:** set `ANTHROPIC_API_KEY` (optionally `ANTHROPIC_MODEL`).

If both are set, Gemini is used. On Vercel, add the variable under Settings > Environment Variables and redeploy. Locally, put it in `.env.local` and run `vercel dev` (plain `npm run dev` does not run the `api/` folder).
