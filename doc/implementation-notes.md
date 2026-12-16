# Equilibrium Lab: implementation notes

How the code is organised and why. The chemistry is in [`model.md`](model.md).

## Layout of the code

```
src/
  common/model/      Reaction, Reactions, ReactionMixture, equilibriumSolver, ParticleSystem,
                     ReactionSceneModel, TimeRecord, vantHoffFit, EquilibriumForm, shiftDirection,
                     timeScale
  common/view/       ParticleBoxNode, TimeChartNode, QKGaugeNode, ReactionEquationNode,
                     MixtureReadoutsNode, QuotientSummaryContent, speciesStyles, reactionMarkup,
                     reactionChoices, quotientDescription, ControlFactory, RichTextLines,
                     formatValues, createTimeControl, disposeChildren
  approach/          ApproachModel; StartingConcentrationsNode, screen view, keyboard help
  ice-table/         ICEProblem, ICETableModel; ICETableNode, NumberEntryNode, ICEFeedbackNode, …
  le-chatelier/      LeChatelierModel; StressControlsNode, StressExplanationNode, screen view, …
  vant-hoff/         VantHoffModel; XYPlotNode, VantHoffResultsNode, screen view, …
```

Each screen's model composes a `ReactionSceneModel` (mixture, particles, records, clock, Kc/Kp
form) rather than extending a base class. The screens know nothing about each other.

## Decisions

- **One coordinate, the extent.** Integrating ξ rather than each amount makes atom balance exact by
  construction and gives the solver, the ICE problems and the particle box one shared quantity.
- **kr = kf/Kc.** Defining the reverse rate constant from K means the kinetics can be tuned freely
  (for pace on screen) without ever moving the equilibrium, which the tests check against the
  solver.
- **RK4 with a relaxation-time step, and a fallback.** The step is at most half the local
  relaxation time, estimated from a finite difference of the flux. Rather than an implicit method,
  a frame that would need more than 400 substeps finishes at the equilibrium extent: that only
  happens when the mixture relaxes far faster than a frame, where the result is the same.
- **Particles replay the model.** A stochastic particle simulation would wander away from the
  deterministic curves the charts draw. Replaying the mixture's gross flows keeps the picture, the
  charts and the gauge consistent, and still shows molecules reacting both ways at equilibrium.
  Events are capped per frame; a dropped backlog is made up by the net correction.
- **Immutable reactions.** `Reaction` is immutable; the generic reactions' K and kf, the ICE
  problems' rounded K, and the Van 't Hoff unknowns are new instances from `withParameters`.
  `ReactionMixture.replaceReaction` swaps parameters without restarting.
- **Bulk species.** A species flagged `bulk` (Cl⁻) is skipped by particle events and hidden on the
  concentration chart (`ChartTrace.visible`), and shown as a readout instead, so it neither swamps
  the box with particles nor flattens the other traces.
- **Canvas plots and Shape reuse.** `TimeChartNode` paints traces with bamboo's `CanvasLinePlot`
  inside a `ChartCanvasNode` rather than SVG `LinePlot` (which rebuilt a `Shape` every sample and
  climbed in heap during long runs). Because `CanvasLinePlot`'s constructor drops `CanvasPainter`'s
  `visible` option, `plot.visible` is assigned after construction so hidden bulk-species traces
  remain hidden; `ChartCanvasNode.canvasBounds` matches the plot clip area so edge strokes (such as
  zero concentrations) are not half-clipped, and `ProfileColorProperty` stroke bindings are unlinked
  on `setTraces` and `dispose`. `QKGaugeNode` similarly pre-builds its off-scale arrow `Shape`s once
  instead of allocating on each step.
- **Typed species keys and ICE rows.** `SpeciesId` is typed directly from `strings_en.json`'s
  `common.speciesNames` keys for reaction/species label lookups (`reactionChoices.ts`). On the ICE
  Table screen, `ICETableModel.speciesRows` pairs each `Species` with its initial concentration and
  change-row `coefficientProperty`, keeping table inputs, grading (`ICEProblem.changeRowSign`), and
  view wiring on typed rows rather than parallel arrays.
- **ICE problem rebuild ordering.** `ICETableModel.applyProblem` swaps in the new row's
  `coefficientProperty`s and fires `changeRowRebuiltEmitter` before disposing the old ones, so
  `ICETableNode` and `ICETableScreenView` release their `Multilink`s, accessible-name
  `DerivedProperty`s, and `NumberPicker`s first (inside `ICETableNode`, `owned` disposables are
  released before `disposeChildren`). Clearing `xEntryProperty`/`kEntryProperty` then never notifies
  disposed Properties under `?ea`. `reset()` suppresses intermediate rebuilds so mode and reaction
  settle before one `newProblem()` runs.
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
- **Chart axis order.** bamboo redraws grid lines, ticks and labels on every spacing or range
  change. Applying a wide range while the old fine spacing is still set draws millions of lines and
  crashed the page; `TimeChartNode.applyAxis` widens the spacing before the range, or narrows the
  range before the spacing. `XYPlotNode.setRanges` coarsens the spacing first.
- **Keypad entry.** The ICE x and K fields open scenery-phet's `KeypadDialog` (accessible, keyboard
  and pointer); range checks there are deliberately loose so a wrong answer is judged by the
  feedback, not refused.
- **Strings.** Formulas are language-neutral and built from the species data
  (`reactionMarkup.ts`); everything else is in `strings_{en,fr,es}.json`. Plain-text and spoken
  formulas use Unicode sub- and superscripts (`plainFormula`, `toPlainSuperscript`).

## Testing

The model tests pin the thermodynamic data to tabulated constants, check the solver on textbook
ICE problems, and check every Le Chatelier stress's direction. View and regression coverage includes
`tests/common/TimeChartNode.test.ts` (hidden traces, colour repaint, stroke unlinking),
`tests/memory-leak.test.ts`, and `tests/browser/review-regressions.spec.ts`; `npm run test:fuzz`
exercises every screen with random input.
