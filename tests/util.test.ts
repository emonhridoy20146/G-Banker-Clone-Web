import { describe, expect, it } from "vitest";
import { formatDate, formatMoney, sumMoney } from "@/lib/format";
import { getPath, isBlank, setPath, toNumber } from "@/lib/util";

describe("getPath / setPath", () => {
  it("reads nested keys and stops at missing parents", () => {
    expect(getPath({ a: { b: { c: 1 } } }, "a.b.c")).toBe(1);
    expect(getPath({ a: null }, "a.b")).toBeUndefined();
  });

  it("sets nested keys without touching the original", () => {
    const original = { presentAddress: { zipCode: "1200" }, name: "A" };
    const next = setPath(original, "presentAddress.districtId", 5);
    expect(next).toEqual({ presentAddress: { zipCode: "1200", districtId: 5 }, name: "A" });
    expect(original.presentAddress).toEqual({ zipCode: "1200" });
  });
});

describe("numbers", () => {
  it("parses money strings with thousands separators", () => {
    expect(toNumber("1,250.50")).toBe(1250.5);
    expect(toNumber("abc")).toBe(0);
    expect(toNumber(undefined)).toBe(0);
  });

  it("adds money without float drift", () => {
    expect(sumMoney(["0.1", "0.2", 0.3])).toBe(0.6);
  });

  it("formats money with two decimals", () => {
    expect(formatMoney("1234.5")).toBe("1,234.50");
    expect(formatMoney("")).toBe("");
  });

  it("treats empty values as blank", () => {
    expect([undefined, null, "", []].every(isBlank)).toBe(true);
    expect(isBlank(0)).toBe(false);
  });
});

describe("dates", () => {
  it("shows ISO dates the way the reference does", () => {
    expect(formatDate("2026-12-17")).toBe("17-Dec-2026");
  });
});
