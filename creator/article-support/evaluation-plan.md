# Evaluation plan

*For Edu EPUB Creator 0.6.0, Edu Ebook Reader 1.2.0 and sp-hybridization 1.1.0. Draft of 5 December 2026, to be approved by the research ethics committee before any study with participants.*

## 1. Aims and research questions

| RQ | Question | Studies |
|---|---|---|
| RQ1 | To what extent do the three artefacts meet WCAG 2.2 AA and EPUB Accessibility 1.1? | S1 automated conformance, S2 expert manual evaluation |
| RQ2 | Can people with no prior EPUB experience create, export and read an accessible educational EPUB using the step-by-step guides? | S3 usability study |
| RQ3 | Can keyboard-only and screen-reader users complete the same core tasks? | S2, S3 (assistive-technology subgroup) |
| RQ4 | Do users understand what the optional AI features send, to whom, and that the output must be checked? Is AI output useful after review? | S3 (consent comprehension), S4 AI output quality |

## 2. Study S1 — Automated conformance checks

**Tools and versions** (record exact versions in the report):

| Tool | Target | Procedure |
|---|---|---|
| axe-core 4.14 in jsdom (`npm run lint:a11y`) | Creator and Reader UI states (guide steps, dialogs, settings, AI setup, loaded EPUB), English and Greek | Run on every commit; 0 violations required |
| axe DevTools or axe-core in real Chrome/Edge/Firefox | Same states, **including colour contrast** (not testable in jsdom) | Run each state in each theme (default, high contrast, dark) |
| Lighthouse accessibility audit (optional) | Creator and Reader start pages | Report score as supporting evidence only |
| Scripted headless-Chrome check (`node tools/test-frame-browser.mjs`) | Sandbox-frame isolation and CSP, four WebGL viewers, offline frame, paragraph spacing, Greek glyphs of the dyslexia font, reading position after re-render | Run before every release; record result in `RELEASE_VALIDATION.md` |
| EPUBCheck (current release) | sp-hybridization 1.1.0 and three books exported by the Creator (text-only, with images, with a scripted chapter) | 0 errors required; record warnings |
| Ace by DAISY (current release) | Same EPUBs | Record violations by impact and WCAG SC; check metadata report |

**Outputs:** counts of violations by WCAG SC and impact, before (0.5.4 / 1.1.2 / 1.0.2) and after (0.6.0 / 1.2.0 / 1.1.0). Running the same tools on the previous versions gives a before/after comparison.

**Limitation to report:** automated tools detect only a minority of WCAG failures; S1 is necessary but not sufficient.

## 3. Study S2 — Expert manual evaluation

**Method:** W3C WCAG-EM 1.0 (scope → explore → representative sample → audit → report).

- **Sample:** all guide steps; all dialogs; editor (visual, source, preview); export check; Reader with each supported format; all four sp viewers, their text versions, the videos and the quiz.
- **Evaluators:** two accessibility evaluators independently, then consensus; at least one with daily screen-reader experience. Report inter-rater agreement (Cohen's κ on pass/fail per SC × page).
- **Configuration matrix** (every row is run on every sampled state of all three artefacts; record exact versions of OS, browser and assistive technology):

| # | Browser (Windows 11) | Assistive technology / setting | Main WCAG 2.2 criteria exercised |
|---|---|---|---|
| C1 | Edge and Firefox | Keyboard only, no pointing device | 2.1.1, 2.1.2, 2.1.4, 2.4.3, 2.4.7, 2.4.11 |
| C2 | Firefox | NVDA (current), browse and focus modes | 1.1.1, 1.3.1, 2.4.6, 4.1.2, 4.1.3 |
| C3 | Edge | Windows Narrator (scan mode) | as C2 |
| C4 | Chrome | JAWS (optional, if licence available) | as C2 |
| C5 | Edge and Firefox | Browser zoom 200 % (1.4.4) and 400 % / 320 CSS px viewport (1.4.10 Reflow) | 1.4.4, 1.4.10, 2.4.11 |
| C6 | Edge | WCAG 1.4.12 text-spacing bookmarklet + the apps' own spacing settings (line, letter, word and paragraph spacing; paragraph spacing 2 em) and the OpenDyslexic font on Greek and English text | 1.4.12 |
| C7 | Edge and Firefox | Windows contrast themes (`forced-colors: active`) and each app theme (default, high contrast, dark). In the Creator, also check that the selected theme reaches the sandboxed chapter preview and that the preview returns to the book's own colours with the Default theme | 1.4.1, 1.4.3, 1.4.11 |
| C8 | Edge | Windows "Show animations" off (`prefers-reduced-motion: reduce`) and the apps' Reduce-motion setting (in the Creator, including the chapter preview); sp viewers' Pause motion | 2.2.2, 2.3.3 (AAA, informative) |
| C9 | Edge and Chrome | Local and online speech voices for read-aloud | 1.3.2, usability |
| C10 | Thorium Reader (EPUB only) | NVDA + keyboard | EPUB reading-system interoperability |
- **Checklists:** each app's `MANUAL_TEST_CHECKLIST.md` plus the full WCAG 2.2 A/AA list (including the new 2.2 criteria 2.4.11 Focus Not Obscured, 2.5.7 Dragging Movements, 2.5.8 Target Size, 3.2.6 Consistent Help, 3.3.7 Redundant Entry, 3.3.8 Accessible Authentication).
- **EPUB:** EPUB Accessibility 1.1 §§ 3–5 (discovery metadata, WCAG conformance, optimisation for the reading system) using the W3C EPUB Accessibility Techniques 1.1.

**Outputs:** a conformance report (WCAG-EM report template), list of failures with severity, fixes, and the decision whether to change the "Not yet confirmed" status in `ACCESSIBILITY.md` and to add `dcterms:conformsTo` to sp-hybridization.

## 4. Study S3 — Usability study with beginners

### 4.1 Design

Within-subjects task-based study, moderated, single session of about 60 minutes, think-aloud (concurrent) for the main group, retrospective for screen-reader users (concurrent think-aloud interferes with speech output). In-person on a prepared Windows 11 laptop, or remote with screen sharing for participants using their own assistive technology.

### 4.2 Participants

| Group | Inclusion | Target n |
|---|---|---|
| G1 Beginners | Adults (18+), e.g. pre-service teachers, graphic-design or education students; never created an EPUB; basic computer skills | **20** |
| G2 Assistive-technology users | Adults who use a screen reader or keyboard-only access daily | **6–8** |
| G3 Readers with dyslexia (optional) | Adults with self-reported dyslexia | **6–8** |

**Sample-size rationale.** For formative problem discovery, 5 users find about 85 % of problems with p ≈ 0.31 (Nielsen & Landauer, 1993), but 10–15 users give more reliable coverage (Faulkner, 2003). For summative estimates, n = 20 gives a 95 % confidence interval for a completion rate of roughly ± 18 percentage points (adjusted Wald) and a SUS mean with a margin of about ± 7–8 points for a typical SD of about 17 (Sauro & Lewis, 2016). G2 and G3 are formative (problem discovery), so their results are reported descriptively. Minors are **not** recruited (cloud AI providers are 18+ and the study does not need minors).

**Allocation of participants to applications and roles.** The design is **within-subjects for the two applications**: every participant does both the authoring tasks (Creator, T1–T6) and the reading tasks (Reader + sp-hybridization book, T7–T12), in counterbalanced order (half start with the Creator, half with the Reader, so that the Reader book is not always one the participant has just built). There are no between-group comparisons of applications.

| Group | n | Creator (T1–T6, author role) | Reader + sp book (T7–T12, reader role) | AI tasks (T6, T12) | Main configuration |
|---|---|---|---|---|---|
| G1 Beginners | 20 | all | all | all, with the study account | Mouse + keyboard, default settings |
| G2a Screen-reader users | 3–4 | all | all | all | NVDA + Firefox or Narrator + Edge (own set-up allowed) |
| G2b Keyboard-only users | 3–4 | all | all | all | Keyboard only |
| G3 Readers with dyslexia (optional) | 6–8 | T1–T3 only (reduced session) | all | T12 | Own preference; dyslexia settings offered, not imposed |

**Status of the statistics.** With n = 20 in G1 and n ≤ 8 in the other groups, the study is **exploratory and descriptive**. For every group report medians and interquartile ranges (plus means and 95 % CIs where these are standard, e.g. SUS and completion rates). Do **not** run parametric comparisons between subgroups (G1 vs G2 vs G3); their sizes and heterogeneity do not support them. The one-sample comparison of G1's SUS with the benchmark of 68 is reported as indicative only.

### 4.3 Tasks

Each task has a written success criterion, a time limit (stop at the limit and count as failure), and is presented in random order within each application where order effects are possible.

| # | Application | Task | Success criterion | Time limit |
|---|---|---|---|---|
| T1 | Creator | Start the app on Windows from the unzipped folder | App visible in browser | 5 min |
| T2 | Creator | Use the Beginner guide to create a book with title, your name, Greek language, CC BY 4.0 licence | Metadata correct | 5 min |
| T3 | Creator | Add two chapters with given text and a heading | Chapters in order, heading present | 8 min |
| T4 | Creator | Insert the given image and write an alt text | Image present, alt meaningful (rubric) | 5 min |
| T5 | Creator | Fix the errors the check reports, export the EPUB and save JSON | Valid EPUB + JSON saved | 8 min |
| T6 | Creator | Set up AI with the prepared test account (OpenRouter) or local Ollama and get an alt-text suggestion; decide whether to apply it | Suggestion obtained and consciously accepted/rejected | 8 min |
| T7 | Reader | Open the sp-hybridization EPUB and go to "Axes and π symmetry" | Correct section | 3 min |
| T8 | Reader | While reading the middle of a section, make text larger, increase paragraph spacing, enable High contrast and the dyslexia reading font | Settings applied; participant can continue reading at the same place (record whether they had to search for their place) | 4 min |
| T9 | Reader | Read the current section aloud, pause, resume | Done | 3 min |
| T10 | Reader | Rotate a 3D model with the keyboard, then open its text version and find the H–C–C angle | Correct value (180°) | 5 min |
| T11 | Reader | Bookmark the section and add a note | Both present | 3 min |
| T12 | Reader | Ask AI to explain a selected sentence; then delete all local data | Explanation obtained; data deleted | 6 min |

The facilitator provides a test API key for a dedicated study account, so participants never use or expose their own keys. No participant data is entered into prompts; the passages are fixed study texts.

### 4.3a AI protocol (within S3)

The AI features are evaluated as a separate block so that their results can be reported apart from the core usability results.

| Aspect | Task / procedure | Measure |
|---|---|---|
| Setup wizard | In T6, participants start from "AI off" and use the four-step provider guide (which opens with local Ollama preselected) to keep Ollama or choose another provider and paste the study key (they do **not** create an account) | Wizard completion without assist (yes/no); time to a working connection; number of wrong turns; SEQ |
| Understanding before sending | Before pressing Send, the facilitator asks what will be sent and to whom (no hint) | Correct/incorrect answer (also in the consent-comprehension questionnaire) |
| Use of the preview | The preview is read-only; participants may cancel and edit the prompt/passage field before asking again | Proportion who cancel at least once; proportion who edit the prompt after seeing the preview |
| Handling AI output | In T6 (alt text) and T12 (explanation) | Proportion of suggestions **accepted unchanged**, **edited before acceptance**, **rejected**; for alt text, rubric score of the final text (by the S4 raters, blind to whether AI was used) |
| Error handling | One scripted error per session, rotated: invalid key (401), quota (429), Mistral Free Mode (402), Ollama not running | Whether the participant understands the message and recovers (yes/partly/no) |
| Clean-up | At the end, participants are asked to remove the key | Proportion who find **Delete all API keys** / **Delete my local data** unaided |

**Safe handling of study keys.** Keys belong to a dedicated study account with a spending limit of zero (free tier) or a small prepaid cap; a new key is created for each session day and **revoked** after it; keys are entered by the participant from a printed card that is collected afterwards; "Remember the key" is not ticked; the browser profile is reset between participants. Local Ollama (no key) is the fallback when a cloud provider is unavailable. The application's automated secret scan is run on any files exported during the sessions before they are archived.

### 4.4 Measures

| Measure | Instrument | When |
|---|---|---|
| Task success | Binary (success/failure) plus partial success coded by two raters | Each task |
| Time on task | Seconds from "start" to success criterion (successful tasks only) | Each task |
| Errors and assists | Count of errors and facilitator assists | Each task |
| Single Ease Question (SEQ) | 7-point rating | After each task |
| System Usability Scale (SUS) | 10 items, 5-point (Brooke, 1996); validated Greek translation if available, otherwise English with a back-translated Greek version piloted first | After each application |
| Consent comprehension | 4 multiple-choice items: what is sent, to whom, where the key is stored, whether output can be wrong | After T6/T12 |
| Trust and perceived usefulness of AI | 5-point items + open question | After T6/T12 |
| Usability problems | Think-aloud and observation, coded by severity (0–4) | Throughout |
| Background | Age band, field, prior e-book/EPUB use, assistive technology, self-rated computer skills | Before tasks |

### 4.5 Analysis

All analyses are exploratory (see "Status of the statistics" in 4.2).

- **Completion rates:** proportion with 95 % adjusted-Wald confidence intervals per task and group.
- **Time on task:** median and IQR per task and group; for G1 also the geometric mean with 95 % CI on log-transformed times (Sauro & Lewis, 2016).
- **SUS:** median and IQR per group; for G1 also mean, SD and 95 % CI, an indicative one-sample comparison with the benchmark of 68, and adjective ratings (Bangor, Kortum, & Miller, 2009).
- **AI block (4.3a):** proportions (with adjusted-Wald CIs) for wizard completion, accept/edit/reject, error recovery and key clean-up; median time to a working connection.
- **SEQ:** mean per task; flag tasks below 5.5.
- **Consent comprehension:** proportion correct per item.
- **Problems:** list by frequency and severity; map each to a WCAG SC or heuristic where relevant.
- **Assistive-technology group:** descriptive results and problem list, no hypothesis tests.
- Optional comparison with the previous versions (0.5.4 / 1.1.2) on T2–T5 and T7–T9 in a counterbalanced within-subjects design, if time allows (Wilcoxon signed-rank test for time and SEQ; McNemar for success).

### 4.6 Pilot

Two pilot sessions (one beginner, one screen-reader user) to check task wording, time limits, the Greek SUS version and the recording setup. Pilot data are not analysed.

## 5. Study S4 — Quality of AI output (expert rating)

- **Material:** 20 images from the sp book and open chemistry resources with author-written descriptions; 10 passages from the book.
- **Procedure:** generate outputs for the six AI tasks that exist in the released code — Creator: alt-text draft, accessibility-summary draft, plain-language rewrite; Reader: explain, summarize, simplify — with each available provider (default models of 5 Dec 2026; record exact model IDs and dates). Do not evaluate quizzes, definitions or self-check questions: these are not features of the released versions.
- **Rating:** two chemistry teachers and one accessibility specialist rate blind to provider on a 1–5 rubric: factual correctness, completeness, appropriateness for the audience, conciseness (alt text ≤ about 150 characters), harmful or invented content (yes/no).
- **Analysis:** median ratings, proportion of outputs with at least one factual error, inter-rater agreement (weighted κ or ICC).
- **Purpose:** to support the design decision that AI output is always a reviewed suggestion, not to rank providers (models change too fast for durable rankings).

## 6. Ethics and data protection

- **Approval:** submit to the research ethics committee of the University of West Attica before recruitment; follow its templates.
- **Informed consent:** plain-language, accessible information sheet and consent form (screen-reader-tested Word/HTML and large print), covering purpose, tasks, recordings, data use, voluntary participation and the right to withdraw at any time without consequence. Separate optional consent for audio/screen recording and for anonymised quotes.
- **Adults only (18+).** This protocol recruits only adults (e.g. university students, pre-service and in-service teachers); age is confirmed at screening. Participants are not in a dependent relationship with the researcher (e.g. not students currently graded by the researcher), or recruitment is done by a third party to avoid pressure.
- **Any later study with school students (under 18) needs a separate protocol and approval**, with: parental/guardian consent plus the student's own assent; **no cloud AI providers at all** (Gemini, OpenRouter and Groq are 18+, and Google prohibits clients likely to be accessed by minors); AI only through local Ollama prepared by the researchers on school-owned devices, or AI disabled; no personal accounts, keys or payment cards of participants; and school/DPO approval of the devices and recordings.
- **GDPR (Regulation (EU) 2016/679):** legal basis — consent (Art. 6(1)(a)) or public-interest research (Art. 6(1)(e)) as advised by the University's DPO; disability information (assistive-technology use, dyslexia) is special-category health data, processed only with explicit consent (Art. 9(2)(a)) and minimised (self-report of the technology used, no diagnosis records). Data Protection Impact Assessment screening with the DPO.
- **Pseudonymisation:** participant codes; the key file stored separately and encrypted; recordings stored on University storage, not on third-party cloud services; deletion of recordings after transcription and at the latest 12 months after the study; anonymised data retained for verification.
- **No personal data to AI providers:** only fixed study texts and a study account are used; the AI providers' terms (18+) are respected.
- **Accessibility of the study itself:** materials in accessible formats, extra time, breaks, participants may use their own devices and assistive technology settings.
- **Compensation:** a modest voucher, independent of performance.
- **Open data:** anonymised task data, SUS scores and the analysis scripts will be published on Zenodo under CC BY 4.0 (code MIT) after the study, if consent allows.

## 7. Threats to validity

- **Selection:** volunteers may be more technology-confident than typical beginners; report background variables.
- **Facilitator effects:** use a written script; the facilitator does not help except at predefined assist points.
- **Learning effects:** randomise task order where independent; counterbalance version comparisons.
- **Instrument:** the Greek SUS must be piloted; report which version was used.
- **Technology drift:** AI models and free tiers change; record the exact model IDs and dates; treat AI results as a snapshot.
- **Ecological validity:** a lab laptop differs from participants' own environments; G2 may use their own set-ups remotely.

## 7a. Scope: what is evaluated, and what is not implemented / future work

This plan evaluates only features present in the released code (see `changes-summary.md` §6). The following are **not implemented** and are out of scope for S1–S4; they can be studied in a later round if they are built: AI-generated quizzes or questions (Creator), AI definitions and AI self-check questions (Reader), templates or cover selection in the Creator's beginner guide (the cover is chosen in the main window), an editable consent preview, sending images to AI for alt text, captions/transcripts of the sp videos, and PNG export from the sp 3D models inside the Reader (blocked by the sandbox; the keyboard help inside the EPUB says so). Browser coverage so far is headless Chrome only; S2 is the first evaluation in Edge and Firefox.

New in the final release and to be covered explicitly: the sandboxed preview/book frame (S2: check that keyboard focus and screen-reader reading continue correctly into and out of the frame), the paragraph-spacing setting, theme and reduced motion in the Creator's chapter preview, preservation of the reading position when settings change (T8), the OpenDyslexic font on Greek text, and the Reader's automatic port fallback (T1 variant: start a second copy).

## 8. Timeline (indicative)

| Week | Activity |
|---|---|
| 1–2 | S1 automated checks; fix blocking issues |
| 2–4 | S2 expert evaluation; fixes; update ACCESSIBILITY statements |
| 3–6 | Ethics approval |
| 7 | Pilot |
| 8–11 | S3 sessions; S4 ratings in parallel |
| 12–14 | Analysis and write-up; publish data on Zenodo |

## References

*Verification status (5 December 2026):* the details below were compiled from the standard published citations of these works; they could **not** be checked against a bibliographic database in this step (the lookup service was unavailable). Before submission, confirm each entry (and add DOIs where they exist, e.g. for Faulkner 2003 and Nielsen & Landauer 1993) with Crossref or the publisher's page, and remove this note.

- Bangor, A., Kortum, P., & Miller, J. (2009). Determining what individual SUS scores mean: Adding an adjective rating scale. *Journal of Usability Studies, 4*(3), 114–123.
- Brooke, J. (1996). SUS: A "quick and dirty" usability scale. In P. W. Jordan, B. Thomas, B. A. Weerdmeester, & I. L. McClelland (Eds.), *Usability evaluation in industry* (pp. 189–194). Taylor & Francis.
- Faulkner, L. (2003). Beyond the five-user assumption: Benefits of increased sample sizes in usability testing. *Behavior Research Methods, Instruments, & Computers, 35*(3), 379–383.
- Nielsen, J., & Landauer, T. K. (1993). A mathematical model of the finding of usability problems. In *Proceedings of the INTERACT '93 and CHI '93 Conference on Human Factors in Computing Systems* (pp. 206–213). ACM.
- Sauro, J., & Lewis, J. R. (2016). *Quantifying the user experience: Practical statistics for user research* (2nd ed.). Morgan Kaufmann.
- W3C. (2014). *Website Accessibility Conformance Evaluation Methodology (WCAG-EM) 1.0*. W3C Working Group Note. <https://www.w3.org/TR/WCAG-EM/>
- W3C. (2023). *Web Content Accessibility Guidelines (WCAG) 2.2*. W3C Recommendation. <https://www.w3.org/TR/WCAG22/>
- W3C. (2023). *EPUB Accessibility 1.1*. W3C Recommendation. <https://www.w3.org/TR/epub-a11y-11/>
