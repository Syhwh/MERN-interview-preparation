# Algorithmic Thinking: Pause Before You Code

Programming problems are not typing tests. Before writing code, build a clear model of the problem, its rules, and why an approach will work.

Use **P.A.U.S.E.** whenever you catch yourself opening the editor before you can explain the solution.

## P — Parse the problem

Restate the task in your own words. Identify:

- What is the input: its type, shape, and valid range?
- What is the exact output?
- What must be preserved, changed, added, or removed?
- What do the examples prove?
- What is *not* being requested?

Finish with: “Given ___, return ___, while preserving/changing ___.”

## A — Ask about rules and edge cases

Every problem has a contract. When the prompt does not answer a question, ask it before coding—or state your assumption.

- Can input be empty, missing, invalid, or the wrong type?
- What counts as a unit: character, word, line, item, or object?
- What creates a boundary or separator?
- Can values repeat? Can formatting be irregular?
- Should formatting be preserved, normalized, or rejected?
- May the input be mutated?
- Which language features, helpers, or data structures are forbidden?
- What time and memory limits matter?

Always list a few tests before implementation:

| Case | Why it matters |
|---|---|
| Empty input | Defines the base case. |
| One item | Checks that no unnecessary transformation happens. |
| Two items | Exposes ordering mistakes. |
| Typical input | Demonstrates the normal path. |
| Boundary-heavy input | Tests separators, duplicates, limits, or invalid values. |

## U — Understand with a hand trace

Do not jump from the prompt to a loop. Take a small input and act like the computer.

Ask:

- What information must I remember as I scan?
- What event tells me to take an action?
- After each step, what must remain true?
- Where does the result go?
- How do I know I am finished?

| Position | Current item | State remembered | Action | Result so far |
|---|---|---|---|---|
| 0 | `a` | building word `a` | continue | — |
| 1 | space | word ends | save/process `a` | `a` handled |

If you cannot hand-trace the approach, you are not ready to implement it.

## S — Select an approach and justify it

Describe the algorithm in plain English or pseudocode. It must name:

1. The data you will scan or transform.
2. The state you will keep.
3. The action at each important event.
4. The stopping condition.
5. Why the result is correct.

Compare choices before selecting one:

| Question | What it helps decide |
|---|---|
| Must I see all input before output? | One pass vs. buffering / multiple passes. |
| Do I need lookup by value? | Array vs. `Map`, `Set`, or object. |
| Is order important? | Traversal direction and stable storage. |
| May I change data in place? | Extra-memory tradeoff. |
| Is a common helper forbidden? | The lower-level operation to implement. |

Estimate the cost. **Time** is how often you visit the data; a full pass is commonly `O(n)`. **Extra space** is what grows besides the input and output.

Choose a correct, explainable approach first. Optimize only when the requirements demand it.

## E — Execute, then evaluate

Only now should you code. Keep the algorithm visible and make each code block correspond to a written step.

- Run the hand-traced and edge-case examples.
- Explain why every loop and condition exists.
- Check that forbidden helpers are not used indirectly.
- Recalculate time and space from the actual code.
- Ask, “What input would make this fail?” Then test it.

## Worked reasoning: reverse the order of words

Problem:

> Without Regex, `Array.split()`, `String.split()`, `Array.join()`, or `Array.reverse()`, accept a string and return the same words in reverse order.

```text
"The quick brown fox jumps over the lazy dog"
→ "dog lazy the over jumps fox brown quick The"
```

### 1. Parse

Restatement:

> Given a string containing words separated by spaces, return the same words in opposite order without using the listed shortcuts.

The task reverses **word order**, not the letters inside words.

### 2. Clarify the contract

Ask:

- Is a word any sequence of non-space characters, or only letters?
- Are separators ordinary spaces only, or tabs and newlines too?
- Can there be leading, trailing, or repeated spaces?
- If so, should those spaces be preserved exactly or normalized?
- What should an empty string return?
- Is input always a string?
- Are loops, character indexing, and building a new string allowed?

If no one can answer, state an assumption:

> Input is a string; words are non-empty sequences separated by one space; output has one space between words.

This is not unnecessary formality. It defines what the code promises to do.

### 3. Hand trace a tiny input

Use `"red blue green"`, not the long sample. The result is `"green blue red"`.

Notice:

- The last word must appear first.
- A word boundary occurs at a separator or the start/end of the string.
- You need a way to locate a complete word and add it before earlier words.

### 4. Compare approaches

**A. Scan left to right, manually collect words, then output from last to first.**

- Keep the current word and a collection of completed words.
- This is appropriate when manual collection is allowed.

**B. Scan right to left.**

- Keep the start/end positions of the current word and the output.
- When you find a word boundary, copy that word to the output.
- You naturally encounter words in the required order.

Both can be `O(n)` time. Under the listed restrictions, right-to-left scanning is often clearest because the traversal order already matches the output order.

### 5. Write the algorithm in words

For right-to-left scanning:

1. Start at the final character.
2. Move left past separators, using the agreed whitespace rule.
3. Mark the end of the next word.
4. Move left to its separator or the start of the string.
5. Copy that word to the result.
6. Add a separator only if another word follows.
7. Repeat until no characters remain.

Test the description before coding:

| Input | Expected behavior |
|---|---|
| `""` | Return `""`. |
| `"hello"` | Return `"hello"`. |
| `"red blue"` | Return `"blue red"`. |
| `"  red   blue  "` | Depends on the formatting decision. |

### 6. Explain why it works

> Each pass identifies the rightmost unprocessed word. That is exactly the next word required in the output. Since the scan moves left and each word is processed once, every original word appears once in reverse order.

Then code that explanation. If a line of code cannot be connected to one of the steps, pause and reconsider it.

## Reusable worksheet

```text
PROBLEM IN MY WORDS
Given ____________________, return ____________________.

INPUT / OUTPUT
- Input type and shape:
- Output type and shape:
- Must preserve:
- Must change:

CONSTRAINTS
- Required behavior:
- Forbidden tools / operations:
- Time or memory limits:
- Mutation allowed?:

QUESTIONS / ASSUMPTIONS
-
-

EXAMPLES TO TEST
1. Smallest valid input:
2. Typical input:
3. Edge / boundary input:
4. Invalid input (if relevant):

APPROACH
- Data I scan:
- State I keep:
- Trigger/event:
- Steps in plain English:
- Stop condition:
- Why it works:
- Time complexity:
- Extra space complexity:

AFTER CODING
- [ ] Tested every example
- [ ] Checked restrictions
- [ ] Can explain every loop and condition
- [ ] Tried to break the solution
```

## Habits that build algorithmic thinking

- Use tiny inputs first; three items often reveal the pattern.
- Separate “what must happen” from “how will I code it.”
- Name an invariant: something true after every iteration, such as “the result contains processed words in correct reverse order.”
- Treat restrictions as clues. Banning `split` and `reverse` points toward scanning, indexing, boundary detection, and manual accumulation.
- Say assumptions out loud in interviews and team work.
- Write pseudocode only after the hand trace works.

The goal is not to memorize solutions. It is to turn an unclear request into a precise contract, a traceable algorithm, and a tested implementation.
