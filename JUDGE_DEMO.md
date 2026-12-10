# Hackove — Judge Demo Script (College Showcase)

A step-by-step live demo script to showcase Hackove's judging features to faculty, students, and organizers at your college hackathon.

---

## 0. Before You Start (Setup)

**Prerequisites:**
- Docker Desktop running
- Hackove repo cloned
- Portal running: `docker compose up -d`

**Demo accounts (seeded on boot):**

| Role | Email | Password |
|------|-------|----------|
| Organizer | `organizer@Hackove.test` | `organizer-password-123` |
| Judge A | `judge.a@Hackove.test` | `judge-a-password-123` |
| Judge B | `judge.b@Hackove.test` | `judge-b-password-123` |
| Participant | `participant@Hackove.test` | `participant-password-123` |
| Admin | `admin@Hackove.test` | `admin-password-123` |

**Open two browser windows side by side:** one for Judge A, one for Judge B. This lets you prove judge isolation live.

---

## 1. Open the Portal (30 sec)

```
http://localhost:8080
```

**Say:** *"Hackove is a self-hosted hackathon judging platform. One command — `docker compose up` — and you're running offline with no cloud account, no external API, and no per-seat pricing."*

---

## 2. Organizer Dashboard (2 min)

**Log in as:** `organizer@Hackove.test`

### 2.1 View the Event
- Go to **Manage → Sample Hack 2026**
- Show: event overview, tracks, rubric weights, prizes

**Say:** *"The organizer defines the rubric — here we have Functionality (40%), Quality (35%), Innovation (25%). Weights are configurable and recompute instantly."*

### 2.2 Assign Judges
- Go to **Manage → [event] → Judges**
- Show: Judge A and Judge B are on the panel
- Show: assignments — Judge A gets Projects 1–3, Judge B gets Projects 4–6

**Say:** *"Assignments are conflict-of-interest aware. A judge never reviews their own team's project. The planner is idempotent — running it twice doesn't duplicate work."*

---

## 3. Judge Scoring Console — The Core Demo (4 min)

**Log in as Judge A** in one window and **Judge B** in another.

### 3.1 Judge A Scores Projects
- Go to **Judging → [event]**
- Judge A sees only their assigned projects (3 projects)
- Score each: 1–5 on Functionality, Quality, Innovation
- Add comments: *"Great UI but missing error handling"*

**Say:** *"Judges score on a 1–5 scale per criterion. The weighted aggregate is computed automatically."*

### 3.2 Prove Judge Isolation (THE KEY MOMENT)
- In **Judge B's window**, navigate to the same scoring URL: `/api/judge/scores?judge=judge_a`
- **Judge B gets 403 Forbidden** — cannot read Judge A's scores

**Say:** *"This is the most important guarantee: a judge cannot read another judge's scores — not in the UI, not with a raw curl request. Enforced in the backend API on every single request."*

### 3.3 Participant Blocked
- Try the same URL as the **participant** account → **403 Forbidden**

**Say:** *"Participants are not judges. Role isolation is enforced at every route."*

### 3.4 CSV Export (Organizer)
- Back in the **organizer window**: **Manage → [event] → Results → Export CSV**
- Show: CSV with all scores, normalized values, per-judge calibration

**Say:** *"The organizer can export results, scores, and audit trails as CSV at every stage."*

---

## 4. Normalization & Fairness (2 min)

### 4.1 The Problem
- Show: **Judge A** is lenient (averages 4.3), **Judge B** is harsh (averages 2.5)

**Say:** *"Raw averages punish a project that lands with a harsh judge. Judge B's 6.8 looks great for Judge B but looks mediocre next to Judge A's 4.5."*

### 4.2 Z-Score Normalization
- Go to **Results** → show normalized leaderboard
- Show: raw rank vs normalized rank with ▲/▼ arrows
- A project that was #3 raw can jump to #1 after normalization

**Say:** *"Z-score normalization standardizes each judge's scores around their own mean and spread. Harsh and lenient judges count equally. The math is documented in JUDGING.md with a worked proof."*

### 4.3 Pairwise Mode (Optional)
- If you have time: **Judging → Pairwise Duel Arena**
- Judges pick "A vs B" — Bradley–Terry model computes a ranking
- Good when judges don't want to use absolute 1–5 scales

---

## 5. Organizer Dashboard & Audit (1 min)

### 5.1 Live Dashboard
- **Manage → Dashboard**
- Show: KPIs (submissions per day, projects per track, judge progress)
- Show: who hasn't started reviewing

### 5.2 Audit Trail
- **Manage → Audit**
- Show: every score, publish, and permission change logged with actor name and timestamp

**Say:** *"Every consequential action writes an audit row. Organizers can see who scored what, when, and from where."*

---

## 6. Close the Demo (30 sec)

**Say:** *"Hackove runs your whole hackathon — submissions, judging, community voting, results, certificates — from one machine, fully offline. The code is MIT licensed and runs with `docker compose up`. No cloud lock-in, no per-seat pricing."*

---

## 7. Troubleshooting

| Problem | Fix |
|---------|-----|
| Login says "invalid email or password" | Run `$env:SEED_RESET="1"; docker compose up -d` to reseed with fresh accounts |
| Portal won't start | Check Docker Desktop is running; `docker compose ps` |
| Judge B can see Judge A's scores | This is a bug — report it immediately |
| Scores not appearing | Refresh the page; ensure you're logged in as the right judge |

---

## 8. Talking Points for Faculty

- **"One command to run a whole hackathon offline"** — `docker compose up`
- **"Judge isolation enforced in the API"** — not just hidden in the UI
- **"Z-score normalization is defensible"** — documented math, worked proof
- **"CSV export at every stage"** — full transparency
- **"Audit trail on every action"** — who did what, when
- **"MIT licensed"** — free to use, modify, deploy

---

**Good luck with your college demo!** 🎯