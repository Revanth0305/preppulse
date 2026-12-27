# PrepPulse — Personal Study Calendar, Coding CRM & Spaced-Repetition Tracker

Fast, bright light-mode, **$0 local-first** study OS built around a **9:30 – 11:15/11:25 PM** weeknight study window (5:30–8:00 AM gym · 10:00 AM–7:00 PM office).

## What's Inside
- **Today** — Tonight's exact Week/Day & 3 blocks (`9:30–10:20` DSA · `10:25–11:15` Deep Core · `11:15–11:25` 3-Line Log), live `50/5/50/10` focus timer, `Late-Night 60-Min Mode` (`40m DSA + 20m Revision`), due revisions banner, and auto-saved 3-line nightly log.
- **Calendar** — Pre-seeded **56-day** plan starting **Mon, Dec 28, 2026** (configurable in Settings), Month/Week/Day views, milestones (W2, W4, W6, W8), block rescheduling, and 1-click **`.ics` export** for Google/Apple Calendar with **9:25 PM reminders**.
- **Coding Log** — DSA / SQL / Backend Drill / System Design CRM with **multi-attempt history**, `Solved Cold / Small Hint / Read Solution` tracking, complexity, and filters for weakest patterns & re-solve targets.
- **Revisions** — Automated **SM-2 confidence-based spaced repetition** (`1–2`: +1→3→7→14d · `3`: +3→7→14→30d · `4`: +7→21d · `5`: +14→30d) grouped into Overdue / Due Today / Next 7 Days.
- **Topics & Defense** — Week 1–8 reading checklist (Java or Python + SQL/PG + Backend + Audits + System Design) + **FleetWise**, **DermaLens AI**, and **DocuVerify IDP** defense matrices.
- **Feedback & Jobs** — Mentor/interviewer suggestions vault (push actions directly to Calendar) + lightweight Saturday job application tracker (1-click copy feedback into Vault).
- **Analytics** — Honest zero-fake-data mirror: Streak, *Never Miss Twice* alert, Weekly Hours vs. Target, `% Solved Cold`, Pattern Weakness chart, Revision Health, Application Funnel, and Weekly Sunday Review snapshots.
- **Settings & Backup** — Local-first (`localStorage` + `IndexedDB` mirror), configurable start date/language/targets, 1-click JSON backup & restore, and CSV exports.

## Development
```bash
npm install
npm run dev
npm test
npm run build
```

## Privacy & Deployment (Private Repo Recommended)
Keep your GitHub repository **private** since this stores personal interview feedback, notes, and job applications:
```bash
git init
git add .
git commit -m "Initial PrepPulse build"
# Create a private repo on GitHub, then:
git remote add origin https://github.com/<your-username>/preppulse.git
git push -u origin main
```
Note: all study data stays in your browser (`localStorage` + `IndexedDB`) — nothing is committed to Git. Use **Settings → Export JSON Backup** to transfer between laptop and phone.

## Google Calendar Setup
1. Open **Calendar → Export .ics** (or **Settings → Export Google Calendar (.ics)**).
2. In Google Calendar → Settings → Import & export → select the downloaded `.ics` file.
3. Every Mon–Fri session includes a **9:25 PM** notification reminder (`-PT5M`).
