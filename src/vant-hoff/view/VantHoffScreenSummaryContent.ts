/**
 * VantHoffScreenSummaryContent.ts
 *
 * Screen summary for the Van 't Hoff screen. The current-details paragraph names the reaction and
 * temperature, says whether the mixture has settled and at which K, counts the measurements, and gives ΔH° and ΔS° from the fit once there is one.
 */

import { DerivedProperty } from "scenerystack/axon";
import { localeProperty } from "scenerystack/joist";
import { StringUtils } from "scenerystack/phetcommon";
import { ScreenSummaryContent } from "scenerystack/sim";
import { fixed, scientificFromLn, signed } from "../../common/view/formatValues.js";
import { markupToSpeech } from "../../common/view/markupToSpeech.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { VantHoffModel } from "../model/VantHoffModel.js";

export class VantHoffScreenSummaryContent extends ScreenSummaryContent {
  public constructor(model: VantHoffModel) {
    const a11y = StringManager.getInstance().getVantHoffA11yStrings();
    const strings = StringManager.getInstance().getVantHoffStrings();
    const common = StringManager.getInstance().getCommonStrings();
    const names = common.reactionNames;
    const mixture = model.scene.mixture;

    // Lives as long as the screen, which is never disposed.
    const currentDetailsProperty = new DerivedProperty(
      [
        model.choiceProperty,
        mixture.temperatureProperty,
        model.pointsProperty,
        model.fitProperty,
        model.atEquilibriumProperty,
        mixture.reactionProperty,
        localeProperty,
      ],
      (id, temperature, points, fit, ready, mixtureReaction) => {
        const symbols = mixtureReaction.isGas ? common.kpSymbols : common.kcSymbols;
        const status = ready
          ? StringUtils.fillIn(a11y.readyPatternStringProperty.value, {
              k: symbols.kStringProperty.value,
              value: scientificFromLn(mixtureReaction.lnStandardK(temperature)),
            })
          : strings.waitingStringProperty.value;
        const reaction =
          id === "unknown1"
            ? strings.choices.unknown1StringProperty.value
            : id === "unknown2"
              ? strings.choices.unknown2StringProperty.value
              : names[`${id}StringProperty`].value;
        return StringUtils.fillIn(a11y.currentDetailsPatternStringProperty.value, {
          reaction,
          temperature: fixed(temperature, 0),
          status: markupToSpeech(status),
          count: points.length,
          fit: fit
            ? StringUtils.fillIn(a11y.fitPatternStringProperty.value, {
                deltaH: signed(fit.deltaH / 1000, 1),
                deltaS: signed(fit.deltaS, 1),
              })
            : strings.needTwoStringProperty.value,
        });
      },
    );

    super({
      playAreaContent: a11y.screenSummary.playAreaStringProperty,
      controlAreaContent: a11y.screenSummary.controlAreaStringProperty,
      currentDetailsContent: currentDetailsProperty,
      interactionHintContent: a11y.screenSummary.interactionHintStringProperty,
    });
  }
}
