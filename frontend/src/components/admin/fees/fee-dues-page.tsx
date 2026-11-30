"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";

import {
  FeeDueStatusBadge,
  ListPagination,
  Money,
} from "@/components/admin/fees/fee-ui";
import { StudentSearchField } from "@/components/admin/fees/student-search-field";
import { AuthField, AuthSelect } from "@/components/auth-field";
import {
  useCreateFeeDueMutation,
  useUpdateFeeDueMutation,
} from "@/hooks/mutations/use-fees-mutations";
import {
  useFeeDueQuery,
  useFeeDuesQuery,
  useFeeHeadsQuery,
} from "@/hooks/queries/use-fees-queries";
import { rupeesInputToPaise } from "@/lib/money";
import type { StudentFeeDue } from "@/types/fees";
import type { StudentRecord } from "@/types/student";

const STATUS_FILTER = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "partial", label: "Partial" },
  { value: "overdue", label: "Overdue" },
  { value: "paid", label: "Paid" },
  { value: "waived", label: "Waived" },
];

export function FeeDuesPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);

  const list = useFeeDuesQuery({
    page,
    limit: 20,
    status: status || undefined,
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <p className="text-sm text-gray-500">
        Create fee demands for students. Record payments under Collections.
      </p>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="w-full sm:max-w-[200px]">
          <AuthSelect
            label="Status"
            name="status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            options={STATUS_FILTER}
          />
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F2544] px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" />
          New due
        </button>
      </div>

      <FeeDueTable list={list} page={page} setPage={setPage} onOpen={setDetailId} />

      {createOpen ? (
        <CreateDueModal onClose={() => setCreateOpen(false)} />
      ) : null}
      {detailId ? (
        <DueDetailDrawer dueId={detailId} onClose={() => setDetailId(null)} />
      ) : null}
    </div>
  );
}

function FeeDueTable({
  list,
  page,
  setPage,
  onOpen,
}: {
  list: ReturnType<typeof useFeeDuesQuery>;
  page: number;
  setPage: (p: number) => void;
  onOpen: (id: string) => void;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      {list.isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </div>
      ) : list.isError ? (
        <p className="py-12 text-center text-sm text-red-600">{list.error.message}</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-gray-100 bg-[#F8FAFC] text-xs font-semibold uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">Due #</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Due date</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Outstanding</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {(list.data?.data ?? []).map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50/80">
                    <td className="px-4 py-3 font-mono text-xs">{row.dueNumber}</td>
                    <td className="px-4 py-3">
                      {row.student ? (
                        <>
                          <p className="font-medium text-[#0F2544]">
                            {row.student.firstName} {row.student.lastName}
                          </p>
                          <p className="text-xs text-gray-500">
                            {row.student.className}
                            {row.student.section ? ` · ${row.student.section}` : ""}
                          </p>
                        </>
                      ) : (
                        row.studentId
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{row.dueDate}</td>
                    <td className="px-4 py-3">
                      <Money paise={row.totalAmountPaise} />
                    </td>
                    <td className="px-4 py-3">
                      <Money paise={row.outstandingPaise} />
                    </td>
                    <td className="px-4 py-3">
                      <FeeDueStatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onOpen(row.id)}
                        className="text-sm font-semibold text-amber-700"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ListPagination
            page={page}
            limit={20}
            total={list.data?.meta.total ?? 0}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}

function CreateDueModal({ onClose }: { onClose: () => void }) {
  const create = useCreateFeeDueMutation();
  const heads = useFeeHeadsQuery({ page: 1, limit: 100, isActive: "true" });
  const [studentId, setStudentId] = useState("");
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
    if (!studentId) return;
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <button type="button" className="absolute inset-0" onClick={onClose} aria-label="Close" />
      <form
        onSubmit={onSubmit}
        className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >
        <h3 className="text-lg font-bold text-[#0F2544]">New fee due</h3>
        <DueFormGrid
          studentId={studentId}
          setStudentId={setStudentId}
          dueDate={dueDate}
          setDueDate={setDueDate}
          academicYear={academicYear}
          setAcademicYear={setAcademicYear}
          term={term}
          setTerm={setTerm}
          notes={notes}
          setNotes={setNotes}
          items={items}
          setItems={setItems}
          addLine={addLine}
          heads={heads.data?.data ?? []}
        />
        {create.isError ? (
          <p className="mt-2 text-sm text-red-600">{create.error.message}</p>
        ) : null}
        <DueFormActions busy={create.isPending} onClose={onClose} />
      </form>
    </div>
  );
}

function DueFormGrid(props: {
  studentId: string;
  setStudentId: (id: string) => void;
  dueDate: string;
  setDueDate: (v: string) => void;
  academicYear: string;
  setAcademicYear: (v: string) => void;
  term: string;
  setTerm: (v: string) => void;
  notes: string;
  setNotes: (v: string) => void;
  items: { feeHeadId: string; label: string; amountRupees: string }[];
  setItems: React.Dispatch<
    React.SetStateAction<{ feeHeadId: string; label: string; amountRupees: string }[]>
  >;
  addLine: () => void;
  heads: { id: string; name: string }[];
}) {
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
      <StudentSearchField
        studentId={props.studentId}
        onSelect={(row: StudentRecord | null) =>
          props.setStudentId(row?.id ?? "")
        }
      />
      <AuthField
        label="Due date"
        name="dueDate"
        type="date"
        required
        value={props.dueDate}
        onChange={(e) => props.setDueDate(e.target.value)}
      />
      <AuthField
        label="Academic year"
        name="academicYear"
        value={props.academicYear}
        onChange={(e) => props.setAcademicYear(e.target.value)}
      />
      <AuthField
        label="Term"
        name="term"
        value={props.term}
        onChange={(e) => props.setTerm(e.target.value)}
      />
      <div className="sm:col-span-2">
        <p className="mb-2 text-sm font-semibold text-[#0F2544]">Line items</p>
        <div className="space-y-2">
          {props.items.map((line, idx) => (
            <DueLineRow
              key={idx}
              line={line}
              heads={props.heads}
              onChange={(next) =>
                props.setItems((prev) =>
                  prev.map((row, i) => (i === idx ? next : row)),
                )
              }
            />
          ))}
        </div>
        <button
          type="button"
          onClick={props.addLine}
          className="mt-2 text-sm font-semibold text-amber-800"
        >
          + Add line
        </button>
      </div>
      <AuthField
        label="Notes"
        name="notes"
        value={props.notes}
        onChange={(e) => props.setNotes(e.target.value)}
        className="sm:col-span-2"
      />
    </div>
  );
}

function DueLineRow({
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

function DueFormActions({
  busy,
  onClose,
}: {
  busy: boolean;
  onClose: () => void;
}) {
  return (
    <div className="mt-4 flex gap-2">
      <button type="button" onClick={onClose} className="flex-1 rounded-xl border py-2 text-sm font-semibold">
        Cancel
      </button>
      <button
        type="submit"
        disabled={busy}
        className="flex-1 rounded-xl bg-[#0F2544] py-2 text-sm font-semibold text-white"
      >
        {busy ? "Saving…" : "Create due"}
      </button>
    </div>
  );
}

function DueDetailDrawer({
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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
      <button type="button" className="absolute inset-0" onClick={onClose} aria-label="Close" />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-xl">
        <div className="border-b px-5 py-4">
          <h3 className="font-bold text-[#0F2544]">Fee due</h3>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          {detail.isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : due ? (
            <DueDetailBody due={due} />
          ) : null}
        </div>
        {due && due.status !== "waived" && due.status !== "paid" ? (
          <DueDetailFooter onWaive={() => void waive()} busy={update.isPending} />
        ) : null}
      </aside>
    </div>
  );
}

function DueDetailBody({
  due,
}: {
  due: StudentFeeDue & { items?: { label: string; amountPaise: number }[] };
}) {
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
      <ul className="divide-y rounded-xl border">
        {(due.items ?? []).map((item) => (
          <li
            key={item.label}
            className="flex justify-between px-3 py-2"
          >
            <span>{item.label}</span>
            <Money paise={item.amountPaise} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function DueDetailFooter({
  onWaive,
  busy,
}: {
  onWaive: () => void;
  busy: boolean;
}) {
  return (
    <div className="border-t p-4">
      <button
        type="button"
        onClick={onWaive}
        disabled={busy}
        className="w-full rounded-xl border border-red-200 py-2 text-sm font-semibold text-red-700"
      >
        Mark as waived
      </button>
    </div>
  );
}