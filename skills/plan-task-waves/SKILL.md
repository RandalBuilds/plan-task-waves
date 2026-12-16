---
name: plan-task-waves
description: Turn a folder of task or ticket markdown files into a wave plan for running Claude Code background agents in parallel with few merge conflicts. Works with the tickets /to-tickets writes to .scratch/<feature>/issues/, or with a task breakdown an agent wrote into any folder. Adds blocked-by, files-to-change and wave to each task, then writes WAVES.md, an n8n-style waves.html diagram and ready-to-paste dispatch commands. Use when the user wants to parallelise tasks or tickets, plan waves, or dispatch background agents.
---

# Plan task waves

Turn a set of tasks into a plan for running Claude Code background agents in parallel (agent view / `claude --bg`) with as few merge conflicts and wasted tokens as possible.

Works on any folder holding one task per markdown file. `/to-tickets` (one of the Matt Pocock skills) produces exactly that and is the smoothest input, but a breakdown an agent wrote into a `tasks/` folder works too. This skill does not rewrite what each task asks for; it adds planning information and a wave plan.

## 1. Find the tasks

You need a folder of markdown files, one task per file. Resolve it in this order and stop at the first hit:

1. **A folder the developer named** in their message — a path, or a feature name that matches a folder.
2. **`.scratch/<feature-slug>/issues/`**, what `/to-tickets` writes. If several exist, use the most recently changed folder in `.scratch/` that has an `issues/` subfolder.
3. **Common alternates**: `.scratch/*/`, `tasks/`, `issues/`, `tickets/`, `docs/tasks/`, `docs/issues/`, `plan/`. Accept one only if it holds two or more markdown files that read like tasks (a title plus what to build). Ignore `README.md` when counting.
4. **More than one candidate** → list them with their file counts and ask which to use.
5. **Nothing found** → ask the developer to point you at the folder. Tell them any folder of one-task-per-file markdown works, and that `/to-tickets` can generate one. Never invent a breakdown, and never plan from a folder you merely guessed at.

Then:

- `<tasks>` below means the resolved tasks folder.
- `<out>` means where output goes: the **parent** of `<tasks>` when `<tasks>` is named `issues`, `tasks` or `tickets` (so `.scratch/foo/issues/` → `.scratch/foo/`), otherwise `<tasks>` itself.
- Read every markdown file in `<tasks>`.
- Read the codebase structure (folders, key files) so file predictions are realistic.

If the tasks live only in a remote tracker (GitHub, Linear) rather than local files, say so and stop: this skill plans from local files. The developer can export them to a folder, or run `/to-tickets` with local-file output. If `/to-tickets` is missing and they want it, it installs with `/setup-matt-pocock-skills`; https://www.youtube.com/watch?v=M6mYodf0dJM covers the skill set.

## 2. Normalise what you found

`/to-tickets` guarantees numbered filenames and a **Blocked by** line. An agent-written breakdown may have neither. Fill the gaps before planning, and track what you had to infer.

**IDs and titles.** Use the leading number in the filename (`03-word-counter-tool.md` → `03`). If files aren't numbered, assign `01`, `02`, … in filename sort order. Take each title from the file's heading. Never rename or reorder the developer's files.

**Dependencies.** If a file has a **Blocked by** line, that is the dependency list — read it, don't rewrite it. Only propose a change when a dependency is clearly missing (imports, types, schema, API routes, components), and tell the developer.

If a file has no **Blocked by** line, infer one from the task text and the codebase: what it imports or consumes, shared types or schema it needs, "after X" wording, a page that needs a component another task builds. Infer nothing you can't give a reason for — prefer "None" over a guessed edge. Mark every inferred edge **(inferred)** in step 6 so the developer confirms it. These lines reach the files in step 7, after approval.

**Shape.** If `<tasks>` holds one document listing many tasks instead of one file per task, stop and offer to split it into one file per task first. Don't plan waves from a combined file.

**Spec.** Look for `spec.md`, `plan.md`, `requirements.md`, `*-spec.md` or `README.md` in `<out>` or `<tasks>`, and read it for context. If there is none, carry on without it, note it in step 6, and offer to take a path if the developer has one elsewhere. Remember whether a spec exists — step 7 needs to know.

**Lowest-confidence case.** No **Blocked by** lines and no spec means the whole dependency graph is inferred from task prose with nothing to check it against. Say so plainly in step 6 and ask the developer to read the wave assignments closely before approving.

## 3. Annotate every task

Draft this for every task across steps 3 to 5 without editing any file yet; files are written only after the developer approves in step 6.

```markdown
**Blocked by:** 01 Test tooling
**Files to change:** app/word-counter/page.tsx, app/word-counter/utils.ts
**Wave:** 1
```

Placement: `**Files to change**` and `**Wave**` go directly under the existing **Blocked by** line. If the file has no **Blocked by** line, insert all three as one block immediately after the title heading, and after frontmatter if there is any.

Don't change the rest of the task, and don't add a separate "Depends on" line — **Blocked by** is the dependency list.

Rules:

- **Files to change** = the only files this task may create or edit. List exact paths. Prefer new files and folders only this task touches.
- A file can be changed by only one task per wave.

## 4. Protect hotspot files

Hotspot files are shared files many tasks want to touch: `package.json`, lockfiles, root layouts, nav/menus, route indexes, shared types, schema/migrations, global config, global CSS.

- Put every hotspot change into a **foundation** task (wave 0) that runs alone, before anything else.
- If a foundation task doesn't exist yet, propose one, e.g. "01 Foundation: add all nav links, shared types and dependencies up front".
- If a later task still must edit a hotspot, flag it and move it to its own wave or split the change out.

## 5. Assign waves

- Wave 0: foundation task(s).
- A task goes one wave after the latest wave of anything it depends on. A task with no dependencies goes in wave 1 (or wave 0 if it's the foundation).
- Within a wave, if two tasks change the same file, move one to the next wave (or suggest splitting the file's change into the foundation).
- Keep each wave to at most 3 tasks by default; overflow goes to the next wave. The user can ask for a different limit.
- If dependencies form a cycle, stop and report it instead of guessing. If the cycle is between edges you inferred, say which — it probably means an inference is wrong.

## 6. Review the plan with the developer

Stop here and show a short plan in chat. Do not edit any task file or write any output file yet. Keep it simple.

**Always name tasks as number plus title**, e.g. `03 Word counter`, everywhere in the plan (waves, reasons, files, warnings). Never use a bare number like `03`, so the developer never has to open the folder to see what a task is.

Show these parts, in this order:

1. **Flowchart:** a plain-text diagram in a code block (chat can't render Mermaid or HTML). One column per wave, left to right, with arrows for **Blocked by**. Example:

```
 WAVE 0 (alone)                 WAVE 1 (parallel)
┌──────────────────────┐       ┌─────────────────────────┐
│ 01 Test tooling      │──────▶│ 03 Word counter         │
└──────────────────────┘   │   └─────────────────────────┘
┌──────────────────────┐   │   ┌─────────────────────────┐
│ 02 Layout, nav, home │   ├──▶│ 04 Colour converter     │
└──────────────────────┘   │   └─────────────────────────┘
                           │   ┌─────────────────────────┐
                           └──▶│ 05 JSON formatter       │
                               └─────────────────────────┘
```

2. **Waves:** one line per wave, e.g. `Wave 1 (parallel): 03 Word counter, 04 Colour converter, 05 JSON formatter`.
3. **Why:** one line per non-obvious decision, e.g. "01 Test tooling and 02 Layout, nav, home both touch hotspot files, so they run in wave 0."
4. **Files to change:** one line per task, e.g. `03 Word counter: app/word-counter/page.tsx, ...`.
5. **Warnings:** hotspot files, tasks moved to a later wave, tasks you suggest splitting or merging, any **Blocked by** line you think is wrong, every dependency you inferred (marked **(inferred)**, with the reason), and whether a spec was found.

Then ask whether to proceed or change anything (for example a different parallel limit, moving a task, merging two, correcting an inferred dependency). Apply their feedback, show the updated plan and flowchart, and repeat until they approve. Only then continue to step 7.

Never skip this review when any dependency was inferred — a wrong inferred edge either serialises work that could run in parallel or parallelises work that conflicts, and the developer confirming it is the only check on that.

## 7. Write `<out>/WAVES.md`

Include, in this order:

1. **Diagram**: a link to `<out>/waves.html`, an n8n-style node diagram (one column per wave, one card per task, curved connectors for dependencies). Do not read or edit the template. Copy it with one command — `cp <this skill's folder>/diagram-template.html <out>/waves.html` in a POSIX shell, or `Copy-Item <this skill's folder>/diagram-template.html <out>/waves.html` in PowerShell; use whichever matches this session's shell. Then write a new file `<out>/waves-data.js` containing only `WAVE_NAMES` and `TASKS` (id, title, wave, deps, files to change), in the exact format of [waves-data.example.js](waves-data.example.js) (read that example only if unsure of the format). Tell the user to open `<out>/waves.html` in a browser.

2. **Wave table**: task, blocked by (number and title, flagged if inferred), files to change, wave.
3. **Conflict check**: confirm no file is changed by two tasks within a wave, and list any hotspot warnings.
4. **Dispatch prompts**: one ready-to-paste prompt per task, grouped by wave:

```
claude --bg --name "task-03" "Implement <tasks>/03-word-counter-tool.md. Read the spec at <out>/spec.md for context. Only touch the files listed under Files to change. Install dependencies first if needed. Verify with a build or tests, not a dev server. Commit when done."
```

Use the real resolved paths. If no spec exists, drop that sentence entirely rather than pointing a background agent at a file that isn't there.

5. **Run order**: run wave 0 alone in a normal session and merge it to main, then dispatch each wave, review and merge every branch before starting the next wave.

Also apply the step 3 annotations to the task files now — including any **Blocked by** lines you inferred and the developer approved.

## 8. Report back

In chat, give a short summary: number of waves, how many tasks run in parallel, any hotspot or conflict warnings, any task you think should be split or merged, and whether dependencies were inferred rather than read. Don't paste the whole WAVES.md back.
