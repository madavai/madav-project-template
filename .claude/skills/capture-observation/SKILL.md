---
name: capture-observation
description: Write down a requirement, an observation, a change of mind or feedback the owner gives, as a card, and ask its open questions as selectable prompts. Use whenever the owner describes something to add, change or mend and has not said "start building", and when he asks what a card means or why something was decided. Nothing is built.
---

# Write down what the owner wants

One card for one thing: `docs/requirements/<number>-<name>.md`. The list `docs/requirements.md` is made from the cards, never typed.
The top of a card says what is built. "How we got there", below it, says how that was agreed: for the owner to understand later, never to build from.

1. **Look first**: `node tools/cards.mjs --find "<his words>"`, then read the list: the same thing may stand there in other words.
   Something like it is there: show him that card and ask whether it is the same, as a selectable prompt.
2. **Then one of four**:
   - **New**: `node tools/cards.mjs --new "<title>"`, and fill it in.
   - **He changes his mind, and it is not done yet**: change that card. His new words go under "You asked" with the date, below the old ones, none taken out; what no longer holds goes to "Turned down, and why".
     Is it being built, tell its worker at once, and change its brief.
   - **He changes his mind, and it is Done or Approved**: a new card, with "Follows card <number>" under "Reference".
   - **What was built is broken or not as its card says**: the same card back to Building, with what is wrong under "Tried".
3. **Fill it in from his words**, in plain words he can read, nothing technical. For a screenshot marked in red, write what the mark shows.
   What he gives goes into `docs/materials/` and is named under "Reference". What holds for everything goes to "Always" in `docs/product.md`, on no card.
   - **You asked**: his words. **Agent understood**: what you take him to mean, and say it to him before anything else.
   - **Options and advice**: what you proposed, and what you advised. Your advice is never his decision.
   - **Turned down, and why**: what he said no to, or you spoke against, with the reason. Read it before you propose anything on this card.
   - **Still open**: each question without an answer.
   One short line for each point that mattered, never the whole talk. A small wish has "None." in most of them.
4. **Ask what is unclear**, one selectable prompt at a time, the recommended option first, with what speaks for it and against it.
   "Good looks like" and "Ifs and buts" are what a worker builds from: ask until they are clear. Never fill a gap by guessing.
   Then read "What we agreed" back to him. It is agreed when he says yes: `- Agreed: <date>, "<his words>"`. If it changes later, it is read back and agreed anew.
5. **Something big** is split into small cards with one `- Group: <name>` line. Show him the split before anything is built.
6. **When**: Now, Next or Later, by his word. Without one: Later.
   **Does it fit?** Hold it against "This version is finished when" and "What it will not do" in `docs/product.md`. It fits, or nothing is set there: ask nothing.
   It is needed for none of those lines, or is something the product will not do: say so, and ask once, as a selectable prompt:
   - **Later** (recommended, unless the last one below holds): the card waits, and this version stays as small as agreed.
   - **In this version**: it goes in, and the finish moves. Change those lines in `docs/product.md` in his words.
   - **A project of its own**: recommended when other people would use it, or it could be sold by itself. The card is Dropped, with that reason under "Turned down, and why".
7. **Another card says the opposite**: tell him, and ask which one holds.
8. `node tools/cards.mjs --write`, run the shape check, and bring it to `main` the same turn.
9. **Answer with the number, always**: "Card 14 is new: Dark mode", or "This is card 5. I changed it". Without a number he takes it as not saved.

Build nothing until he says "start building". Then the cards he means become Ready. A card with a question still open, or not agreed, cannot. Only what is Now is built.

## When he asks about a card

Open the card and answer from it, in plain words: what was agreed, why, and what was turned down. Never from memory. What the card does not say, say that it does not.
When he asks what waits for him: the top of `docs/requirements.md`, each card with its number, its title and the question itself.

## The states

Wish, Ready (his "start building"), Building (a worker has it), Done (merged, and tried by somebody who did not build it), Approved (his word, with the date), Dropped (his word; the card stays).
The coordinator, or the session he talks to, moves a card. A worker never edits one.
