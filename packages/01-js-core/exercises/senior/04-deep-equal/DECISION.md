# Decision record — senior/04 Deep equality (Set member matching)

## The choice
When two `Set`s are compared — or any unordered collection whose members are
themselves *deep-compared* rather than matched by identity — you must pair each
member on one side with an equal member on the other. Two strategies:

- **Greedy consumption** — for each left member, scan the right side, take the
  **first** not-yet-used partner that deep-equals it, mark it consumed, move on.
  One pass, no rollback, O(k²) comparisons in the worst case.
- **Backtracking / maximum bipartite matching** — treat "could-match" as a
  bipartite graph and find a maximum matching (augmenting paths), *undoing* a
  provisional pairing when it strands a later member. Never reports "no match"
  when a perfect pairing exists, at a higher (≈ O(k³)) cost.

## What each optimizes for
**Greedy** optimizes for *simplicity and speed*, and it is **correct precisely
when the match relation is an equivalence relation** — reflexive, symmetric, and
above all *transitive*. Deep equality is exactly that: if left member `x`
deep-equals two right members `p` and `q`, then `p` and `q` deep-equal each other,
so members within one equivalence class are interchangeable — it can never matter
which partner greedy consumes first, and it can never paint itself into a corner.
That transitivity is the whole license for the `used[]`/consume approach in the
reference `compareSets`.

**Backtracking** optimizes for *correctness under a non-transitive match
relation*. The instant "equal" softens to "close enough" — float comparison with
an epsilon tolerance, structural similarity above a threshold, unification with
wildcards — transitivity breaks: `a≈b` and `b≈c` stop implying `a≈c`. Now an early
greedy pairing can consume the only partner a later member needed and wrongly
report "not equal" even though a perfect matching existed. Only search-with-rollback
is sound there.

## Your choice and why
<Which strategy does your implementation use, and what algebraic property of
*your* equality relation makes it sound? Name the property you are relying on out
loud — don't just assert "greedy works.">


## What would change your mind
<What change to the comparison — a numeric tolerance, a wildcard, a "similar
enough" rule — would break transitivity and force you off greedy? At what set size
does the O(k²) of greedy itself become the thing to fix?>

## What breaks first
<Construct the smallest input on which a naive greedy match returns the wrong
answer *if* the relation were not transitive (two left members, three right, one
shared candidate). Then confirm: can that input exist under strict deep equality?
Why or why not — and which test in this suite would catch it if greedy leaked a
cycle mark across probes?>
