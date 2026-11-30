"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import { ListPagination, Money } from "@/components/admin/fees/fee-ui";
import { useFeeReceiptsQuery } from "@/hooks/queries/use-fees-queries";

export function FeeReceiptsPage() {
  const [page, setPage] = useState(1);
  const list = useFeeReceiptsQuery({ page, limit: 20 });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <p className="text-sm text-gray-500">
        Receipts are issued automatically when a fee collection is recorded.
      </p>
      <ReceiptsTable list={list} page={page} setPage={setPage} />
    </div>
  );
}

function ReceiptsTable({
  list,
  page,
  setPage,
}: {
  list: ReturnType<typeof useFeeReceiptsQuery>;
  page: number;
  setPage: (p: number) => void;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      {list.isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
        </div>
      ) : (
        <>
          <table className="min-w-full text-left text-sm">
            <thead className="border-b bg-[#F8FAFC] text-xs font-semibold uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Receipt #</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Issue date</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Mode</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {(list.data?.data ?? []).map((row) => (
                <tr key={row.receipt.id}>
                  <td className="px-4 py-3 font-mono text-xs">
                    {row.receipt.receiptNumber}
                  </td>
                  <td className="px-4 py-3">
                    {row.student.firstName} {row.student.lastName}
                  </td>
                  <td className="px-4 py-3">{row.receipt.issueDate}</td>
                  <td className="px-4 py-3">
                    <Money paise={row.receipt.amountPaise} />
                  </td>
                  <td className="px-4 py-3 capitalize">
                    {row.receipt.paymentMode.replace(/_/g, " ")}
                  </td>
                </tr>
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