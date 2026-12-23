/**
 * ICETableScreenSummaryContent.ts
 *
 * Screen summary for the ICE Table screen. The current-details paragraph names the reaction, what
 * the problem gives, the initial concentrations and the task, and follows each new problem.
 */

import { DerivedProperty } from "scenerystack/axon";
import { localeProperty } from "scenerystack/joist";
import { ScreenSummaryContent } from "scenerystack/sim";
import { StringManager } from "../../i18n/StringManager.js";
import type { ICETableModel } from "../model/ICETableModel.js";
import { describeProblem } from "./describeProblem.js";

export class ICETableScreenSummaryContent extends ScreenSummaryContent {
  public constructor(model: ICETableModel) {
    const a11y = StringManager.getInstance().getICETableA11yStrings();

    // Lives as long as the screen, which is never disposed.
    const currentDetailsProperty = new DerivedProperty([model.problemProperty, localeProperty], (problem) =>
      describeProblem(problem),
    );

    super({
      playAreaContent: a11y.screenSummary.playAreaStringProperty,
      controlAreaContent: a11y.screenSummary.controlAreaStringProperty,
      currentDetailsContent: currentDetailsProperty,
      interactionHintContent: a11y.screenSummary.interactionHintStringProperty,
    });
  }
}
