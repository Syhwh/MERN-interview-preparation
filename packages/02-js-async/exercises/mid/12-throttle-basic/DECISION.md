# Decision record — mid/12 Throttle vs Debounce (which rate-limiter, and why)

## The choice
Throttle and debounce both tame a firehose of calls, but they answer different
questions. This exercise builds **throttle**; the judgment to record is *when
throttle is the right tool at all* versus when you should have reached for
debounce (mid/11).

- **Throttle (rate-based)** — run at most once per `waitMs` *window*, no matter
  how busy the caller is. The clock, not the quiet, gates the calls, so output is
  steady *during* a sustained burst. This exercise fires the **leading** edge
  immediately, then optionally one **trailing** call at the window's end.
- **Debounce (settle-based)** — wait for the caller to go *quiet* for `waitMs`,
  then run once with the last args; every new call resets the timer. Nothing fires
  until the burst ends.

The leading/trailing knob governs *which* calls in a window run: *leading* is the
first (responsive), *trailing* is the last (final state). Throttle here defaults
**leading + trailing**; `trailing: false` drops the window-end call entirely.

> Not to be confused with `10-throttle-async`, a *concurrency* limiter (≤ N tasks
> in flight). This throttle limits calls *per unit time*, not per unit of
> in-flight work — same word, different axis.

## What each optimizes for
**Throttle** optimizes for *"keep up at a bounded rate"* — a scroll handler that
must repaint *during* the scroll, an analytics ping capped at N/sec, a live
progress bar. It trades exactness of the final value (intermediate frames run, and
with `trailing:false` the last one is dropped) for guaranteed, evenly-spaced
progress under sustained load.

**Debounce** optimizes for *"only the final, settled state matters"* — a search
box that should query once typing stops, an autosave that fires when editing
pauses. It trades all mid-burst output for one clean run on the settled value; the
hazard is starvation under a caller that never goes quiet.

## Your choice and why
<In one sentence: the class of problem throttle is the right tool for. Then name
one concrete case where throttle would be the *wrong* choice and debounce is
correct — and say what symptom would reveal the mistake.>

## What would change your mind
<You default leading + trailing. When is `trailing: false` correct — and exactly
which call's args do you lose by dropping the trailing edge?>

## What breaks first
<Under a steady stream, throttle guarantees progress but the *last* value can lag
by up to `waitMs` (or vanish with `trailing:false`). For which use case is that
stale-or-missing final frame a real bug, and how would you notice it in
production?>
