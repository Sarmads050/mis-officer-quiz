# MIS Officer Practice Test

A practice quiz for the NTS MIS Officer test (5 December 2026). You answer one question at a time, see right or wrong at once, and get an easy pen-and-paper way to solve it (there is no calculator in the test).

Live site: https://sarmads050.github.io/mis-officer-quiz/

## What it does

- 100-question rounds: Analytical 28, Passage 20 (2 passages), Basic Maths 18, English 14, IQ 10, MS Excel 10. New rounds do not repeat old questions.
- After every answer: correct or wrong, the correct answer, an easy way to solve it, and the website's note.
- Mock test: 100 questions, a 90-minute timer, a question list with marks, answers shown at the end.
- Today's revision: wrong questions come back after 1, 3, 7 and 14 days.
- Daily goal, day streak, section scores, weak topics and average time per section.
- Total result from the very first question, across all rounds.
- Quick notes: squares, cubes, formulas, Excel and grammar.
- Light, dark and auto theme, four text sizes, works on phones, can be installed as an app and works offline.
- Your earlier chat progress (81 questions) loads automatically the first time, so you continue from Question 82.

## AI (your own free key)

Open the **More** tab and add a free key from Google Gemini (aistudio.google.com/apikey), Groq (console.groq.com/keys) or OpenRouter (openrouter.ai/keys). The key stays only in your browser and is never saved in backups or in this repository. The AI only receives question text.

- **Explain with AI**: an easy explanation after each question, and you can ask follow-up questions.
- **AI: new questions**: make new questions for a section and topic.
- **AI Coach**: a study plan from your scores.

AI questions and answers can be wrong. Tap "I think the answer is wrong" if you doubt one.

## New questions

`.github/workflows/update-questions.yml` runs every 6 hours, reads the next pages of TestPointPK, keeps only good questions, removes duplicates and updates `data/questions.json` and `data/questions.js`. To run it now: Actions > Update questions > Run workflow. It does not use any AI tokens.

## Backup

Progress is saved in your browser. In **More** you can copy it as text, download it as a file, or restore it on another device.

## Important

- These are not official NTS papers. Questions come from free websites (TestPointPK, studyandexam.com) and Model Paper 2 was written by the project owner.
- Website answers can be wrong. Check anything that looks wrong.
- Easy ways to solve are chosen by topic, they are not written for each question.
