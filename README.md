# G0535 — Granary Anemometer

Single-screen 2D platformer built with HTML5 Canvas (`960×540` logical resolution) and vanilla JavaScript.

## Controls
- **Move:** `A` / `D` or `←` / `→`
- **Jump:** `W` / `↑` / `Space`
- **Angle Cup Rotor:** `E` / `Enter` or **Click Rotor** (cycles `0° → 30° → 60° → 90°`, adding `+2 / +4 / +6 / +8 kts`)
- **Adjust Tower Vane Resistance:** `1` / `2` / `3` or **Click Gauge** (`LOW -0`, `MED -2`, `HIGH -4 kts`, keeping all towers `> 0 kts`)
- **Retry:** `R` or **Retry** button

## Level 1 Playthrough Test Record (Step 10)
**Stage:** `Tutorial: Intake Gallery` (Target: `12 kts`, Move Budget: `8`, Clogged Auger Hoppers: `LOCKED` / inactive)

| Step | Input | Observed Result |
| --- | --- | --- |
| 1. Fresh Load & Start | Click `Start Shift` (`#startBtn`) | Overlay hides; `movesLeft = 8`, `winds = [6, 10, 10]`, `hudEqualized = 0 / 3`; first-interaction hint `"Jump up & press [E] or Click to angle"` renders above Rotor 0. |
| 2. Incorrect Action | Press `E` (`KeyE`) at spawn (`x=85, y=454`, out of rotor reach) | Ignored: `movesLeft` stays `8`, `firstInteractionDone` stays `false`, hint remains visible. |
| 3. Restart | Press `R` (`KeyR`) | Clean reset: `movesLeft = 8`, `elapsedTime = 0`, `firstInteractionDone = false`, `winds = [6, 10, 10]`. |
| 4. First Interaction | Position at Rotor 0 (`x=145, y=368`) and press `E` | Rotor 0 cycles `0° → 30°` (`+4 kts`), Tower 1 updates `6 → 8 kts`, `movesLeft = 7`, `firstInteractionDone = true`, tutorial hint is removed. |
| 5. Complete Winning Sequence | Angle Rotor 0 twice more (`30° → 90°`), Rotor 3 once (`30° → 60°`), Rotor 5 once (`0° → 30°`) | Each tower hits `12 kts` exact match and grants `+1` move refund (`3` refunds total). Final state: `winds = [12, 12, 12]`, `telemetry = { fastest: 12, slowest: 12, spread: 0, allSpinning: true }`, `hudEqualized = 3 / 3`, `hudMoves = 06`, end overlay displays `"Tutorial: Intake Gallery Cleared"`. |

**Blocker fixed during test:** Extracted `updateTelemetry()` and invoked it inside `recomputeTowerWinds()` so `telemetry` (`fastest`, `slowest`, `spread`) updates immediately on the winning action rather than waiting for the next `requestAnimationFrame` tick.

## Full Two-Stage Regression Test Record (Step 19)
Executed via Node VM (`node --check game.js` + scaled `640×360` bounding-rect pointer & keyboard simulation):

- **L1 (`Tutorial: Intake Gallery`) & Boundary Cases:**
  - Left wall boundary (`x = 10` clamped to `>= 34`) passed.
  - Vane stall boundary (Tower 1 at `2 kts`, attempting `HIGH -4 kts` rejected without spending a move) passed.
  - Restart 1 (`R` / `KeyR`) restored `movesLeft = 8` and `firstInteractionDone = false`.
  - Mixed keyboard (`E`) + scaled pointer click cleared L1 (`"Tutorial: Intake Gallery Cleared"`).
- **L2 (`Central Dryer Stack`), Failure & Restarts:**
  - Advanced via `Next Elevator` (`stageIdx = 1`, `movesLeft = 8`).
  - Failure case (exhausting `8` moves) triggered `mode = "lost"` (`"Draft Imbalance"`).
  - Restart 2 (`Retry` button) reset L2 cleanly (`stageIdx = 1`, `movesLeft = 8`).
  - Valid L2 clear (`Digit1`, `r0` ×2, `r1` ×1, `Digit2`, `Digit3`, `r4` ×1, `r5` ×1) reached `"All Granary Towers Equalized!"` with `03` moves remaining.
  - Restart 3 (`Play Again` button) restored L1 tutorial (`stageIdx = 0`, `movesLeft = 8`).
  - Single `requestAnimationFrame` loop verified (`rafCount = 3` across 1 boot + 2 ticks; no duplicate loops).
- **Unrun Checks (Labeled):**
  - Live interactive Chrome DevTools visual & audio-output inspection was **not run** in this environment because Chrome remote debugging (`DevToolsActivePort`) is not active on the host.
