---
name: make-blueprint
description: Make the blueprint with the owner, what is built and in which order, in the same six chapters in every project, and sort his requirements and discussions into them. Use at the start of a project, for a next version, when he talks freely about what he wants, when he says "make a blueprint", "draft the blueprint", "draft what we discussed" or "I agree with the blueprint", and when he hands over a plan he wrote elsewhere. Nothing of the product is built.
---

# Make the blueprint

`docs/blueprint.md` has six chapters. **Read it whole first**: it says for each chapter what it is about, what to write there, and what goes elsewhere. Never another order, another chapter or a document of your own.
`CLAUDE.md` still says "Not set up yet": the two questions of the skill `start-project` come first. They take a minute, and without them the checks of a filled project stay red.
Each thing is written once, in the place its chapter names, and `node tools/report.mjs` makes the page he reads.
**He is still thinking** (he says "I am brainstorming", asks for ideas or a mock, or you are not sure): the skill `brainstorm` comes first, and nothing is sorted into the chapters.
When he says "Draft the blueprint", sort from its notes in `docs/brainstorm/`, never from memory of the talk.

## He talks, and you sort

He may talk in any order, about several things at once. Take his words apart, and put each piece where it belongs the same turn.
Before the first piece is written, tell him in one line: "I write this into your blueprint. Say 'I am brainstorming' if you are still thinking."

| He says something like | It is | It goes to |
|---|---|---|
| "I want an app that …", "It is for …" | the idea | chapter 1 |
| "At the end I can …", "It is done when …" | the finish | chapter 2, "It is finished when" |
| "We do not need …", "Leave that out" | left out | chapter 2, "Not in this version" |
| "It has a part that …" | a main part | chapter 3, "The main parts" |
| "Always …", "Never …", "Every screen …" | always true | chapter 3, "What is always true" |
| "Let us take this one, because …" | a decision | chapter 4 |
| "It should also …", "When I press …" | a step | chapter 5 |
| "I am not sure", "What do you think?" | an open question, with your advice | chapter 6 |
| A screenshot, an example, a file | material | `docs/materials/`, named on its step |

Then tell him in a few lines what went where, and ask for what is still missing. Fits two places: the chapter's "Not here" line decides. Still unclear: ask him.
A long discussion is never written down as a talk. What came out of it is kept, and what was turned down, with the reason.

## Chapter by chapter

1. Ask only what he has not said yet, in the order of the chapters: one question at a time, as a selectable prompt, the recommended answer first. He knows no answer yet: it is an open question, never a guess.
   - 1: What do you want to build, and who will use it?
   - 2: What can a person do when it is finished? What do we leave out? More than five lines: help him cut. The rest becomes steps for Later.
   - 3: What are the main parts? What must always be true?
   - 4: What is already decided, and why?
   - 5: What is built, and in which order?
   - 6: What do you still have to decide?
2. **A plan he wrote elsewhere**: keep the file in `docs/materials/` and sort it the same way. From then on the six chapters hold, not that file.
3. **The plan, in two goes**:
   - first the whole way: the stages, and in each its steps, by title and one or two sentences. The numbers follow the order, stage 1 first;
   - then the details of stage 1 alone: ask until "Good looks like" and "Ifs and buts" are clear. The next stage gets its details when its turn comes, because by then he knows more.
4. **Show him the page** (the skill `status-report`), and read chapters 1 and 2 back to him in the chat.
5. **"I agree with the blueprint. Start building."** Before these words nothing is built. After them:
   - write it down as a decision, with his words and the date;
   - each step of stage 1 that is clear becomes agreed and Ready, with those same words, and gets `- When: Now`. The steps of every other stage of this version get `- When: Next`. Later is only for what this version leaves out: his page counts it as "Not part of the scope".
     One with an open question waits for its answer;
   - build stage 1. Before stage 2 begins, ask its details, read them back, and go on when he says yes: then its steps are for Now.

**A change later** goes to the same place, and the page follows. Chapter 2 changes only on his word.
**A next version**: the old lines of chapter 2 move to `docs/history/`, and the new ones take their place. The numbers of the steps go on.
