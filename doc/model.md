# Equilibrium Lab — Model

See the [implementation notes](implementation-notes.md) for the shared solver, records and tests.

## Overview

**Approach** follows concentrations, forward and reverse rates and the ratio Q/K from a
chosen starting mixture. **ICE Table** asks for the equilibrium row or Kc and can run the
reaction against the student's prediction. **Le Chatelier** starts at equilibrium and
separates the immediate effect of a stress from the subsequent shift. **Van 't Hoff**
uses measurements at different temperatures to estimate ΔH° and ΔS°. Each screen initially
selects N₂O₄ ⇌ 2NO₂.

## Standard states, K and Q

ΔH° and ΔS° are taken as constant over each reaction's temperature range (the van 't Hoff
approximation), so

```
ΔG° = ΔH° − TΔS° = −RT ln K°
```

| Phase | Standard state | K° is | Relation |
|---|---|---|---|
| Gas | 1 bar | Kp, from partial pressures pᵢ = cᵢRT (bar) | Kc = Kp / (RT)^Δn, R = 0.08314462618 L·bar/(mol·K) |
| Aqueous | 1 M | Kc, from concentrations (M) | — |

Use R = 8.314462618 J/(mol·K) in energy equations, with ΔH° in J/mol.
Δn is the change in moles of gas per mole of reaction. Pure water in the cobalt equilibrium never
appears in Q or K. Q is built the same way as K from the current mixture, and Qc/Kc = Qp/Kp, so both
forms always agree on the direction of shift.

## Reactions

Gas-phase ΔH° and ΔS° are computed from the standard enthalpies of formation and standard entropies
in OpenStax *Chemistry 2e*, Appendix G (298.15 K, 1 bar). Generic reactions take K at 298.15 K (and,
for the unknowns, ΔH°) as parameters; ΔS° = R ln K + ΔH°/298.15 K.

| Reaction | ΔH° (kJ/mol) | ΔS° (J/mol·K) | K°(298.15 K) | Default T | Kc at default T | T range (K) |
|---|---|---|---|---|---|---|
| N₂O₄ ⇌ 2NO₂ | +57.24 | +175.8 | 0.143 (Kp) | 298.15 K | 5.76 × 10⁻³ | 273–373 |
| H₂ + I₂(g) ⇌ 2HI | −9.48 | +21.8 | 630 | 700 K | 70.2 | 600–800 |
| N₂ + 3H₂ ⇌ 2NH₃ | −91.80 | −198.1 | 5.4 × 10⁵ (Kp) | 600 K | 11.0 | 550–800 |
| CO + H₂O(g) ⇌ CO₂ + H₂ | −41.20 | −42.0 | 1.1 × 10⁵ | 900 K | 1.58 | 700–1200 |
| Fe³⁺ + SCN⁻ ⇌ FeSCN²⁺ | −10 | +7.4 | 138 | 298.15 K | 138 | 278–348 |
| Co(H₂O)₆²⁺ + 4Cl⁻ ⇌ CoCl₄²⁻ + 6H₂O(l) | +50 | +119.4 | 3.0 × 10⁻³ | 298.15 K | 3.0 × 10⁻³ | 278–363 |
| A ⇌ B, A + B ⇌ C, 2A ⇌ B | 0 (adjustable K) | +5.76 initially | 2 | 298.15 K | 2 | 273–373 |
| Unknown 1 (A + B ⇌ C) | −35 | −86.7 | 40 | 298.15 K | 40 | 273–373 |
| Unknown 2 (A ⇌ B) | +48 | +136.1 | 0.05 | 298.15 K | 0.05 | 273–373 |

The K columns are calculated and rounded. Values outside the selectable temperature range
are extrapolations. The two colour equilibria use teaching values. Heating fades the red
FeSCN²⁺ solution and favours the blue cobalt chloride complex. Dilution favours the pink
aquo complex.

## Starting mixtures on Approach

Concentrations are in M in equation order, omitting pure water. The last column gives
the upper limit of each starting slider. All start ranges extend down to zero.

| Reaction | Initial concentrations | Maximum (M) |
|---|---|---|
| N₂O₄ | 0.040, 0 | 0.080 |
| HI formation | 0.020, 0.020, 0 | 0.050 |
| Haber | 0.10, 0.30, 0 | 0.40 |
| Water-gas shift | 0.050, 0.050, 0, 0 | 0.10 |
| Iron thiocyanate | 0.010, 0.003, 0 | 0.020 |
| Cobalt chloride | 0.050, 4, 0 | 0.12 for each complex, 12 for chloride |
| A ⇌ B | 1, 0 | 2 |
| A + B ⇌ C | 1, 1, 0 | 2 |
| 2A ⇌ B | 1.5, 0 | 2 |

Gases and generic mixtures start at 1 L, the colour equilibria at 0.10 L. Generic K ranges
from 0.01 to 100 (initially 2). The forward rate constant at 298.15 K ranges from 0.02 to 1
(initially 0.2), in s⁻¹ for A ⇌ B and M⁻¹ s⁻¹ for the second-order reactions.

## Kinetics

Each reaction is treated as a single elementary step:

```
r_f = k_f Π[reactant]^|ν|      r_r = k_r Π[product]^ν      k_r = k_f / Kc
dξ/dt = V (r_f − r_r)          nᵢ = nᵢ⁰ + νᵢ ξ
```

so the net rate vanishes exactly at Q = K, whatever k_f is. k_f follows the Arrhenius equation from
a reference value; a catalyst multiplies both k_f and k_r by 8, leaving K unchanged.

The reference temperatures are the defaults in the table. The model uses
k_f(T) = k_f(T_ref) exp[−(E_a/R)(1/T − 1/T_ref)] with illustrative activation energies
of 29–40 kJ/mol. Slow, normal and fast advance 0.5, 2 and 8 simulated seconds per second.

The extent ξ is integrated with fourth-order Runge–Kutta in substeps of at most half the local
relaxation time 1/|d(flux)/dξ|, clamped to the extents where a reactant or a product runs out. If
400 substeps cannot cover a frame (a catalysed reaction at high temperature), the rest of the step
goes straight to the equilibrium extent. Atoms are conserved exactly because every species moves
along ξ.

## Equilibrium solver

The solver brackets the extent between depletion of a product and depletion of a reactant.
Within a nonempty feasible interval ln Qc increases with ξ, so bisection finds the root of
ln Qc(ξ) − ln Kc in at most 200 iterations. The direction indicator treats |ln(Q/K)| < 0.01
as equilibrium. If both directions lack a required species, the mixture is stuck.

## Particle box

Particles replay the gross forward and reverse flows. A reaction gathers nearby reactants
and places products at their centroid. The display allows up to 400 particles (a larger
mixture is shown as a sample in the same proportions) and replays
up to 12 events per direction per frame, with a separate correction toward the net extent.
The counts can lag during rapid changes. Events continue in both directions at equilibrium.

Box height scales with volume. Particle speeds use a randomized, bounded √(T/M) factor.
Excess chloride appears as a background density and a concentration readout. It still enters
the cobalt quotient to the fourth power.

## ICE problems

Initial reactant concentrations are 30–90 % of the reaction's largest default concentration (two
significant figures); products are usually absent, and in 30% of problems start at 10–50% of the same
reference. Some mixtures shift in reverse. The generator excludes Haber and cobalt chloride.
Generic problems draw a target Kc from 0.25, 0.5, 2, 4, 10 and 25.

- **Find the equilibrium row:** K is given to three significant figures, and the reaction's ΔS° is
  shifted so that rounded K is exact. x is the extent per litre toward products.
- **Find K:** the equilibrium concentration of the first product is given to three significant
  figures; x follows from it, and K is computed from the resulting equilibrium row.

The change row is right if every coefficient equals ν times one common sign; with the sign flipped,
the expected x is negated. Answers allow 2% relative error. A mixture that starts at
equilibrium, with |x| below 0.1% of the largest initial concentration, is drawn again. The small-x test reports the change of
the most depleted species as a percentage of its initial concentration against the 5 % rule.

## Le Chatelier stresses

The verdict compares ln Qc and ln Kc before and after the stress. If the mixture is still shifting
from an earlier stress, the explanation says whether the new one reinforces, opposes or reverses
that shift. A prediction is scored against the resulting shift, or against "no shift" when the
stress changes neither Q nor K. Predict first is initially off. Gas volumes span 0.25–2 L. The colour equilibria allow 0.05–0.25 L and generic mixtures
0.5–2 L. Adding water increases volume by 15% of its maximum, up to that maximum.
Each argon addition requests half the current gas amount including inert gas. At fixed
pressure the available expansion limits the addition.

Reaction time is held while a temperature or piston control is being adjusted. On release,
the lab evaluates the imposed stress before letting the mixture respond. This keeps predictions
independent of how long a control is held. The chart records both sides of the stress at that
same instant; the play/pause selection is preserved.

| Stress | Effect |
|---|---|
| Add or remove a species (25% of the largest non-bulk default amount, or 25% of chloride's own default for Cl⁻, limited by supply on removal) | Q changes, K does not |
| Change the volume (piston) or add water | Qc scales as (V_new/V_old)^(−Σν) over species in the quotient |
| Argon at fixed volume | Total pressure rises; no concentration or partial pressure changes, so neither Q nor K |
| Argon at fixed pressure | The vessel expands (up to its largest volume), diluting the gases: like an expansion |
| Heat or cool | At fixed volume Qc stays fixed. K° increases with T for ΔH° > 0 and decreases for ΔH° < 0. Gas Qp also scales as T^Δn |
| Catalyst | Neither Q nor K; equilibrium is reached faster |

## Van 't Hoff

The mixture starts catalysed and at equilibrium. K can be measured once |ln(Q/K)| < 0.002, and the
value recorded is the one the mixture settles to. With measurement error on (the default), each ln K gets
a Gaussian error of standard deviation 0.04 (about 4 % in K). At least two distinct temperatures are needed for ordinary least squares of
ln K on 1/T:

```
ln K = −(ΔH°/R)(1/T) + ΔS°/R        ΔH° = −R × slope        ΔS° = R × intercept
```

For readable axis values, the graph plots 1000/T. Its displayed slope is therefore the slope
against 1/T divided by 1000. The Fit panel reports this graph slope and uses
ΔH° = −1000R × graph slope (converting J/mol to kJ/mol for the final readout).

The ΔG° plot shows −RT ln K at each measured point and the line ΔH° − TΔS° from the fit; it crosses
zero at T = ΔH°/ΔS° when ΔH° and ΔS° have the same sign.

## Simplifications and assumptions

Gas pressures and solute concentrations are ideal. ΔH° and ΔS° are constant, so predictions
far from 298.15 K neglect heat capacity changes. The aqueous constants omit ionic strength
and acid-medium effects. Single-step rate laws and particle events illustrate dynamic
equilibrium without predicting molecular mechanisms, collision frequencies or laboratory
settling times.

## References

OpenStax *Chemistry 2e*, Appendix G supplies the formation enthalpies and standard molar
entropies for the four gases' reactions. `Reactions.ts` records the sums, the two chosen
aqueous constants and the generic definitions. `VantHoffModel.ts` supplies the two
invented unknowns. These data were added on 2026-10-29. To refresh the gas rows, repeat
the products-minus-reactants sums with the indicated phases and recalculate both K columns.
