"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";

import { ListPagination } from "@/components/admin/fees/fee-ui";
import { StudentSearchField } from "@/components/admin/fees/student-search-field";
import { AuthField, AuthSelect } from "@/components/auth-field";
import {
  useCreateFeeAlertMutation,
  useGenerateDueRemindersMutation,
  useGenerateOverdueAlertsMutation,
  useUpdateFeeAlertMutation,
} from "@/hooks/mutations/use-fees-mutations";
import { useFeeAlertsQuery } from "@/hooks/queries/use-fees-queries";
import type { StudentRecord } from "@/types/student";

const STATUS_FILTER = [
  { value: "", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "read", label: "Read" },
  { value: "dismissed", label: "Dismissed" },
];

export function FeeAlertsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const overdueGen = useGenerateOverdueAlertsMutation();
  const reminderGen = useGenerateDueRemindersMutation();

  const list = useFeeAlertsQuery({
    page,
    limit: 20,
    status: status || undefined,
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <p className="text-sm text-gray-500">
        Fee reminders and payment notifications. SMS sending depends on MSG91 config.
      </p>
      <AlertsToolbar
        status={status}
        setStatus={(v) => {
          setStatus(v);
          setPage(1);
        }}
        onCreate={() => setCreateOpen(true)}
        onOverdue={() => void overdueGen.mutateAsync()}
        onReminders={() => void reminderGen.mutateAsync()}
        busy={overdueGen.isPending || reminderGen.isPending}
      />
      <AlertsTable list={list} page={page} setPage={setPage} />
      {createOpen ? (
        <CreateAlertModal onClose={() => setCreateOpen(false)} />
      ) : null}
    </div>
  );
}

function AlertsToolbar(props: {
  status: string;
  setStatus: (v: string) => void;
  onCreate: () => void;
  onOverdue: () => void;
  onReminders: () => void;
  busy: boolean;
}) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <AlertsStatusFilter status={props.status} setStatus={props.setStatus} />
      <button
        type="button"
        disabled={props.busy}
        onClick={props.onOverdue}
        className="rounded-xl border px-3 py-2 text-sm font-semibold"
      >
        Generate overdue
      </button>
      <button
        type="button"
        disabled={props.busy}
        onClick={props.onReminders}
        className="rounded-xl border px-3 py-2 text-sm font-semibold"
      >
        Due reminders
      </button>
      <button
        type="button"
        onClick={props.onCreate}
        className="inline-flex items-center gap-2 rounded-xl bg-[#0F2544] px-4 py-2 text-sm font-semibold text-white"
      >
        <Plus className="h-4 w-4" />
        Custom alert
      </button>
    </div>
  );
}

function AlertsStatusFilter({
  status,
  setStatus,
}: {
  status: string;
  setStatus: (v: string) => void;
}) {
  return (
    <div className="w-44">
      <AuthSelect
        label="Status"
        name="alertStatus"
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        options={STATUS_FILTER}
      />
    </div>
  );
}

function AlertsTable({
  list,
  page,
  setPage,
}: {
  list: ReturnType<typeof useFeeAlertsQuery>;
  page: number;
  setPage: (p: number) => void;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
      {list.isLoading ? (
        <AlertsLoader />
      ) : (
        <>
          <table className="min-w-full text-left text-sm">
            <thead className="border-b bg-[#F8FAFC] text-xs font-semibold uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {(list.data?.data ?? []).map((row) => (
                <AlertRow key={row.id} row={row} />
              ))}
            </tbody>
          </table>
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

function AlertRow({ row }: { row: { id: string; title: string; alertType: string; severity: string; status: string; message: string } }) {
  const update = useUpdateFeeAlertMutation(row.id);
  return (
    <tr>
      <td className="px-4 py-3">
        <p className="font-medium text-[#0F2544]">{row.title}</p>
        <p className="text-xs text-gray-500 line-clamp-1">{row.message}</p>
      </td>
      <td className="px-4 py-3 capitalize">{row.alertType.replace(/_/g, " ")}</td>
      <td className="px-4 py-3 capitalize">{row.severity}</td>
      <td className="px-4 py-3 capitalize">{row.status}</td>
      <td className="px-4 py-3 text-right">
        {row.status === "unread" ? (
          <button
            type="button"
            onClick={() => update.mutate({ status: "read" })}
            className="text-xs font-semibold text-amber-700"
          >
            Mark read
          </button>
        ) : null}
      </td>
    </tr>
  );
}

function AlertsLoader() {
  return (
    <div className="flex justify-center py-16">
      <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
    </div>
  );
}

function CreateAlertModal({ onClose }: { onClose: () => void }) {
  const create = useCreateFeeAlertMutation();
  const [studentId, setStudentId] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [severity, setSeverity] = useState("info");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
  if (!studentId || !title.trim()) return;
    try {
      await create.mutateAsync({
        studentId,
        alertType: "custom",
        severity,
        title: title.trim(),
        message: message.trim(),
      });
      onClose();
    } catch {
      /* err */
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <button type="button" className="absolute inset-0" onClick={onClose} aria-label="Close" />
      <form
        onSubmit={onSubmit}
        className="relative z-10 w-full max-w-md space-y-3 rounded-2xl bg-white p-6 shadow-xl"
      >
        <h3 className="text-lg font-bold text-[#0F2544]">Custom alert</h3>
        <StudentSearchField
          studentId={studentId}
          onSelect={(row: StudentRecord | null) => setStudentId(row?.id ?? "")}
        />
        <AuthField label="Title" name="title" required value={title} onChange={(e) => setTitle(e.target.value)} />
        <label className="flex flex-col gap-1 text-sm font-semibold text-[#0F2544]">
          Message
          <textarea
            className="rounded-xl border px-3 py-2 text-sm font-normal"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
          />
        </label>
        <AuthSelect
          label="Severity"
          name="severity"
          value={severity}
          onChange={(e) => setSeverity(e.target.value)}
          options={[
            { value: "info", label: "Info" },
            { value: "warning", label: "Warning" },
            { value: "critical", label: "Critical" },
          ]}
        />
        {create.isError ? (
          <p className="text-sm text-red-600">{create.error.message}</p>
        ) : null}
        <button
          type="submit"
          disabled={create.isPending}
          className="w-full rounded-xl bg-[#0F2544] py-2 text-sm font-semibold text-white"
        >
          Create alert
        </button>
      </form>
    </div>
  );
}