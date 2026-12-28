import { describe, expect, it } from "vitest";
import { cleanVoucherLines, voucherProblem } from "@/components/pages/accounts/VoucherLines";
import { smsCount } from "@/components/pages/sms/SmsPages";
import { splitPayment } from "@/config/modules/txShared";

describe("voucher lines", () => {
  it("needs two lines with equal debit and credit", () => {
    expect(voucherProblem({ lines: [] })).toMatch(/at least one debit/);
    expect(voucherProblem({ lines: [{ accountId: 1, debit: "100", credit: 0 }, { accountId: 2, debit: 0, credit: "90" }] })).toMatch(/must be equal/);
    expect(voucherProblem({ lines: [{ accountId: 1, debit: "100", credit: 0 }, { accountId: 2, debit: 0, credit: "100.00" }] })).toBeNull();
  });

  it("sends numbers and drops the display-only account object", () => {
    const body = cleanVoucherLines({ lines: [{ accountId: 3, account: { code: "1101" }, debit: "1,000", credit: 0, narration: "" }] });
    expect(body.lines).toEqual([{ accountId: 3, debit: 1000, credit: 0, narration: undefined }]);
  });
});

describe("sms count", () => {
  it("uses 160 characters per SMS, 70 for Bangla", () => {
    expect(smsCount("")).toBe(0);
    expect(smsCount("a".repeat(160))).toBe(1);
    expect(smsCount("a".repeat(161))).toBe(2);
    expect(smsCount("আ".repeat(71))).toBe(2);
  });
});

describe("loan payment preview", () => {
  it("pays the service charge due first", () => {
    expect(splitPayment({ totalPaid: "500", info: { dueSc: "120" } })).toEqual({ sc: 120, loan: 380 });
    expect(splitPayment({ totalPaid: "50", info: { dueSc: "120" } })).toEqual({ sc: 50, loan: 0 });
  });
});
