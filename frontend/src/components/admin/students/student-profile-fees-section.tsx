"use client";

import { useEffect, useMemo, useState } from "react";
import { Bell, Loader2, Plus, Receipt } from "lucide-react";

import {
  FeeDueStatusBadge,
  Money,
} from "@/components/admin/fees/fee-ui";
import { AuthField, AuthSelect } from "@/components/auth-field";
import {
  useCreateFeeAlertMutation,
  useCreateFeeCollectionMutation,
  useCreateFeeDueMutation,
  useUpdateFeeDueMutation,
} from "@/hooks/mutations/use-fees-mutations";
import {
  useFeeDueQuery,
  useFeeDuesQuery,
  useFeeHeadsQuery,
  useFeeStatementQuery,
} from "@/hooks/queries/use-fees-queries";
import { formatPaise, rupeesInputToPaise } from "@/lib/money";
import type { FeeDueDetail, StudentFeeDue } from "@/types/fees";

const PAYMENT_MODES = [
  { value: "cash", label: "Cash" },
  { value: "cheque", label: "Cheque" },
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "upi_offline", label: "UPI (offline)" },
  { value: "other", label: "Other" },
];

function studentDisplayName(student: {
  firstName: string;
  lastName: string;
}) {
  return `${student.firstName} ${student.lastName}`.trim();
}

export function StudentProfileFeesSection({ studentId }: { studentId: string }) {
  const statement = useFeeStatementQuery(studentId);
  const dues = useFeeDuesQuery({ page: 1, limit: 50, studentId });
  const [createDueOpen, setCreateDueOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [sendSms, setSendSms] = useState(true);
  const sendAlert = useCreateFeeAlertMutation();

  const summary = statement.data?.summary;
  const student = statement.data?.student;
  const canRemind = (summary?.outstandingPaise ?? 0) > 0 && student;

  async function sendDueReminder() {
    if (!student || !summary || summary.outstandingPaise <= 0) return;
    const name = studentDisplayName(student);
    try {
      await sendAlert.mutateAsync({
        studentId,
        alertType: "due_reminder",
        severity: "warning",
        title: `Fee due — ${name}`,
        message: `Fees of ${formatPaise(summary.outstandingPaise)} are outstanding for ${name}${student.className ? ` (${student.className}${student.section ? ` · ${student.section}` : ""})` : ""}. Please pay at the school office.`,
        sendSms,
      });
      window.alert("Due reminder sent to the student portal" + (sendSms ? " (SMS queued if configured)." : "."));
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Could not send reminder");
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-gray-100 bg-[#F8FAFC]/80 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-[family-name:var(--font-heading)] text-sm font-bold uppercase tracking-wide text-[#0F2544]">
          Fees
        </h4>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCreateDueOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2544]"
          >
            <Plus className="h-3.5 w-3.5" />
            New due
          </button>
          <button
            type="button"
            onClick={() => setPayOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#0F2544] px-3 py-1.5 text-xs font-semibold text-white"
          >
            <Receipt className="h-3.5 w-3.5" />
            Record payment
          </button>
        </div>
      </div>

      {statement.isLoading ? (
        <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
      ) : statement.isError ? (
        <p className="text-sm text-red-600">{statement.error.message}</p>
      ) : summary ? (
        <dl className="grid grid-cols-3 gap-2 text-center text-sm">
          <div className="rounded-lg bg-white px-2 py-2 shadow-sm">
            <dt className="text-xs text-gray-500">Total due</dt>
            <dd className="font-semibold text-[#0F2544]">
              <Money paise={summary.totalDuePaise} />
            </dd>
          </div>
          <div className="rounded-lg bg-white px-2 py-2 shadow-sm">
            <dt className="text-xs text-gray-500">Paid</dt>
            <dd className="font-semibold text-emerald-800">
              <Money paise={summary.totalPaidPaise} />
            </dd>
          </div>
          <div className="rounded-lg bg-white px-2 py-2 shadow-sm">
            <dt className="text-xs text-gray-500">Outstanding</dt>
            <dd className="font-semibold text-amber-900">
              <Money paise={summary.outstandingPaise} />
            </dd>
          </div>
        </dl>
      ) : null}

      {canRemind ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-100 bg-amber-50/60 px-3 py-2">
          <label className="flex items-center gap-2 text-xs text-gray-700">
            <input
              type="checkbox"
              checked={sendSms}
              onChange={(e) => setSendSms(e.target.checked)}
            />
            Also send SMS (if configured)
          </label>
          <button
            type="button"
            disabled={sendAlert.isPending}
            onClick={() => void sendDueReminder()}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
          >
            <Bell className="h-3.5 w-3.5" />
            {sendAlert.isPending ? "Sending…" : "Send fee due notice"}
          </button>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white">
        {dues.isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
          </div>
        ) : (
          <table className="min-w-full text-left text-sm">
            <thead className="border-b bg-white text-xs font-semibold uppercase text-gray-500">
              <tr>
                <th className="px-3 py-2">Due #</th>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Outstanding</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {(dues.data?.data ?? []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-gray-500">
                    No fee dues yet. Add a due above.
                  </td>
                </tr>
              ) : (
                (dues.data?.data ?? []).map((row) => (
                  <tr key={row.id}>
                    <td className="px-3 py-2 font-mono text-xs">{row.dueNumber}</td>
                    <td className="px-3 py-2 text-gray-600">{row.dueDate}</td>
                    <td className="px-3 py-2">
                      <Money paise={row.outstandingPaise} />
                    </td>
                    <td className="px-3 py-2">
                      <FeeDueStatusBadge status={row.status} />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => setDetailId(row.id)}
                        className="text-xs font-semibold text-amber-800"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {(statement.data?.collections ?? []).length > 0 ? (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase text-gray-500">
            Recent payments
          </p>
          <ul className="space-y-1 text-sm text-gray-700">
            {statement.data!.collections.slice(0, 5).map((c) => (
              <li
                key={c.id}
                className="flex justify-between rounded-lg border border-gray-50 px-3 py-1.5"
              >
                <span>
                  {c.collectionNumber} · {c.collectionDate}
                </span>
                <Money paise={c.amountPaise} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {createDueOpen ? (
        <CreateStudentDueModal
          studentId={studentId}
          onClose={() => setCreateDueOpen(false)}
        />
      ) : null}
      {payOpen ? (
        <RecordStudentPaymentModal
          studentId={studentId}
          onClose={() => setPayOpen(false)}
        />
      ) : null}
      {detailId ? (
        <StudentDueDetailDrawer dueId={detailId} onClose={() => setDetailId(null)} />
      ) : null}
    </section>
  );
}

function CreateStudentDueModal({
  studentId,
  onClose,
}: {
  studentId: string;
  onClose: () => void;
}) {
  const create = useCreateFeeDueMutation();
  const heads = useFeeHeadsQuery({ page: 1, limit: 100, isActive: "true" });
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [academicYear, setAcademicYear] = useState("");
  const [term, setTerm] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([
    { feeHeadId: "", label: "", amountRupees: "" },
  ]);

  function addLine() {
    setItems((prev) => [...prev, { feeHeadId: "", label: "", amountRupees: "" }]);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const lineItems = items
      .map((line) => {
        const paise = rupeesInputToPaise(line.amountRupees);
        const head = heads.data?.data.find((h) => h.id === line.feeHeadId);
        const label = line.label.trim() || head?.name || "";
        if (!label || paise <= 0) return null;
        return {
          feeHeadId: line.feeHeadId || undefined,
          label,
          amountPaise: paise,
        };
      })
      .filter(Boolean);
    if (lineItems.length === 0) return;

    try {
      await create.mutateAsync({
        studentId,
        dueDate,
        academicYear: academicYear.trim() || undefined,
        term: term.trim() || undefined,
        notes: notes.trim() || undefined,
        items: lineItems,
      });
      onClose();
    } catch {
      /* error */
    }
  }

  return (
    <ModalShell title="New fee due" onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4">
        <AuthField
          label="Due date"
          name="dueDate"
          type="date"
          required
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <AuthField
            label="Academic year"
            name="academicYear"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
          />
          <AuthField
            label="Term"
            name="term"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />
        </div>
        <p className="text-sm font-semibold text-[#0F2544]">Line items</p>
        <div className="space-y-2">
          {items.map((line, idx) => (
            <DueLineEditor
              key={idx}
              line={line}
              heads={heads.data?.data ?? []}
              onChange={(next) =>
                setItems((prev) => prev.map((row, i) => (i === idx ? next : row)))
              }
            />
          ))}
        </div>
        <button
          type="button"
          onClick={addLine}
          className="text-sm font-semibold text-amber-800"
        >
          + Add line
        </button>
        <AuthField
          label="Notes"
          name="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        {create.isError ? (
          <p className="text-sm text-red-600">{create.error.message}</p>
        ) : null}
        <ModalActions busy={create.isPending} onClose={onClose} label="Create due" />
      </form>
    </ModalShell>
  );
}

function DueLineEditor({
  line,
  heads,
  onChange,
}: {
  line: { feeHeadId: string; label: string; amountRupees: string };
  heads: { id: string; name: string }[];
  onChange: (v: typeof line) => void;
}) {
  return (
    <div className="grid gap-2 rounded-xl border border-gray-100 p-3 sm:grid-cols-3">
      <select
        value={line.feeHeadId}
        onChange={(e) => onChange({ ...line, feeHeadId: e.target.value })}
        className="rounded-lg border px-3 py-2 text-sm"
      >
        <option value="">Fee head (optional)</option>
        {heads.map((h) => (
          <option key={h.id} value={h.id}>
            {h.name}
          </option>
        ))}
      </select>
      <input
        value={line.label}
        onChange={(e) => onChange({ ...line, label: e.target.value })}
        placeholder="Label"
        className="rounded-lg border px-3 py-2 text-sm"
      />
      <input
        value={line.amountRupees}
        onChange={(e) => onChange({ ...line, amountRupees: e.target.value })}
        placeholder="Amount (₹)"
        className="rounded-lg border px-3 py-2 text-sm"
        required
      />
    </div>
  );
}

function RecordStudentPaymentModal({
  studentId,
  onClose,
}: {
  studentId: string;
  onClose: () => void;
}) {
  const create = useCreateFeeCollectionMutation();
  const [collectionDate, setCollectionDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [paymentMode, setPaymentMode] = useState("cash");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [remarks, setRemarks] = useState("");
  const [allocInputs, setAllocInputs] = useState<Record<string, string>>({});

  const duesQuery = useFeeDuesQuery({ page: 1, limit: 50, studentId });
  const openDues = useMemo(
    () =>
      (duesQuery.data?.data ?? []).filter(
        (d) =>
          d.outstandingPaise > 0 && d.status !== "waived" && d.status !== "paid",
      ),
    [duesQuery.data?.data],
  );

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const d of openDues) {
      next[d.id] = allocInputs[d.id] ?? "";
    }
    setAllocInputs(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openDues.map((d) => d.id).join(",")]);

  const totalPaise = useMemo(() => {
    let sum = 0;
    for (const d of openDues) {
      sum += rupeesInputToPaise(allocInputs[d.id] ?? "");
    }
    return sum;
  }, [openDues, allocInputs]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (totalPaise <= 0) return;
    const allocations = openDues
      .map((d) => ({
        dueId: d.id,
        amountPaise: rupeesInputToPaise(allocInputs[d.id] ?? ""),
      }))
      .filter((a) => a.amountPaise > 0);
    if (allocations.length === 0) return;

    try {
      await create.mutateAsync({
        studentId,
        collectionDate,
        amountPaise: totalPaise,
        paymentMode,
        referenceNumber: referenceNumber.trim() || undefined,
        remarks: remarks.trim() || undefined,
        allocations,
      });
      onClose();
    } catch {
      /* error */
    }
  }

  return (
    <ModalShell title="Record payment" onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4">
        {openDues.length === 0 ? (
          <p className="text-sm text-gray-500">No open dues to pay against.</p>
        ) : (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#0F2544]">Allocate to dues</p>
            {openDues.map((d) => (
              <div
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm"
              >
                <span>
                  {d.dueNumber} · <Money paise={d.outstandingPaise} />
                </span>
                <input
                  className="w-28 rounded-lg border px-2 py-1 text-right"
                  placeholder="₹"
                  value={allocInputs[d.id] ?? ""}
                  onChange={(e) =>
                    setAllocInputs((prev) => ({ ...prev, [d.id]: e.target.value }))
                  }
                />
              </div>
            ))}
          </div>
        )}
        <AuthField
          label="Collection date"
          name="collectionDate"
          type="date"
          required
          value={collectionDate}
          onChange={(e) => setCollectionDate(e.target.value)}
        />
        <AuthSelect
          label="Payment mode"
          name="paymentMode"
          value={paymentMode}
          onChange={(e) => setPaymentMode(e.target.value)}
          options={PAYMENT_MODES}
        />
        <AuthField
          label="Reference #"
          name="referenceNumber"
          value={referenceNumber}
          onChange={(e) => setReferenceNumber(e.target.value)}
        />
        <AuthField
          label="Remarks"
          name="remarks"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />
        <p className="text-sm font-semibold text-[#0F2544]">
          Total: <Money paise={totalPaise} />
        </p>
        {create.isError ? (
          <p className="text-sm text-red-600">{create.error.message}</p>
        ) : null}
        <ModalActions
          busy={create.isPending}
          onClose={onClose}
          label="Save payment"
          disabled={totalPaise <= 0}
        />
      </form>
    </ModalShell>
  );
}

function StudentDueDetailDrawer({
  dueId,
  onClose,
}: {
  dueId: string;
  onClose: () => void;
}) {
  const detail = useFeeDueQuery(dueId);
  const update = useUpdateFeeDueMutation(dueId);
  const due = detail.data;

  async function waive() {
    await update.mutateAsync({ status: "waived" });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-black/30">
      <button type="button" className="absolute inset-0" onClick={onClose} aria-label="Close" />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-xl">
        <div className="border-b px-5 py-4">
          <h3 className="font-bold text-[#0F2544]">Fee due</h3>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          {detail.isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : due ? (
            <DueDetailView due={due} />
          ) : null}
        </div>
        {due && due.status !== "waived" && due.status !== "paid" ? (
          <div className="border-t p-4">
            <button
              type="button"
              onClick={() => void waive()}
              disabled={update.isPending}
              className="w-full rounded-xl border border-red-200 py-2 text-sm font-semibold text-red-700"
            >
              Mark as waived
            </button>
          </div>
        ) : null}
      </aside>
    </div>
  );
}

function DueDetailView({ due }: { due: FeeDueDetail | StudentFeeDue }) {
  const items = "items" in due ? due.items : [];
  return (
    <div className="space-y-3 text-sm">
      <p className="font-mono text-xs text-gray-500">{due.dueNumber}</p>
      <FeeDueStatusBadge status={due.status} />
      <p>
        Due date: <strong>{due.dueDate}</strong>
      </p>
      <p>
        Total: <Money paise={due.totalAmountPaise} /> · Outstanding:{" "}
        <Money paise={due.outstandingPaise} />
      </p>
      {due.notes ? <p className="text-gray-600">{due.notes}</p> : null}
      <ul className="divide-y rounded-xl border">
        {items.map((item) => (
          <li key={item.id} className="flex justify-between px-3 py-2">
            <span>{item.label}</span>
            <Money paise={item.amountPaise} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
      <button type="button" className="absolute inset-0" onClick={onClose} aria-label="Close" />
      <div className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-bold text-[#0F2544]">{title}</h3>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

function ModalActions({
  busy,
  onClose,
  label,
  disabled,
}: {
  busy: boolean;
  onClose: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex gap-2 pt-2">
      <button
        type="button"
        onClick={onClose}
        className="flex-1 rounded-xl border py-2 text-sm font-semibold"
      >
        Cancel
      </button>
      <button
        type="submit"
        disabled={busy || disabled}
        className="flex-1 rounded-xl bg-[#0F2544] py-2 text-sm font-semibold text-white disabled:opacity-50"
      >
        {busy ? "Saving…" : label}
      </button>
    </div>
  );
}