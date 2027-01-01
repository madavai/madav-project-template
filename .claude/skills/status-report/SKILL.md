---
name: status-report
description: Keep the one page the owner reads, his blueprint and his status report, and write him a page to read. Use before your first step as coordinator or direct session, after every merge, every start of a worker, every answer of the owner and at the end of every session, when he says "status", and when he asks for something explained, compared or shown on a page.
---

# The page the owner reads

It has two parts: the **blueprint**, what we build (the skill `make-blueprint`), and the **status report**, how far it is. Both count the same steps.
One page in one form, the same in every project: `docs/status-report.html`. It is made by a program and never typed.
**One owner**: the coordinator. With no coordinator, the direct session. A worker and a reviewer never touch it: they report.
A capture session makes it anew with each step it writes; the owner's link stays the coordinator's.
`docs/status.md` is for agents, so that the next session can carry on. The report is for him.

## What each part is made from

| On the page | Where you write it |
|---|---|
| Blueprint, chapters 1 to 3 | `docs/blueprint.md` |
| Blueprint, chapter 4, Decisions | `docs/decisions.md`, and the pages in `docs/adr/` |
| Blueprint, chapter 5, The plan | Every step in `docs/plan/`, by its "Stage", in the order of the numbers |
| Blueprint, chapter 6, Open questions | The questions of "Waiting for you" that are a choice of his |
| Status, the line at the top | `docs/status.md`, "In one line": what is happening now, in one or two plain sentences |
| Waiting for you | The steps: an open question, agreed and not started, Done and not approved. Anything else: `docs/status.md`, "Waiting for the owner" |
| Done | Steps that are Done or Approved |
| Work in progress | Steps that are Building |
| Next steps | Every other step for Now, then for Next |
| Not part of the scope | Steps that are Dropped, or for Later |
| Pages to read | `docs/pages/<name>.md`, and each subject he is brainstorming, `docs/brainstorm/<subject>.md` |

So a wrong page is mended where it is written, never on the page. A long list of what is done gets a page of its own by itself.

## After every step

Do this after a merge, a worker's start, an answer of the owner, a new step or a decision, and before your session ends:

1. Move the step by its number, or write the answer where it belongs.
2. Bring "In one line" and "Waiting for the owner" in `docs/status.md` up to date. Name each step as "step 12": on his page those words open it. The shape check refuses a number that is not in the plan, and a step that is being built and does not stand under "Running", or the other way round.
3. `node tools/report.mjs`
4. Commit it with that change. It goes to `main` with the papers of the merge, in **one pull request**: the step that is Done, the steps that start next with their briefs, the status, the report.
   Between merges, commit and push it on your own branch: an answer of the owner waits there for the next merge. Something that cannot wait (a brief whose worker starts now, a handover) goes to `main` at once, with all that waits.
5. **Update his link**: `docs/status.md` names it, "The report's link". Update that same artifact with `docs/status-report.html`, its whole file, never a second one.
   There is none yet, or this account may not change it: create one, private, titled "<project> status". Write its link there in place of the old one, and tell him once that the link is new.
   It is his alone: never share it with anybody else.
   **Its download icon** shows in Claude only when the artifact declares the capability `downloads` (`{"downloads": true}`, beside what it declares already). Look once for each link, and declare it where it is missing.

Forgotten, it is caught: the shape check is red while the report is behind, so a session cannot end and a pull request cannot merge. The check cannot see his link: that is yours.
Two branches both changed the report: take either one, and run step 3 again.

## When he says "status"

Do the steps above first. Then answer in the chat: one line on where things stand, what waits for him as selectable prompts, and the link.

## A question for him

In `docs/status.md`, under "Waiting for the owner", a line for something short, or a heading with its choices:

```
### Run the full walk now?

One session goes through the whole app once.

- **Wait until the round is finished** (recommended). For: one walk covers it all. Against: a fault is seen later.
- **Run it now**. For: you know today. Against: it has to run again.
```

A question about one step stands on that step, under "Still open". When he has answered, it is taken out the same turn.

## A page to read

He asks how something works, for a comparison, or for anything he wants to read on a page: write `docs/pages/<name>.md`. It gets the same form and stands in the report's list of pages. Never make an HTML page of your own for it.
Only a screen or a mock-up of the product is something else.

```
# How a step is finished

- Kind: Guide

One line that says what the page answers.

## The short answer

> The answer first, in one or two sentences.

## The steps

1. **Written down.** It gets a number at once.
2. **Agreed.** It is read back to him.
3. **Built.** On a branch of its own.
```

- `- Kind: Comparison` for a choice. Each way is a `### <name>` with `- For: ...` and `- Against: ...` lines, and `(recommended)` after the name of the one you advise.
- Three to six numbered lines that each begin with bold words become steps he presses. Tables, lists and plain paragraphs stay as they are.
- Plain words, short, what matters first. A page that is no longer true is mended or removed.

## A project with a list of its own

It took the template in and keeps its list another way: `docs/plan/` is not there. Its own script makes the page, from its own list, in this same form: the six chapters, then the four sections above and no more, each thing in exactly one of them.
