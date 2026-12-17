import { describe, expect, it } from "vitest";
import { defaultValues, toBody, validate } from "@/components/crud/FormSections";
import { f } from "@/config/helpers";
import type { Me } from "@/lib/auth";

const me = {
  office: { id: 7, code: "0001", name: "Demo Branch" },
  businessDay: { transactionDate: "2026-12-17", weekday: "Thursday", lastDayEnd: null, status: "open" },
} as unknown as Me;

const fields = [
  f.select("officeId", "Office", "offices", { default: "currentOffice", required: true }),
  f.date("trxDate", "Date", { default: "businessDate" }),
  f.text("name", "Name", { required: true }),
  f.text("note", "Note", { transient: true }),
  f.text("code", "Code", { readOnly: true }),
  f.select("bankAccountId", "Bank", "acc-charts", { required: true, visibleWhen: (v) => v.transType === "bank" }),
  f.text("presentAddress.details", "Address"),
];

describe("form engine", () => {
  it("fills session defaults", () => {
    expect(defaultValues(fields, me)).toEqual({ officeId: 7, trxDate: "2026-12-17" });
  });

  it("requires only visible, writable fields", () => {
    expect(validate(fields, { officeId: 7 }, false)).toEqual({ name: "Name is required" });
    expect(validate(fields, { officeId: 7, name: "x", transType: "bank" }, false)).toEqual({ bankAccountId: "Bank is required" });
  });

  it("builds the body from writable fields, nested keys kept, blanks as null", () => {
    const body = toBody(fields, { officeId: 7, name: "A", note: "skip", code: "skip", trxDate: "", presentAddress: { details: "Dhaka" } }, false);
    expect(body).toEqual({ officeId: 7, trxDate: null, name: "A", presentAddress: { details: "Dhaka" } });
  });
});
