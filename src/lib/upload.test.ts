import { describe, expect, it } from "vitest";
import { MAX_UPLOAD_BYTES, validateUploadFile } from "./upload";

describe("validateUploadFile", () => {
  it("accepts a normal csv", () => {
    expect(validateUploadFile({ name: "tradebook-FO.csv", size: 1000 })).toBeNull();
    expect(validateUploadFile({ name: "TRADEBOOK.CSV", size: MAX_UPLOAD_BYTES })).toBeNull();
  });
  it("rejects non-csv, empty and oversized files", () => {
    expect(validateUploadFile({ name: "pnl.xlsx", size: 1000 })).toBe("not_csv");
    expect(validateUploadFile({ name: "a.csv", size: 0 })).toBe("empty_file");
    expect(validateUploadFile({ name: "a.csv", size: MAX_UPLOAD_BYTES + 1 })).toBe("too_big");
  });
});
