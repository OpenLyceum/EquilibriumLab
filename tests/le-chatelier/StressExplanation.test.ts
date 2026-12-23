/**
 * StressExplanation.test.ts
 *
 * The explanation and the prediction verdict describe what the stress did, including a stress
 * applied while the mixture is still shifting, one that changes nothing, and one that leaves
 * nothing able to react.
 */

import { describe, expect, it } from "vitest";
import type { ReactionId } from "../../src/common/model/Reaction.js";
import { StringManager } from "../../src/i18n/StringManager.js";
import { LeChatelierModel, type ShiftPrediction } from "../../src/le-chatelier/model/LeChatelierModel.js";
import { explainStress, judgePrediction } from "../../src/le-chatelier/view/StressExplanationNode.js";

const e = StringManager.getInstance().getLeChatelierStrings().explanations;
const N2O4 = 0;
const NO2 = 1;

function create(id: ReactionId = "dinitrogenTetroxide"): LeChatelierModel {
  const model = new LeChatelierModel();
  model.reactionIdProperty.value = id;
  return model;
}

function changeTemperature(model: LeChatelierModel, delta: number): void {
  model.beginStress();
  model.mixture.temperatureProperty.value += delta;
  model.endStress("temperature", "T");
}

function predict(model: LeChatelierModel, prediction: ShiftPrediction): void {
  model.predictFirstProperty.value = true;
  model.predictionProperty.value = prediction;
}

function explanation(model: LeChatelierModel): string {
  return explainStress(model.lastStressProperty.value, model.mixture.reaction, model.scene.formProperty.value);
}

const verdict = (model: LeChatelierModel) => judgePrediction(model.lastStressProperty.value);

describe("stresses during a shift", () => {
  it("says K rose, not fell, when an endothermic mixture is heated while shifting left", () => {
    const model = create();
    model.addSpecies(NO2, "+NO₂");
    changeTemperature(model, 1);
    expect(model.lastStressProperty.value).toMatchObject({ kChange: 1, previousDirection: "left", direction: "left" });
    expect(explanation(model)).toBe(e.kRoseStillLeftStringProperty.value);
    changeTemperature(model, -1);
    expect(explanation(model)).toBe(e.kFellFurtherStringProperty.value);
  });

  it("covers the same cases while shifting right", () => {
    const model = create();
    model.addSpecies(N2O4, "+N₂O₄");
    changeTemperature(model, 1);
    expect(explanation(model)).toBe(e.kRoseFurtherStringProperty.value);
    changeTemperature(model, -1);
    expect(explanation(model)).toBe(e.kFellStillRightStringProperty.value);
  });

  it("says when K overtakes Q and the shift reverses", () => {
    const model = create();
    model.addSpecies(NO2, "+NO₂");
    changeTemperature(model, 60);
    expect(model.lastStressProperty.value).toMatchObject({ previousDirection: "left", direction: "right" });
    expect(explanation(model)).toBe(e.kRightStringProperty.value);
  });

  it("tells a push further from Q's way back", () => {
    const model = create();
    model.addSpecies(NO2, "+NO₂");
    expect(explanation(model)).toBe(e.qLeftStringProperty.value);
    model.addSpecies(NO2, "+NO₂");
    expect(explanation(model)).toBe(e.qRoseFurtherStringProperty.value);
    model.addSpecies(N2O4, "+N₂O₄");
    expect(explanation(model)).toBe(e.qFellStillLeftStringProperty.value);

    const right = create();
    right.addSpecies(N2O4, "+N₂O₄");
    right.addSpecies(N2O4, "+N₂O₄");
    expect(explanation(right)).toBe(e.qFellFurtherStringProperty.value);
    right.beginStress();
    right.mixture.volumeProperty.value *= 0.99;
    right.endStress("volume", "V↓");
    expect(explanation(right)).toBe(e.qRoseStillRightStringProperty.value);
  });

  it.each(["catalyst", "argon"] as const)("scores %s against the shift it causes: none", (kind) => {
    const model = create();
    model.addSpecies(NO2, "+NO₂");
    const apply = () => {
      if (kind === "catalyst") {
        model.setCatalyst(!model.mixture.catalystProperty.value, "cat.");
      } else {
        model.addArgon(false, "+Ar");
      }
    };
    predict(model, "none");
    apply();
    expect(model.lastStressProperty.value).toMatchObject({ direction: "left", outcome: "none" });
    expect(verdict(model)).toContain("Correct");
    expect(explanation(model)).toContain(
      (kind === "catalyst" ? e.catalystStringProperty : e.inertVolumeStringProperty).value,
    );
    expect(explanation(model)).toContain(e.stillLeftStringProperty.value);

    predict(model, "left");
    apply();
    expect(verdict(model)).toBe("You predicted: toward reactants. This stress causes no shift.");
  });
});

describe("stresses that change nothing", () => {
  it("removing an absent species leaves the shift as it was", () => {
    const model = create();
    for (let i = 0; i < 20; i++) {
      model.removeSpecies(N2O4, "−N₂O₄");
    }
    expect(model.mixture.getAmount(N2O4)).toBe(0);
    expect(model.lastStressProperty.value).toMatchObject({ qChange: 0, kChange: 0, direction: "left" });
    expect(explanation(model)).toBe(`${e.noChangeStringProperty.value} ${e.stillLeftStringProperty.value}`);
  });

  it("says nothing can react once both sides are gone, and explains the next addition", () => {
    const model = create();
    for (let i = 0; i < 20; i++) {
      model.removeSpecies(N2O4, "−N₂O₄");
      model.removeSpecies(NO2, "−NO₂");
    }
    expect(model.lastStressProperty.value).toMatchObject({ direction: "stuck", outcome: "none" });
    expect(explanation(model)).toBe(StringManager.getInstance().getCommonStrings().cannotReactStringProperty.value);
    predict(model, "right");
    model.addSpecies(N2O4, "+N₂O₄");
    expect(model.lastStressProperty.value).toMatchObject({ previousDirection: "stuck", outcome: "right" });
    expect(explanation(model)).toBe(e.qRightStringProperty.value);
  });

  it("reports whether a gesture was recorded", () => {
    const model = create();
    model.beginStress();
    expect(model.endStress("volume", "V")).toBe(false);
    model.beginStress();
    model.mixture.volumeProperty.value = 1.5;
    expect(model.endStress("volume", "V")).toBe(true);
    expect(model.endStress("volume", "V")).toBe(false);
  });
});

describe("small temperature steps from equilibrium", () => {
  it.each(["hydrogenIodide", "waterGasShift", "thiocyanatoiron"] as const)(
    "heating the exothermic %s by 1 K shifts it left",
    (id) => {
      const model = create(id);
      predict(model, "left");
      changeTemperature(model, 1);
      expect(model.lastStressProperty.value).toMatchObject({ kChange: -1, direction: "left", outcome: "left" });
      expect(explanation(model)).toBe(e.kLeftStringProperty.value);
      expect(verdict(model)).toContain("Correct");
    },
  );
});
