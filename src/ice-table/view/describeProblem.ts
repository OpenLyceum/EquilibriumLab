import { ICE_TABLE_SCREEN_SUMMARY_CONTENT_SETTINGS } from "../../EquilibriumLabConstants.js";
/**
 * describeProblem.ts
 *
 * An ICE problem in words, for the screen summary and the new-problem announcement: the reaction,
 * what is given, the initial concentrations and the task.
 */

import { StringUtils } from "scenerystack/phetcommon";
import { scientific, significant } from "../../common/view/formatValues.js";
import { markupToSpeech } from "../../common/view/markupToSpeech.js";
import { speciesName } from "../../common/view/reactionChoices.js";
import { plainFormula } from "../../common/view/speciesStyles.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { ICEProblem } from "../model/ICEProblem.js";

export function describeProblem(problem: ICEProblem): string {
  const a11y = StringManager.getInstance().getICETableA11yStrings();
  const strings = StringManager.getInstance().getICETableStrings();
  const common = StringManager.getInstance().getCommonStrings();
  const temperature = significant(
    problem.temperature,
    ICE_TABLE_SCREEN_SUMMARY_CONTENT_SETTINGS.TEMPERATURE_SIGNIFICANT_DIGITS,
  );
  const given =
    problem.mode === "findEquilibrium"
      ? StringUtils.fillIn(strings.givenKPatternStringProperty.value, {
          k: common.kcSymbols.kStringProperty.value,
          value: scientific(problem.k, ICE_TABLE_SCREEN_SUMMARY_CONTENT_SETTINGS.K_SCIENTIFIC_DIGITS),
          temperature,
        })
      : StringUtils.fillIn(strings.givenEquilibriumPatternStringProperty.value, {
          formula: plainFormula(problem.reaction.species[problem.givenIndex ?? 0]?.formula ?? ""),
          value: significant(problem.givenValue ?? 0, ICE_TABLE_SCREEN_SUMMARY_CONTENT_SETTINGS.GIVEN_DIGITS),
          temperature,
        });
  const initial = problem.reaction.species
    .map((species, i) =>
      StringUtils.fillIn(a11y.concentrationPatternStringProperty.value, {
        name: speciesName(species.id).value,
        value: significant(problem.initial[i] ?? 0, ICE_TABLE_SCREEN_SUMMARY_CONTENT_SETTINGS.GIVEN_DIGITS),
      }),
    )
    .join(", ");
  const task =
    problem.mode === "findEquilibrium" ? strings.taskFindEquilibriumStringProperty : strings.taskFindKStringProperty;
  return markupToSpeech(
    StringUtils.fillIn(a11y.currentDetailsPatternStringProperty.value, {
      reaction: common.reactionNames[`${problem.reaction.id}StringProperty`].value,
      given,
      initial,
      task: task.value,
    }),
  );
}
