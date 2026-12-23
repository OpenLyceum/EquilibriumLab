/**
 * ICESpeech.test.ts
 *
 * Everything needed to solve an ICE problem is in the accessible text: the givens, the initial
 * row, the equilibrium cells and the values entered.
 */

import { Property } from "scenerystack/axon";
import { Range } from "scenerystack/dot";
import type { Node } from "scenerystack/scenery";
import type { KeypadDialog } from "scenerystack/sim";
import { describe, expect, it } from "vitest";
import { ICETableModel } from "../../src/ice-table/model/ICETableModel.js";
import { describeProblem } from "../../src/ice-table/view/describeProblem.js";
import { ICETableNode } from "../../src/ice-table/view/ICETableNode.js";
import { NumberEntryNode } from "../../src/ice-table/view/NumberEntryNode.js";

/** Accessible paragraphs in the node's subtree. */
function paragraphs(node: Node): string[] {
  const own = node.accessibleParagraph;
  return [...(own ? [own] : []), ...node.children.flatMap(paragraphs)];
}

describe("ICE table speech", () => {
  it("describes the givens and every initial concentration", () => {
    const model = new ICETableModel();
    const text = describeProblem(model.problem);
    expect(text).toMatch(/Kc = 5\.\d\d × 10⁻³ at 298 K\. Initial concentrations: dinitrogen tetroxide 0\.0\d+ M, /);
    expect(text).toMatch(/nitrogen dioxide [\d.]+ M\. Write the change row/);
    expect(text).not.toContain("<");
  });

  it("describes the initial and equilibrium cells and follows the entries", () => {
    const model = new ICETableModel();
    const table = new ICETableNode(model, 600);
    expect(paragraphs(table)).toHaveLength(4);
    model.showSolution();
    const text = paragraphs(table);
    expect(text[0]).toMatch(/^Initial concentration of dinitrogen tetroxide: 0\.0\d+ M$/);
    expect(text[1]).toMatch(/^Equilibrium concentration of dinitrogen tetroxide, in M: 0\.0\d+ − x = \d/);
    table.dispose();
  });

  it("names an entry with its current value", () => {
    const valueProperty = new Property<number | null>(null);
    const entry = new NumberEntryNode(
      valueProperty,
      () => new Range(-10, 10),
      {} as unknown as KeypadDialog,
      new Property("Enter x"),
      120,
    );
    expect(entry.accessibleName).toBe("Enter x: not entered yet");
    valueProperty.value = 0.00176;
    expect(entry.accessibleName).toBe("Enter x: 1.76 × 10⁻³");
    entry.dispose();
  });
});
