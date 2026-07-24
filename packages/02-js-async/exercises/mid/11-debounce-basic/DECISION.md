# Decision record — mid/11 Debounce vs Throttle (which rate-limiter, and why)

## The choice
Debounce and throttle both tame a firehose of calls, but they answer different
questions. This exercise builds **debounce**; the judgment to record is *when
debounce is the right tool at all* versus when you should have reached for
throttle (mid/12).

- **Debounce (settle-based)** — wait for the caller to go *quiet* for `waitMs`,
  then run once with the last args. Every new call **resets** the timer. Nothing
  fires mid-burst; a caller that never pauses never fires (until `flush()`).
- **Throttle (rate-based)** — run at most once per `waitMs` *window*, no matter
  how busy the caller is. The clock, not the quiet, gates the calls, so output is
  steady *during* a sustained burst.

The leading/trailing knob is orthogonal: *leading* fires on the first call of a
burst (a responsive first frame), *trailing* fires at the settle edge (captures
the final state). Debounce here defaults **trailing-only**.

## What each optimizes for
**Debounce** optimizes for *"only the final, settled state matters"* — a search
box that should query once typing stops, an autosave that fires when editing
pauses, a resize handler that recomputes after the drag ends. It trades
mid-burst latency (nothing happens while the burst continues) for one clean run
on the final value. The hazard: under a caller that never goes quiet, the work is
starved indefinitely.

**Throttle** optimizes for *"keep up at a bounded rate"* — a scroll handler that
must repaint *during* the scroll, an analytics ping capped at N/sec, a live
progress bar. It trades exactness of the final value (intermediate frames run,
and the very last one can lag or drop) for guaranteed, evenly-spaced progress
under sustained load.

## Your choice and why
<In one sentence: the class of problem debounce is the right tool for. Then name
one concrete case where debounce would be the *wrong* choice and throttle is
correct — and say what symptom would reveal the mistake.>

## What would change your mind
<You defaulted trailing-only. When does `leading: true` earn its place? What
user-visible symptom tells you a trailing-only debounce feels too laggy?>

## What breaks first
<Describe the caller pattern under which your debounce never fires at all. Explain
how `flush()` and `cancel()` exist to rescue exactly that failure mode — and where
in a real app you'd wire `flush()` (hint: `beforeunload`).>
