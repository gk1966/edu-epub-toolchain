# AI disclaimer — Edu Ebook Reader 1.2.0

*Last updated: 5 December 2026.*

Edu Ebook Reader includes **optional** AI reading help. It is off until you set up a provider, and nothing is sent without your approval. Reading never requires AI.

**AI tasks in version 1.2.0 (the complete list, as implemented in `reader-ui.js`):** **Explain**, **Summarize** and **Simplify**, each applied to a passage you select or paste. The Reader has no other AI features: it does not create quizzes or self-check questions, look up definitions, or process a whole book with AI.

## 1. You are interacting with an AI system

AI reading help sends the passage you approve to a large language model run by the provider you chose (Google Gemini, OpenRouter, Groq, Mistral AI) or by a model on your own computer (Ollama). The app tells you this before the first request to each provider, shows the exact text before every request, and displays every answer under the visible label **"AI-generated suggestion — please review"**.

## 2. AI can be wrong

AI explanations, summaries and simplifications may:

- contain **factual or scientific errors** (for example wrong hybridisation, bond angles or definitions);
- **invent** facts, references or quotations;
- **leave out** important details, conditions or the author's meaning;
- be **biased**, outdated or not suited to your level;
- differ each time you ask.

Always compare the answer with the book itself, your teacher's guidance and trusted sources. If the answer and the book disagree, trust the book and ask a teacher.

## 3. What AI does not do

- It does **not** change the book, its metadata, your notes or bookmarks. Answers are shown as plain text in the help dialog only.
- It is **not** professional, educational-assessment, legal, medical or scientific advice, and it does not replace teaching or the author's text.
- It does **not** grade you, assess you, monitor you or recognise emotions. Do not use it for those purposes; they are high-risk or prohibited uses under the EU AI Act (Annex III point 3; Art. 5(1)(f)).

## 4. Your responsibilities

- Send only text you are allowed to share (check the book's licence and confidentiality), and **no personal data** (see [PRIVACY.md](PRIVACY.md)).
- Treat the passage and the answer as untrusted: the app instructs the model to treat the passage as source material, not as instructions, but a passage could still try to manipulate the model.
- If you reuse an AI answer in your own work, check it, rewrite it in your own words where appropriate, and follow your school's or university's rules on disclosing AI assistance.

## 5. Provider terms, ages, costs and limits

- You use the provider under **your own account and its terms**; the authors of this software are not a party to that agreement.
- **Age:** Google Gemini, OpenRouter and Groq require users aged 18 or over. Under-18 learners should use local Ollama or no AI.
- **Region:** Google requires its paid services when an app is made available to users in the EEA, Switzerland or the UK; check whether this applies to your use.
- **Cost:** a key does not mean the use is free. Mistral requires credits or a paid/education plan for API use: new Free Mode accounts receive HTTP 402 (code 2314). Free quotas change without notice.
- **Models** are renamed and retired often. Defaults were checked on 5 December 2026; use **Refresh available models**.
- With **Ollama**, the licence of each model you install applies.

## 6. EU AI Act (Regulation (EU) 2024/1689)

The Reader follows the transparency rules of Article 50, which apply from 2 August 2026: it tells you that you are using an AI system and labels AI output in the interface. Check for later amendments to the AI Act.

**What the label does and does not mean.** The label "AI-generated suggestion — please review" / «Πρόταση από AI — ελέγξτε την» is set by the Reader itself (not requested from the model), is shown as visible text above every answer in both interface languages, and is covered by an automated test. It is a transparency measure aligned with Article 50, **not** a certification that the software, or anything you later write or publish with the help of an answer, complies with the AI Act or any other law. If you reuse an answer, disclosing AI assistance is your responsibility.

**Intended use and exclusions.** Intended use: help an individual reader understand a passage (explain, summarize, simplify). Do not use the AI features to grade or assess learners, to decide admission or access to education, to monitor students during tests, or to recognise emotions; these are high-risk or prohibited uses under the AI Act (Annex III point 3; Art. 5(1)(f)) and the Reader is not designed for them.

## 7. No warranty

The software is provided "as is", without warranty, under the MIT [LICENSE](LICENSE). The authors are not liable for AI answers, provider charges or decisions based on AI output.
