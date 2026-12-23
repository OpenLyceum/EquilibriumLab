/**
 * ApproachModel.test.ts
 *
 * Starting mixtures, the generic reactions' K and rate controls, and reset.
 */

import { describe, expect, it } from "vitest";
import { ApproachModel } from "../../src/approach/model/ApproachModel.js";
import { REACTION_IDS } from "../../src/common/model/Reactions.js";

describe("ApproachModel", () => {
  it("starts from reactants only, products only or a mixture, for every reaction", () => {
    const model = new ApproachModel();
    for (const id of REACTION_IDS) {
      model.reactionIdProperty.value = id;
      const { reaction } = model;
      const amounts = () => model.scene.mixture.getAmounts();
      model.startFrom("reactants");
      expect(
        reaction.productIndices.every((i) => amounts()[i] === 0),
        id,
      ).toBe(true);
      model.startFrom("products");
      expect(
        reaction.reactantIndices.every((i) => amounts()[i] === 0),
        id,
      ).toBe(true);
      model.startFrom("random");
      model.initialConcentrationProperties.forEach((property, i) => {
        expect(property.value, id).toBeGreaterThan(0);
        expect(amounts()[i]).toBeCloseTo(property.value * model.scene.mixture.volume, 12);
      });
    }
  });

  it("changing a starting concentration restarts the run", () => {
    const model = new ApproachModel();
    model.step(1);
    expect(model.scene.elapsedTimeProperty.value).toBeGreaterThan(0);
    model.initialConcentrationProperties[1]!.value = 0.02;
    expect(model.scene.elapsedTimeProperty.value).toBe(0);
    expect(model.scene.mixture.getAmount(1)).toBeCloseTo(0.02 * model.scene.mixture.volume, 12);
  });

  it("the generic controls set K and the rate without restarting", () => {
    const model = new ApproachModel();
    model.reactionIdProperty.value = "genericIsomer";
    model.step(0.5);
    const amounts = [...model.scene.mixture.getAmounts()];
    model.genericLogKProperty.value = 1;
    model.genericForwardRateProperty.value = 0.5;
    expect(Math.exp(model.reaction.lnKc(298.15))).toBeCloseTo(10, 6);
    expect(model.reaction.definition.forwardRateConstant).toBe(0.5);
    expect(model.scene.mixture.getAmounts()).toEqual(amounts);
  });

  it("reset restores the reaction, the starting mixture and the generic controls", () => {
    const model = new ApproachModel();
    const initial = model.initialConcentrationProperties.map((p) => p.value);
    model.reactionIdProperty.value = "genericDimer";
    model.genericLogKProperty.value = -1;
    model.startFrom("random");
    model.step(1);
    model.reset();
    expect(model.reaction.id).toBe("dinitrogenTetroxide");
    expect(model.initialConcentrationProperties.map((p) => p.value)).toEqual(initial);
    expect(model.genericLogKProperty.value).toBeCloseTo(Math.log10(2), 12);
    expect(model.scene.elapsedTimeProperty.value).toBe(0);
  });
});
