import { ICE_TABLE_NODE_SETTINGS } from "../../EquilibriumLabConstants.js";
/**
 * ICETableNode.ts
 *
 * The ICE table: a column per species and three rows. I gives the initial concentrations; C holds a
 * picker per species for its change in multiples of x; E is written out as "I + Cx" and, once x is
 * entered, evaluated. In "find K" problems the given equilibrium concentration is shown in its E
 * cell. The I and E cells are also described as text for screen readers. Rebuilt with each new problem.
 */

import { DerivedProperty, Multilink, type TReadOnlyProperty } from "scenerystack/axon";
import { StringUtils } from "scenerystack/phetcommon";
import { HBox, Line, Node, RichText, type TColor, Text, VBox } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { NumberPicker } from "scenerystack/sun";
import { disposeChildren } from "../../common/view/disposeChildren.js";
import { fixed, scientific, significant } from "../../common/view/formatValues.js";
import { markupToSpeech } from "../../common/view/markupToSpeech.js";
import { speciesName } from "../../common/view/reactionChoices.js";
import EquilibriumLabColors from "../../EquilibriumLabColors.js";
import { FONT_SIZE } from "../../EquilibriumLabConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { ICETableModel } from "../model/ICETableModel.js";

/** Width of the row-label column and of each species column (px). */
const LABEL_WIDTH: number = ICE_TABLE_NODE_SETTINGS.LABEL_WIDTH;
const ROW_HEIGHT: number = ICE_TABLE_NODE_SETTINGS.ROW_HEIGHT;

/** "0.100 − 2x", "2x", "0.0400". */
function changeExpression(initial: number, coefficient: number): string {
  const c0 = initial === 0 ? "" : significant(initial, ICE_TABLE_NODE_SETTINGS.C0_DIGITS);
  if (coefficient === 0) {
    return c0 || "0";
  }
  const magnitude = Math.abs(coefficient) === 1 ? "x" : `${Math.abs(coefficient)}x`;
  if (!c0) {
    return coefficient < 0 ? `−${magnitude}` : magnitude;
  }
  return `${c0} ${coefficient < 0 ? "−" : "+"} ${magnitude}`;
}

/**
 * The evaluated E cell: the given concentration (in "find K" problems), or I + Cx once x is entered,
 * flagged when negative (a concentration cannot be).
 */
function evaluateCell(
  initial: number,
  coefficient: number,
  x: number | null,
  given: number | null,
): { text: string; fill: TColor } {
  if (given !== null) {
    return {
      text: `= ${significant(given, ICE_TABLE_NODE_SETTINGS.EVALUATE_CELL_DIGITS)}`,
      fill: EquilibriumLabColors.kMarkerColorProperty,
    };
  }
  if (x === null) {
    return { text: "", fill: EquilibriumLabColors.mutedTextColorProperty };
  }
  const value = initial + coefficient * x;
  return {
    text: `= ${scientific(value, ICE_TABLE_NODE_SETTINGS.EVALUATE_CELL_DIGITS)}`,
    fill: value < 0 ? EquilibriumLabColors.poorColorProperty : EquilibriumLabColors.mutedTextColorProperty,
  };
}

export class ICETableNode extends Node {
  private readonly model: ICETableModel;
  private readonly rebuild: () => void;
  private owned: { dispose: () => void }[] = [];

  public constructor(model: ICETableModel, width: number) {
    super();
    this.model = model;
    const strings = StringManager.getInstance().getICETableStrings();
    const a11y = StringManager.getInstance().getICETableA11yStrings();
    const font = new PhetFont(FONT_SIZE.readout);
    const smallFont = new PhetFont(FONT_SIZE.small);
    const text = (value: string | TReadOnlyProperty<string>, maxWidth: number, bold = false) =>
      new RichText(value, {
        font: bold ? new PhetFont({ size: FONT_SIZE.readout, weight: "bold" }) : font,
        fill: EquilibriumLabColors.textColorProperty,
        maxWidth,
      });

    this.rebuild = () => {
      // Multilinks and accessible-name DerivedProperties first — disposeChildren would otherwise
      // tear down RichTexts/NumberPickers they still paint into (and NumberPicker must not be
      // disposed twice: it is a child, so it is not tracked in `owned`).
      for (const item of this.owned) {
        item.dispose();
      }
      this.owned = [];
      disposeChildren(this);
      const problem = model.problem;
      const rows = model.speciesRows;
      const count = rows.length;
      const columnWidth = (width - LABEL_WIDTH) / count;
      const columnX = (i: number) => LABEL_WIDTH + (i + 0.5) * columnWidth;
      const rowY = (row: number) => (row + 0.5) * ROW_HEIGHT;
      const children: Node[] = [];

      // Row labels.
      const rowLabels: [TReadOnlyProperty<string>, TReadOnlyProperty<string>][] = [
        [strings.rowInitialStringProperty, strings.rowInitialNameStringProperty],
        [strings.rowChangeStringProperty, strings.rowChangeNameStringProperty],
        [strings.rowEquilibriumStringProperty, strings.rowEquilibriumNameStringProperty],
      ];
      rowLabels.forEach(([letter, name], row) => {
        const label = new HBox({
          spacing: ICE_TABLE_NODE_SETTINGS.LABEL_SPACING,
          children: [
            text(letter, ICE_TABLE_NODE_SETTINGS.LABEL_MAX_WIDTH, true),
            new Text(name, {
              font: smallFont,
              fill: EquilibriumLabColors.mutedTextColorProperty,
              maxWidth: LABEL_WIDTH - ICE_TABLE_NODE_SETTINGS.LABEL_MAX_WIDTH_OFFSET,
            }),
          ],
        });
        label.left = 0;
        label.centerY = rowY(row + 1);
        children.push(label);
      });

      // Grid lines.
      for (let row = 1; row <= 3; row++) {
        children.push(
          new Line(0, row * ROW_HEIGHT, width, row * ROW_HEIGHT, {
            stroke: EquilibriumLabColors.chartGridColorProperty,
          }),
        );
      }
      children.push(
        new Line(LABEL_WIDTH - 8, 0, LABEL_WIDTH - 8, 4 * ROW_HEIGHT, {
          stroke: EquilibriumLabColors.chartGridColorProperty,
        }),
      );

      rows.forEach(({ species, initial: initialConcentration, coefficientProperty }, i) => {
        // Header and initial row.
        const header = text(`[${species.formula}]`, columnWidth - 8, true);
        header.centerX = columnX(i);
        header.centerY = rowY(0);
        const initialText = significant(initialConcentration, ICE_TABLE_NODE_SETTINGS.INITIAL_DIGITS);
        const initial = text(initialText, columnWidth - 8);
        const initialDescriptionProperty = new DerivedProperty(
          [a11y.initialCellPatternStringProperty, speciesName(species.id)],
          (pattern, name) => StringUtils.fillIn(pattern, { name, value: initialText }),
        );
        this.owned.push(initialDescriptionProperty);
        initial.accessibleParagraph = initialDescriptionProperty;
        initial.centerX = columnX(i);
        initial.centerY = rowY(1);

        // Change row: picker × x.
        const pickerNameProperty = new DerivedProperty(
          [a11y.changePickerPatternStringProperty, speciesName(species.id)],
          (pattern, name) => StringUtils.fillIn(pattern, { name }),
        );
        this.owned.push(pickerNameProperty);
        const picker = new NumberPicker(coefficientProperty, coefficientProperty.rangeProperty, {
          font: new PhetFont(FONT_SIZE.readout),
          color: EquilibriumLabColors.accentColorProperty,
          backgroundStroke: EquilibriumLabColors.panelBorderColorProperty,
          xMargin: ICE_TABLE_NODE_SETTINGS.PICKER_X_MARGIN,
          yMargin: 1,
          formatValue: (n: number) => (n > 0 ? `+${n}` : fixed(n, 0)),
          accessibleName: pickerNameProperty,
        });
        const change = new HBox({
          spacing: ICE_TABLE_NODE_SETTINGS.CHANGE_SPACING,
          children: [picker, text("x", ICE_TABLE_NODE_SETTINGS.X_TEXT_MAX_WIDTH)],
        });
        change.centerX = columnX(i);
        change.centerY = rowY(2);

        // Equilibrium row.
        const expression = text("", columnWidth - 8);
        const value = new RichText("", {
          font: smallFont,
          fill: EquilibriumLabColors.mutedTextColorProperty,
          maxWidth: columnWidth - ICE_TABLE_NODE_SETTINGS.VALUE_MAX_WIDTH_OFFSET,
        });
        const cell = new VBox({ spacing: 1, children: [expression, value] });
        const multilink = Multilink.multilink(
          [
            coefficientProperty,
            model.xEntryProperty,
            a11y.equilibriumCellPatternStringProperty,
            speciesName(species.id),
          ],
          (c, x, pattern, name) => {
            expression.string = changeExpression(initialConcentration, c);
            const evaluated = evaluateCell(
              initialConcentration,
              c,
              x,
              problem.givenIndex === i ? problem.givenValue : null,
            );
            value.string = evaluated.text;
            value.fill = evaluated.fill;
            cell.accessibleParagraph = markupToSpeech(
              StringUtils.fillIn(pattern, { name, cell: `${expression.string} ${evaluated.text}`.trim() }),
            );
            cell.centerX = columnX(i);
            cell.centerY = rowY(ICE_TABLE_NODE_SETTINGS.MULTILINK_CENTER_Y);
          },
        );
        this.owned.push(multilink);

        children.push(header, initial, change, cell);
      });
      this.children = children;
    };
    model.changeRowRebuiltEmitter.addListener(this.rebuild);
    this.rebuild();
  }

  public override dispose(): void {
    this.model.changeRowRebuiltEmitter.removeListener(this.rebuild);
    // Same order as rebuild(): Multilinks and DerivedProperties, then the children they paint
    // into (the NumberPickers link to the model's coefficient Properties).
    for (const item of this.owned) {
      item.dispose();
    }
    this.owned = [];
    disposeChildren(this);
    super.dispose();
  }
}
