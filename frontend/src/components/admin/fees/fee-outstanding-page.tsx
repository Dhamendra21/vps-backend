"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, ExternalLink, Loader2, Phone } from "lucide-react";

import { ListPagination, Money } from "@/components/admin/fees/fee-ui";
import { adminStudentProfileHref } from "@/lib/admin-student-routes";
import { AuthField } from "@/components/auth-field";
import { useCreateFeeAlertMutation } from "@/hooks/mutations/use-fees-mutations";
import { useOutstandingQuery } from "@/hooks/queries/use-fees-queries";
import { formatPaise } from "@/lib/money";
import type { OutstandingStudentRow } from "@/types/fees";

export function FeeOutstandingPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  const [sendSms, setSendSms] = useState(true);

  useEffect(() => {
    const t = window.setTimeout(() => setSearchDebounced(search.trim()), 350);
    return () => window.clearTimeout(t);
  }, [search]);

  const list = useOutstandingQuery({
    page,
    limit: 25,
    search: searchDebounced || undefined,
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <p className="text-sm text-gray-600">
        Students with unpaid fees. Call or email families, send a due notice, or open
        the student profile to record payments and manage dues.
      </p>
      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={sendSms}
          onChange={(e) => setSendSms(e.target.checked)}
        />
        Include SMS when sending due notices (if MSG91 is configured)
      </label>
      <AuthField
        label="Search student"
        name="search"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
      />
      <OutstandingTable
        list={list}
        page={page}
        setPage={setPage}
        sendSms={sendSms}
      />
    </div>
  );
}

function OutstandingTable({
  list,
  page,
  setPage,
  sendSms,
}: {
  list: ReturnType<typeof useOutstandingQuery>;
  page: number;
  setPage: (p: number) => void;
  sendSms: boolean;
}) {
  const sendAlert = useCreateFeeAlertMutation();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function notifyStudent(row: OutstandingStudentRow) {
    const name = `${row.firstName} ${row.lastName}`.trim();
    const classLabel = row.className
      ? `${row.className}${row.section ? ` · ${row.section}` : ""}`
      : "";
    setBusyId(row.studentId);
    try {
      await sendAlert.mutateAsync({
        studentId: row.studentId,
        alertType: "due_reminder",
        severity: "warning",
        title: `Fee due — ${name}`,
        message: `Fees of ${formatPaise(row.outstandingPaise)} are outstanding for ${name}${classLabel ? ` (${classLabel})` : ""}. Please contact the school office.`,
        sendSms,
      });
      window.alert(`Due notice sent for ${name}.`);
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Could not send notice");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      {list.isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b bg-[#F8FAFC] text-xs font-semibold uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Outstanding</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {(list.data?.data ?? []).map((row) => (
                  <tr key={row.studentId} className="hover:bg-gray-50/80">
                    <td className="px-4 py-3 font-medium text-[#0F2544]">
                      {row.firstName} {row.lastName}
                      {row.admissionNumber ? (
                        <span className="ml-2 font-mono text-xs text-gray-500">
                          {row.admissionNumber}
                        </span>
                      ) : null}
                      <p className="text-xs font-normal text-gray-500">
                        {row.openDueCount} open due
                        {row.openDueCount === 1 ? "" : "s"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {row.className ?? "—"}
                      {row.section ? ` · ${row.section}` : ""}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      <ContactCell row={row} />
                    </td>
                    <td className="px-4 py-3 font-semibold text-amber-900">
                      <Money paise={row.outstandingPaise} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1.5">
                        <Link
                          href={adminStudentProfileHref(row.studentId, "fees")}
                          className="inline-flex items-center gap-1 text-sm font-semibold text-[#0F2544] hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Open profile
                        </Link>
                        <Link
                          href="/dashboard/admin/students/classes"
                          className="text-xs text-gray-500 underline"
                        >
                          Class rosters
                        </Link>
                        <button
                          type="button"
                          disabled={busyId === row.studentId}
                          onClick={() => void notifyStudent(row)}
                          className="inline-flex items-center gap-1 text-sm font-semibold text-amber-800 disabled:opacity-50"
                        >
                          <Bell className="h-3.5 w-3.5" />
                          {busyId === row.studentId ? "Sending…" : "Send due notice"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ListPagination
            page={page}
            limit={25}
            total={list.data?.meta.total ?? 0}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}

function ContactCell({ row }: { row: OutstandingStudentRow }) {
  const phone = row.contactPhone?.trim();
  const email = row.contactEmail?.trim();
  if (!phone && !email) {
    return <span className="text-gray-400">No contact on file</span>;
  }
  return (
    <div className="space-y-1">
      {phone ? (
        <a
          href={`tel:${phone.replace(/\s/g, "")}`}
          className="inline-flex items-center gap-1 font-medium text-[#0F2544] hover:underline"
        >
          <Phone className="h-3.5 w-3.5" />
          {phone}
        </a>
      ) : null}
      {email ? (
        <a href={`mailto:${email}`} className="block text-xs text-gray-600 hover:underline">
          {email}
        </a>
      ) : null}
    </div>
  );
}