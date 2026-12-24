"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ApiTable } from "@/components/crud/ApiTable";
import { Autocomplete } from "@/components/ui/Autocomplete";
import { Alert, PageFrame } from "@/components/ui/PageFrame";
import { c, dateRange, f, opt } from "@/config/helpers";
import type { ColumnDef } from "@/config/types";
import { api, errorMessage } from "@/lib/api";
import { useCanWrite } from "@/lib/auth";
import type { Option } from "@/lib/options";
import { formatMoney, sumMoney } from "@/lib/format";
import type { Row } from "@/lib/util";

type Notice = { kind: "success" | "danger"; text: string } | null;

/** One SMS holds 160 GSM characters, or 70 when the text has Bangla or other Unicode letters. */
const GSM_LIMIT = 160;
const UNICODE_LIMIT = 70;
const LAST_ASCII = 127;
const hasUnicode = (text: string) => [...text].some((ch) => (ch.codePointAt(0) ?? 0) > LAST_ASCII);
const MESSAGE_ROWS = 5;
const BULK_PAGE_SIZE = 500;
const SUMMARY_PAGE_SIZE = 25;
/** Bill No … Rate: the cells before Amount in the billing grid. */
const BILL_TOTAL_SPAN = 6;

export function smsCount(text: string): number {
  if (!text) return 0;
  return Math.ceil(text.length / (hasUnicode(text) ? UNICODE_LIMIT : GSM_LIMIT));
}

/** Send SMS: one member (or a typed mobile number) and a message. */
export function SendSmsPage() {
  const canWrite = useCanWrite("/sms/send");
  const [member, setMember] = useState<Option | null>(null);
  const [mobileNo, setMobileNo] = useState("");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [sending, setSending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if ((!member && !mobileNo) || !message) {
      setNotice({ kind: "danger", text: "Choose a member or type a mobile number, and write the message." });
      return;
    }
    setSending(true);
    setNotice(null);
    try {
      await api.post("sms/send", { memberId: member?.value ?? undefined, mobileNo: member ? undefined : mobileNo, message });
      setNotice({ kind: "success", text: "SMS sent." });
      setMessage("");
    } catch (err) {
      setNotice({ kind: "danger", text: errorMessage(err) });
    } finally {
      setSending(false);
    }
  };

  return (
    <PageFrame title="Send SMS" crumbs={["Sms", "Send"]}>
      {notice && <Alert kind={notice.kind}>{notice.text}</Alert>}
      <form onSubmit={submit} noValidate className="narrow-form">
        <div className="form-group">
          <label htmlFor="sms-member">Receiver (member)</label>
          <Autocomplete id="sms-member" source="members/search" value={member?.value ?? null} label={member?.label} placeholder="Type member code or name" onSelect={setMember} />
        </div>
        <div className="form-group">
          <label htmlFor="sms-mobile">or Mobile Number</label>
          <input id="sms-mobile" className="form-control" inputMode="tel" disabled={!!member} value={mobileNo} onChange={(e) => setMobileNo(e.target.value)} />
        </div>
        <div className="form-group">
          <label htmlFor="sms-text">Message</label>
          <textarea id="sms-text" className="form-control" rows={MESSAGE_ROWS} value={message} onChange={(e) => setMessage(e.target.value)} />
          <span className="help-block">
            {message.length} characters, {smsCount(message)} SMS
          </span>
        </div>
        {canWrite && (
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={sending}>
              {sending ? "Sending…" : "Send SMS"}
            </button>
          </div>
        )}
      </form>
    </PageFrame>
  );
}

/** Send SMS(Bulk): filter the queue, then Send SMS sends every listed message that is not sent yet. */
export function BulkSmsPage() {
  const canWrite = useCanWrite("/sms/bulk");
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState<Notice>(null);
  const [sending, setSending] = useState(false);

  const send = async () => {
    if (!window.confirm("Send all queued messages that have not been sent?")) return;
    setSending(true);
    setNotice(null);
    try {
      await api.post("sms/queue/send", {});
      setNotice({ kind: "success", text: "Messages queued for sending." });
      setReloadKey((k) => k + 1);
    } catch (err) {
      setNotice({ kind: "danger", text: errorMessage(err) });
    } finally {
      setSending(false);
    }
  };

  const columns: ColumnDef[] = [
    c("message", "Message Details"),
    c("member.code", "Member Code"),
    c("mobileNo", "Mobile Number"),
    c("messageLength", "Message Length", "text", { render: (r: Row) => String(r.messageLength ?? String(r.message ?? "").length) }),
    c("smsCount", "SMS Count(s)", "text", { render: (r: Row) => String(r.smsCount ?? smsCount(String(r.message ?? ""))) }),
  ];

  return (
    <PageFrame title="SMS Bulk List" crumbs={["SmsBulk", "Index"]}>
      {notice && <Alert kind={notice.kind}>{notice.text}</Alert>}
      <ApiTable
        path="sms/queue"
        columns={columns}
        pageSize={BULK_PAGE_SIZE}
        reloadKey={reloadKey}
        search={{ label: "Search Key", placeholder: "keywords" }}
        filters={[
          f.select("officeIds", "Office", "offices", { emptyLabel: "Nothing selected" }),
          ...dateRange(),
          f.radio("filterType", "Filter Type", [opt("all", "All"), opt("not_send", "Not Send"), opt("success", "Success"), opt("greetings", "Greetings(Configured)")], {
            default: "not_send",
          }),
        ]}
        filterButtons={
          canWrite && (
            <button type="button" className="btn btn-danger" disabled={sending} onClick={send}>
              {sending ? "Sending…" : "Send SMS"}
            </button>
          )
        }
      />
    </PageFrame>
  );
}

/** SMS Report: two cards linking to the summary and billing views. */
export function SmsReportPage() {
  return (
    <PageFrame title="SMS Report" crumbs={["Sms", "Report"]}>
      <div className="card-row">
        <Link href="/sms/report/summary" className="info-card">
          <strong>SMS Summary</strong>
          <span>A sms summary about to view day wise</span>
        </Link>
        <Link href="/sms/report/billing" className="info-card">
          <strong>SMS Billing</strong>
          <span>Manage bill no wise sms billing</span>
        </Link>
      </div>
    </PageFrame>
  );
}

/** Sent Log SMS Summary: day-wise sent counts. */
export function SmsSummaryPage() {
  return (
    <PageFrame title="Sent Log SMS Summary" crumbs={["SmsReport", "Summary"]}>
      <ApiTable
        path="sms/summary"
        pageSize={SUMMARY_PAGE_SIZE}
        columns={[c("sentOn", "Sent On", "date"), c("smsCount", "SMS Count")]}
        filters={[f.select("officeIds", "Office", "offices", { emptyLabel: "Nothing selected" }), ...dateRange()]}
      />
    </PageFrame>
  );
}

/** SMS Billing: one bill per calendar month from the sent-SMS log (rate from the `sms.rate` setting). */
export function SmsBillingPage() {
  return (
    <PageFrame title="SMS Billing" crumbs={["SmsReport", "Billing"]}>
      <ApiTable
        path="sms/billing"
        pageSize={SUMMARY_PAGE_SIZE}
        columns={[
          c("billNo", "Bill No"),
          c("billDate", "Bill Date", "date"),
          c("fromDate", "From", "date"),
          c("toDate", "To", "date"),
          c("smsCount", "SMS Count"),
          c("rate", "Rate", "money"),
          c("amount", "Amount", "money"),
          c("status", "Status"),
        ]}
        filters={[f.select("officeIds", "Office", "offices", { emptyLabel: "Nothing selected" }), ...dateRange()]}
        footer={(rows) => (
          <tr>
            <th colSpan={BILL_TOTAL_SPAN}>Total</th>
            <th className="num">{formatMoney(sumMoney(rows.map((r) => r.amount)))}</th>
            <th />
          </tr>
        )}
      />
    </PageFrame>
  );
}
