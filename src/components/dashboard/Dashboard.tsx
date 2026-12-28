"use client";

import { Alert } from "@/components/ui/PageFrame";
import { formatMoney } from "@/lib/format";
import { useData } from "@/lib/useApi";
import { toNumber } from "@/lib/util";
import { BarChart, PieChart, type Series } from "./Charts";

interface DashboardData {
  repayment: { recoverable: string; collections: string; overdue: string };
  profitLoss: { income: string; expenditure: string; profitLoss: string };
  progress: { admission: number; disburse: string; dropout: number };
  members: { activeMembers: number; borrowers: number; waitingForLoan: number };
  yearly: { year: number; disbursement: string; loanRepaid: string; badLoan: string; overDue: string; savings: string }[];
  ratio: { borrowers: number; dormantMembers: number };
  overdueClassification: { sl: number; range: string; borrowers: number }[];
  repaymentClassification: { sl: number; title: string; value: string }[];
}

const YEAR_SERIES: Series[] = [
  { key: "disbursement", label: "Disbursement", color: "#4285f4" },
  { key: "loanRepaid", label: "Loan Repaid", color: "#db4437" },
  { key: "badLoan", label: "Bad Loan", color: "#f4b400" },
  { key: "overDue", label: "Over Due", color: "#0f9d58" },
  { key: "savings", label: "Savings", color: "#ab47bc" },
];

/** Amounts on the cards are shown in lakh (100K), as the card titles say. */
const lakh = (v: unknown) => formatMoney(toNumber(v) / 100000);

function StatCard({ tone, caption, values }: { tone: string; caption: string; values: [string, string | number][] }) {
  return (
    <div className={`stat-card stat-${tone}`}>
      <div className="values">
        {values.map(([label, value]) => (
          <div key={label}>
            <span>{value}</span>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <div className="caption">{caption}</div>
    </div>
  );
}

export function Dashboard() {
  const { data, error, loading } = useData<DashboardData>("dashboard");
  if (error) return <Alert kind="danger">{error.message}</Alert>;
  if (!data) return <p className="spinner-note">{loading ? "Loading…" : ""}</p>;

  return (
    <>
      <div className="stat-row">
        <StatCard
          tone="blue"
          caption="Current Month Repayment Status(100K)"
          values={[
            ["Recoverable", lakh(data.repayment.recoverable)],
            ["Collections", lakh(data.repayment.collections)],
            ["Overdue", lakh(data.repayment.overdue)],
          ]}
        />
        <StatCard
          tone="green"
          caption="Profit/Loss(100K)"
          values={[
            ["Income", lakh(data.profitLoss.income)],
            ["Expenditure", lakh(data.profitLoss.expenditure)],
            ["Profit/Loss", lakh(data.profitLoss.profitLoss)],
          ]}
        />
        <StatCard
          tone="orange"
          caption="Current Month Progress"
          values={[
            ["Admission", data.progress.admission],
            ["Disburse", toNumber(data.progress.disburse).toLocaleString("en-US")],
            ["Dropout", data.progress.dropout],
          ]}
        />
        <StatCard
          tone="red"
          caption="Member Statistics"
          values={[
            ["Active Members", data.members.activeMembers],
            ["Borrowers", data.members.borrowers],
            ["Waiting for Loan", data.members.waitingForLoan],
          ]}
        />
      </div>

      <div className="dash-row">
        <section className="panel">
          <div className="panel-heading">Year wise Disbursement, Repayment &amp; Savings</div>
          <div className="panel-body">
            <BarChart data={data.yearly} series={YEAR_SERIES} xKey="year" xLabel="Year" />
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">Member, Borrower &amp; Dorment Ratio</div>
          <div className="panel-body">
            <PieChart
              slices={[
                { label: "Borrowers", value: data.ratio.borrowers, color: "#3366cc" },
                { label: "Dorment Members", value: data.ratio.dormantMembers, color: "#dc3912" },
              ]}
            />
          </div>
        </section>
      </div>

      <div className="dash-row">
        <section className="panel">
          <div className="panel-heading">Overdue Classification (Arear Aging)</div>
          <div className="panel-body">
            <table className="table table-striped">
              <thead>
                <tr>
                  <th>SL</th>
                  <th>Overdue Range</th>
                  <th>Borrowers</th>
                </tr>
              </thead>
              <tbody>
                {data.overdueClassification.map((r) => (
                  <tr key={r.sl}>
                    <td>{r.sl}</td>
                    <td>{r.range}</td>
                    <td>{r.borrowers}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">Repayment Classification</div>
          <div className="panel-body">
            <table className="table table-striped">
              <thead>
                <tr>
                  <th>SL</th>
                  <th>Tittle</th>
                  <th>Value</th>
                </tr>
              </thead>
              <tbody>
                {data.repaymentClassification.map((r) => (
                  <tr key={r.sl}>
                    <td>{r.sl}</td>
                    <td>{r.title}</td>
                    <td>{r.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
