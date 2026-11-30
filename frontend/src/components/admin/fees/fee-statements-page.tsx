"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Money } from "@/components/admin/fees/fee-ui";
import { StudentSearchField } from "@/components/admin/fees/student-search-field";
import { useFeeStatementQuery } from "@/hooks/queries/use-fees-queries";
import type { StudentRecord } from "@/types/student";

export function FeeStatementsPage() {
  const [studentId, setStudentId] = useState("");
  const statement = useFeeStatementQuery(studentId || null);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <p className="text-sm text-gray-500">
        View dues, collections, and balance for a student.
      </p>
      <StudentSearchField
        studentId={studentId}
        onSelect={(row: StudentRecord | null) => setStudentId(row?.id ?? "")}
      />

      {studentId && statement.isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </div>
      ) : statement.data ? (
        <StatementView data={statement.data} />
      ) : studentId ? (
        <p className="text-sm text-red-600">{statement.error?.message}</p>
      ) : null}
    </div>
  );
}

function StatementView({
  data,
}: {
  data: NonNullable<ReturnType<typeof useFeeStatementQuery>["data"]>;
}) {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border bg-white p-5 shadow-sm">
        <h3 className="font-bold text-[#0F2544]">
          {data.student.firstName} {data.student.lastName}
        </h3>
        <p className="text-sm text-gray-500">
          {data.student.className}
          {data.student.section ? ` · ${data.student.section}` : ""}
        </p>
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-gray-500">Total due</dt>
            <dd>
              <Money paise={data.summary.totalDuePaise} />
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Paid on dues</dt>
            <dd>
              <Money paise={data.summary.totalPaidPaise} />
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Outstanding</dt>
            <dd className="font-semibold text-red-700">
              <Money paise={data.summary.outstandingPaise} />
            </dd>
          </div>
        </dl>
      </div>

      <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <h4 className="border-b px-4 py-3 text-sm font-bold text-[#0F2544]">
          Timeline
        </h4>
        <table className="min-w-full text-left text-sm">
          <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">Date</th>
              <th className="px-4 py-2">Type</th>
              <th className="px-4 py-2">Reference</th>
              <th className="px-4 py-2">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {data.timeline.map((entry, idx) => (
              <tr key={idx}>
                <td className="px-4 py-2">{String(entry.date)}</td>
                <td className="px-4 py-2 capitalize">{String(entry.type)}</td>
                <td className="px-4 py-2 font-mono text-xs">
                  {String(entry.reference ?? "—")}
                </td>
                <td className="px-4 py-2">
                  <Money paise={Number(entry.amountPaise ?? 0)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}