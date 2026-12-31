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
