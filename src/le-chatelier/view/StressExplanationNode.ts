import { STRESS_EXPLANATION_NODE_SETTINGS } from "../../EquilibriumLabConstants.js";
/**
 * StressExplanationNode.ts
 *
 * "What changed?": after each stress, whether it moved Q or K (or neither) and whether that starts,
 * reverses or leaves unchanged the mixture's shift, plus the verdict on the student's prediction in predict-first mode.
 */

import { Multilink, type TReadOnlyProperty } from "scenerystack/axon";
import { localeProperty } from "scenerystack/joist";
import { StringUtils } from "scenerystack/phetcommon";
import { RichText, VBox } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { EquilibriumForm } from "../../common/model/EquilibriumForm.js";
import type { Reaction } from "../../common/model/Reaction.js";
import EquilibriumLabColors from "../../EquilibriumLabColors.js";
import { FONT_SIZE } from "../../EquilibriumLabConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { LeChatelierModel, ShiftPrediction, StressResult } from "../model/LeChatelierModel.js";

type ExplanationStrings = ReturnType<StringManager["getLeChatelierStrings"]>["explanations"];

/**
 * Why a stress that moved Q or K leaves the mixture shifting in `result.direction`: whether it
 * started or reversed the shift, pushed further the way the mixture was already shifting, or
 * pushed the other way without catching up.
 */
function explainChange(result: StressResult, e: ExplanationStrings): TReadOnlyProperty<string> {
  const right = result.direction === "right";
  if (result.direction === "none") {
    return e.noShiftStringProperty;
  }
  const continues = result.previousDirection === result.direction;
  if (result.kChange !== 0) {
    if (!continues) {
      return right ? e.kRightStringProperty : e.kLeftStringProperty;
    }
    if (result.kChange > 0) {
      return right ? e.kRoseFurtherStringProperty : e.kRoseStillLeftStringProperty;
    }
    return right ? e.kFellStillRightStringProperty : e.kFellFurtherStringProperty;
  }
  if (!continues) {
    return right ? e.qRightStringProperty : e.qLeftStringProperty;
  }
  if (result.qChange > 0) {
    return right ? e.qRoseStillRightStringProperty : e.qRoseFurtherStringProperty;
  }
  return right ? e.qFellFurtherStringProperty : e.qFellStillLeftStringProperty;
}

/** Why a stress moved neither Q nor K. */
function explainNoChange(result: StressResult, e: ExplanationStrings): TReadOnlyProperty<string> {
  switch (result.kind) {
    case "catalyst":
      return e.catalystStringProperty;
    case "inertVolume":
      return e.inertVolumeStringProperty;
    case "volume":
    case "inertPressure":
      return e.volumeNoChangeStringProperty;
    default:
      return e.noChangeStringProperty;
  }
}

/** The explanation of `result` (markup). */
export function explainStress(result: StressResult | null, reaction: Reaction, form: EquilibriumForm): string {
  const strings = StringManager.getInstance().getLeChatelierStrings();
  const e = strings.explanations;
  if (!result) {
    return strings.startPromptStringProperty.value;
  }
  if (result.direction === "stuck") {
    return StringManager.getInstance().getCommonStrings().cannotReactStringProperty.value;
  }
  if (result.qChange === 0 && result.kChange === 0 && result.previousDirection !== "stuck") {
    const text = explainNoChange(result, e).value;
    // The stress causes no shift, but an earlier one may still be under way.
    return result.direction === "none"
      ? text
      : `${text} ${(result.direction === "right" ? e.stillRightStringProperty : e.stillLeftStringProperty).value}`;
  }
  const text = explainChange(result, e).value;
  const kp = result.kChange !== 0 && form === EquilibriumForm.KP && reaction.isGas && reaction.deltaNGas !== 0;
  return kp ? `${text} ${e.kpNoteStringProperty.value}` : text;
}

/**
 * The verdict on a prediction (markup), or "" when none was made.
 * @internal Exported for unit tests; not part of the application API.
 */
export function judgePrediction(result: StressResult | null): string {
  if (!result?.prediction) {
    return "";
  }
  const strings = StringManager.getInstance().getLeChatelierStrings();
  const names = strings.directionNames;
  const name = (direction: ShiftPrediction) =>
    ({
      right: names.rightStringProperty,
      left: names.leftStringProperty,
      none: names.noneStringProperty,
    })[direction].value;
  const prediction = name(result.prediction);
  if (result.prediction === result.outcome) {
    return StringUtils.fillIn(strings.predictionCorrectStringProperty.value, { prediction });
  }
  return result.outcome === "none"
    ? StringUtils.fillIn(strings.predictionWrongNoShiftStringProperty.value, { prediction })
    : StringUtils.fillIn(strings.predictionWrongStringProperty.value, { prediction, actual: name(result.outcome) });
}

export class StressExplanationNode extends VBox {
  private readonly multilink: { dispose: () => void };

  public constructor(model: LeChatelierModel, width: number) {
    const explanation = new RichText("", {
      font: new PhetFont(FONT_SIZE.control),
      fill: EquilibriumLabColors.textColorProperty,
      lineWrap: width,
    });
    const verdict = new RichText("", {
      font: new PhetFont({ size: FONT_SIZE.control, weight: "bold" }),
      lineWrap: width,
    });
    super({
      align: "left",
      spacing: STRESS_EXPLANATION_NODE_SETTINGS.CONSTRUCTOR_SPACING,
      children: [explanation, verdict],
    });

    this.multilink = Multilink.multilinkAny(
      [model.lastStressProperty, model.scene.formProperty, model.mixture.reactionProperty, localeProperty],
      () => {
        const result = model.lastStressProperty.value;
        explanation.string = explainStress(result, model.mixture.reaction, model.scene.formProperty.value);
        verdict.string = judgePrediction(result);
        verdict.visible = verdict.string !== "";
        verdict.fill =
          result?.prediction === result?.outcome
            ? EquilibriumLabColors.goodColorProperty
            : EquilibriumLabColors.poorColorProperty;
      },
    );
  }

  public override dispose(): void {
    this.multilink.dispose();
    super.dispose();
  }
}

export { markupToSpeech } from "../../common/view/markupToSpeech.js";
