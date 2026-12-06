# AI disclaimer — Edu EPUB Creator 0.6.0

*Last updated: 5 December 2026.*

Edu EPUB Creator includes **optional** AI suggestions. They are off until you set up a provider, and nothing is sent without your approval. This page explains the limits of these suggestions and your responsibilities.

**AI tasks in version 0.6.0 (the complete list, as implemented in `creator-ui.js`):**

1. **Suggest alt text from my description**: you type a description of the image; no image pixels are sent;
2. **Draft accessibility summary**: a draft for the book's `schema:accessibilitySummary`;
3. **Simplify text**: a plain-language rewrite of the text in the prompt field, added as a new paragraph.

The Creator has no other AI features. In particular it does not generate quizzes, questions, definitions or whole chapters with AI.

## 1. You are interacting with an AI system

When you use **AI suggestions**, your text is processed by a large language model (LLM) run by the provider you chose (Google Gemini, OpenRouter, Groq, Mistral AI) or by a model running on your own computer (Ollama). The app tells you this before the first request to each provider, shows the exact text before every request, and labels every answer **"AI-generated suggestion — please review"**. This label is visible text, so screen readers announce it too.

## 2. AI can be wrong

AI output may be:

- **factually or scientifically wrong** (for example wrong bond angles, wrong dates, invented definitions);
- **invented** ("hallucinated"), including references, quotations and links that do not exist;
- **incomplete or misleading**, especially for alt text, where the model only knows the description you typed and cannot see the image;
- **biased**, outdated or inappropriate for the age of your readers;
- **inconsistent**: the same request can give different answers.

AI cannot verify accessibility. A generated accessibility summary is a draft and does **not** prove that your book conforms to WCAG 2.2 or EPUB Accessibility 1.1.

## 3. You stay in control and responsible

- Every suggestion is shown first and changes your book **only** after you press **Approve and apply**. Plain-language rewrites are added as a new paragraph so that the original text remains.
- **Check every suggestion** against the original text and trusted sources before you approve it, and again before you publish.
- **You are the author and editor** of your book. By approving a suggestion you take editorial responsibility for it.
- Make sure you have the right to send the text you submit (copyright, licences, confidentiality), and do not send personal data (see [PRIVACY.md](PRIVACY.md)).

## 4. Not professional advice

AI suggestions are writing aids. They are not professional, educational-assessment, legal, medical, scientific or accessibility-audit advice, and they do not replace a teacher, an editor, a subject expert or an accessibility evaluator.

## 5. Provider terms, costs and limits

- You use the provider under **your own account and its terms of service, acceptable-use and privacy policies**. These are agreements between you and the provider; the authors of this software are not a party to them.
- Check age limits (Gemini, OpenRouter and Groq require users aged 18 or over), regional rules (Google requires paid services when an app is made available to users in the EEA, Switzerland or the UK), quotas and prices yourself. Free tiers can change or end without notice. Mistral requires credits or a paid/education plan for API use: new accounts on Free Mode receive HTTP 402 (code 2314), which the app reports as "credits or a paid plan are required".
- Models are renamed and retired often. The defaults in the app were checked on 5 December 2026; use **Refresh available models** or type a current model ID.
- With **Ollama**, the licence of each model you install (for example the Llama 3.2 Community License or the Gemma terms) applies.

## 6. EU AI Act (Regulation (EU) 2024/1689)

- **Transparency (Art. 50).** The app informs you that you are interacting with an AI system and marks all AI output in the interface as AI-generated. If you publish AI-assisted text without human review, you may have your own duty to disclose it. When you review and edit the text and take editorial responsibility for it, the publication-disclosure duty for AI-generated text on matters of public interest (Art. 50(4)) does not apply; we nevertheless recommend stating in your book or its metadata that AI assistance was used, as many academic and publisher policies require.
- **Intended use.** Drafting alt text, accessibility summaries and plain-language versions of the author's own educational text.
- **Out of scope / not allowed.** Do not use the AI features to grade or assess learners, to decide admission or access to education, to monitor students during tests, or to recognise emotions. These are high-risk or prohibited uses under the AI Act (Annex III point 3; Art. 5(1)(f)) and the software is not designed for them.

Article 50 obligations apply from 2 August 2026. Check for later amendments to the AI Act.

**What the label does and does not mean.** The interface label ("AI-generated suggestion — please review" / «Πρόταση από AI — ελέγξτε την») is a transparency measure of this application, aligned with Article 50. It is set by the app itself (not requested from the model), is shown as visible text in both interface languages, and is covered by an automated test. It is **not** a certification that the software, or anything you publish with it, complies with the AI Act or any other law. Once you apply a suggestion, the label is not carried into the EPUB; whether and how you disclose AI assistance in your publication is your decision and responsibility.

## 7. No warranty

The software, including the AI features, is provided "as is", without warranty of any kind, as stated in the MIT [LICENSE](LICENSE). The authors are not liable for AI output, for provider charges, or for the consequences of publishing unchecked suggestions.
