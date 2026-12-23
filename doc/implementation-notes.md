# Equilibrium Lab — Implementation Notes

The [model](model.md) gives reaction parameters and the meaning of the measured quantities.

## Architecture

Each of `ApproachModel`, `ICETableModel`, `LeChatelierModel` and `VantHoffModel` owns
a `ReactionSceneModel`. It coordinates the mixture, particle replay, time controls, Kc/Kp
form and concentration and rate records. `ReactionMixture` owns amounts in mol, volume,
temperature, catalyst and inert gas. Local state stays with each screen, including the
starting sliders, ICE entries, prediction and measured points respectively.

## Key design decisions

- **Advance one extent.** `ReactionMixture` updates all amounts from the same signed ξ.
  Its RK4 step uses a finite difference of net flux to estimate relaxation time. Clamp
  intermediate extents as well as the result. The solver in `equilibriumSolver.ts` supplies
  the equilibrium fallback if the substep budget runs out.
- **Derive reverse rates from Kc.** The Approach rate control can change elapsed time to
  equilibrium without moving its position. `Reaction.withParameters` creates a new reaction.
  `replaceReaction` preserves the mixture for a parameter edit, while editing initial
  concentrations restarts the run.
- **Keep gross flows.** Net extent alone would freeze the particle events at equilibrium.
  `ParticleSystem` replays both directions and corrects the net count separately when
  events exceed the frame budget. The `bulk` flag suppresses chloride events and its chart
  trace without removing chloride from mass action. Events assume the box draws the whole mixture,
  so past `MAX_PARTICLES` (and once on returning below it) counts are matched to the scaled amounts.

## Screen transitions and records

- **ICE Table.** `createProblem` adjusts ΔS° to make the rounded givens consistent with
  the mixture used by Run it. `ICETableModel.applyProblem` publishes the new `speciesRows`
  and fires `changeRowRebuiltEmitter` before disposing the previous coefficient properties.
  That lets the view detach its pickers and listeners while their dependencies are live.
  Reset suppresses intermediate rebuilds while mode and reaction change.
- **Stress verdicts in the model.** `LeChatelierModel` snapshots ln Qc, ln Kc, V and T at the start
  of a stress and compares at the end; drags and slider presses call `beginStress`/`endStress`
  through `onVolumeDragStart`/`onVolumeDragEnd` and `startCallback`/`endCallback`.
  `ReactionSceneModel` holds advancement during the gesture, including explicit Step Forward,
  so the verdict describes the stress before any chemical response. It records the old and new
  states at the same simulation instant, retaining the student's play/pause selection. Restart,
  reset and reaction changes clear the hold and ignore late releases. The catalyst
  checkbox drives a view-side copy so that Reset All and new reactions, which clear the catalyst
  directly, are not marked as stresses.
- **Scaled Van 't Hoff axis.** The fit uses 1/T internally. The plot and its displayed slope
  use `INVERSE_TEMPERATURE_SCALE / T` (1000/T), with the factor of 1000 shown in the enthalpy
  formula. ΔH° and ΔS° still come from the original unscaled fit.

  Measurement uses the mixture's `lnStandardK` plus optional Gaussian scatter. Changing
  reaction clears the points and hides the answer. The random generator is seeded on
  construction, so resetting points does not rewind it.

## Plot updates

`TimeChartNode` draws traces with `CanvasLinePlot`. Assign visibility after construction,
keep canvas bounds aligned with the clip and unlink stroke colours on trace replacement
and disposal. `applyAxis` widens spacing before increasing the range and shrinks the range
before tightening spacing. Reversing that order can briefly request millions of grid lines.
`XYPlotNode.setRanges` temporarily coarsens spacing on both axes for the same reason.

## Accessibility

The piston and temperature controls must hold the reaction for keyboard gestures as well
as pointer drags. ICE uses a `KeypadDialog` for x and K. The screen converts the same
feedback lines used by the visible solution to speech for checks and revealed answers.

## Testing

- `tests/common/Reactions.test.ts` and `tests/common/ReactionMixture.test.ts` check Kp/Kc,
  convergence from both sides, atom balance and the fast-reaction fallback.
  `tests/common/ParticleSystem.test.ts` checks continuing events at equilibrium.
- `tests/ice-table/ICETable.test.ts` covers both sign conventions and row replacement.
  `tests/le-chatelier/LeChatelierModel.test.ts` covers prediction gating and cancelled drags.
  `tests/vant-hoff/VantHoffModel.test.ts` recovers the thermodynamic parameters without noise.
- `tests/common/TimeChartNode.test.ts` checks hidden traces and colour bindings.
  `tests/browser/review-regressions.spec.ts` checks pickers, held gestures, vertical chart
  jumps and the slope conversion in translated readouts.
