import { describe, expect, it } from "vitest";
import { previewOf } from "./preview.js";

describe("previewOf", () => {
  it("collapses line breaks and extra spaces", () => {
    expect(previewOf("Hello\n\n  there   friend ")).toBe("Hello there friend");
  });

  it("leaves short messages alone", () => {
    expect(previewOf("Short")).toBe("Short");
  });

  it("cuts long messages with an ellipsis, within the limit", () => {
    const result = previewOf("a".repeat(500), 140);
    expect(result.length).toBe(140);
    expect(result.endsWith("…")).toBe(true);
  });
});
