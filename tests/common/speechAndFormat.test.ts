/**
 * speechAndFormat.test.ts
 *
 * Number formats, and the text screen readers get from RichText markup.
 */

import { describe, expect, it } from "vitest";
import { fixed, scientific, scientificFromLn, signed, significant } from "../../src/common/view/formatValues.js";
import { markupToSpeech } from "../../src/common/view/markupToSpeech.js";

describe("formatValues", () => {
  it.each([
    [0, "0"],
    [0.0138, "0.0138"],
    [57.24, "57.2"],
    [1450, "1450"],
    [9.999, "10.0"],
    [0.09996, "0.100"],
    [99.96, "100"],
    [-9.999, "−10.0"],
    [Number.POSITIVE_INFINITY, "∞"],
  ])("significant(%d) is %s", (value, text) => {
    expect(significant(value, 3)).toBe(text);
  });

  it("uses scientific notation outside 0.01 to 10000", () => {
    expect(scientific(0.00576)).toBe("5.76 × 10<sup>−3</sup>");
    expect(scientific(0.009999)).toBe("1.00 × 10<sup>−2</sup>");
    expect(scientific(123456)).toBe("1.23 × 10<sup>5</sup>");
    expect(scientific(Number.NaN)).toBe("—");
    expect(scientificFromLn(Number.NEGATIVE_INFINITY)).toBe("0");
    expect(scientificFromLn(1000 * Math.LN10)).toBe("1.00 × 10<sup>1000</sup>");
  });

  it("writes true minus signs and no negative zero", () => {
    expect(fixed(-0.001, 2)).toBe("0.00");
    expect(signed(-1.456, 2)).toBe("−1.46");
    expect(signed(1.456, 2)).toBe("+1.46");
  });
});

describe("markupToSpeech", () => {
  it("keeps exponents and charges, and drops other markup", () => {
    expect(markupToSpeech("K<sub>c</sub> = 5.76 × 10<sup>−3</sup>")).toBe("Kc = 5.76 × 10⁻³");
    expect(markupToSpeech("[Fe<sup>3+</sup>]")).toBe("[Fe³⁺]");
    expect(markupToSpeech("Q &lt; K")).toBe("Q < K");
  });
});
