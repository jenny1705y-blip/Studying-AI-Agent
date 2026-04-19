# PulsePlan Phase 1

Phase 1 is a dependency-light study-support web MVP based on your project documents.

It already includes:

- student profile setup
- exam input
- study task checklist
- carry-over detection for overdue tasks
- generated daily study plan
- actual-time logging
- review queue based on a 2 / 7 / 21 day cycle
- future placeholders for AI agent, screen-time, caffeine, and personalization

## Why this is a good Phase 1

This version focuses on the core study workflow first:

1. Students enter exams and study tasks.
2. The app prioritizes overdue and urgent work.
3. It generates a plan for today based on available focus time.
4. Completed tasks can feed review reminders and estimate-versus-actual reflection.

That gives us a real product foundation before we add heavier integrations.

## Run locally

You can open [index.html](/Users/jenny1705ygmail.com/Documents/GitHub/Studying-AI-Agent/index.html) directly in a browser.

If you want to use a lightweight local server instead:

```bash
/Users/jenny1705ygmail.com/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3 -m http.server 4173
```

Then visit `http://localhost:4173`.

## Suggested next phases

- Phase 2: AI-generated study plans and quiz generation
- Phase 3: Google Calendar / Drive / Gmail integration
- Phase 4: screen-time screenshot parsing + caffeine logging
- Phase 5: personalization, tier system, and friend features
