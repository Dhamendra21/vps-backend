"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Plus } from "lucide-react";

import { ListPagination, Money } from "@/components/admin/fees/fee-ui";
import { StudentSearchField } from "@/components/admin/fees/student-search-field";
import { AuthField, AuthSelect } from "@/components/auth-field";
import { useCreateFeeCollectionMutation } from "@/hooks/mutations/use-fees-mutations";
import {
  useFeeCollectionsQuery,
  useFeeDuesQuery,
} from "@/hooks/queries/use-fees-queries";
import { rupeesInputToPaise } from "@/lib/money";
import type { StudentRecord } from "@/types/student";

const PAYMENT_MODES = [
  { value: "cash", label: "Cash" },
  { value: "cheque", label: "Cheque" },
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "upi_offline", label: "UPI (offline)" },
  { value: "other", label: "Other" },
];

export function FeeCollectionsPage() {
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const list = useFeeCollectionsQuery({ page, limit: 20 });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <p className="text-sm text-gray-500">
        Record fee payments. A receipt is created automatically for each collection.
      </p>
      <CollectionsHeader onCreate={() => setCreateOpen(true)} />
      <CollectionsTable list={list} page={page} setPage={setPage} />
      {createOpen ? (
        <CreateCollectionModal onClose={() => setCreateOpen(false)} />
      ) : null}
    </div>
  );
}

function CollectionsHeader({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex justify-end">
      <button
        type="button"
        onClick={onCreate}
        className="inline-flex items-center gap-2 rounded-xl bg-[#0F2544] px-4 py-2.5 text-sm font-semibold text-white"
      >
        <Plus className="h-4 w-4" />
        Record payment
      </button>
    </div>
  );
}

function CollectionsTable({
  list,
  page,
  setPage,
}: {
  list: ReturnType<typeof useFeeCollectionsQuery>;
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
                <th className="px-4 py-3">Collection #</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Mode</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {(list.data?.data ?? []).map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 font-mono text-xs">
                    {row.collectionNumber}
                  </td>
                  <td className="px-4 py-3">
                    {row.student
                      ? `${row.student.firstName} ${row.student.lastName}`
                      : row.studentId}
                  </td>
                  <td className="px-4 py-3">{row.collectionDate}</td>
                  <td className="px-4 py-3">
                    <Money paise={row.amountPaise} />
                  </td>
                  <td className="px-4 py-3 capitalize">
                    {row.paymentMode.replace(/_/g, " ")}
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

function CreateCollectionModal({ onClose }: { onClose: () => void }) {
  const create = useCreateFeeCollectionMutation();
  const [studentId, setStudentId] = useState("");
  const [collectionDate, setCollectionDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [paymentMode, setPaymentMode] = useState("cash");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [remarks, setRemarks] = useState("");
  const [allocInputs, setAllocInputs] = useState<Record<string, string>>({});

  const duesQuery = useFeeDuesQuery({
    page: 1,
    limit: 50,
    studentId: studentId || undefined,
  });

  const openDues = useMemo(
    () =>
      (duesQuery.data?.data ?? []).filter(
        (d) =>
          d.outstandingPaise > 0 &&
          d.status !== "waived" &&
          d.status !== "paid",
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
    if (!studentId || totalPaise <= 0) return;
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <button type="button" className="absolute inset-0" onClick={onClose} aria-label="Close" />
      <form
        onSubmit={onSubmit}
        className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >
        <h3 className="text-lg font-bold text-[#0F2544]">Record payment</h3>
        <StudentSearchField
          studentId={studentId}
          onSelect={(row: StudentRecord | null) => setStudentId(row?.id ?? "")}
        />
        {studentId ? (
          <div className="mt-4 space-y-2">
            <p className="text-sm font-semibold text-[#0F2544]">Allocate to dues</p>
            {openDues.length === 0 ? (
              <p className="text-sm text-gray-500">No open dues for this student.</p>
            ) : (
              openDues.map((d) => (
                <div
                  key={d.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm"
                >
                  <span>
                    {d.dueNumber} · outstanding{" "}
                    <Money paise={d.outstandingPaise} />
                  </span>
                  <input
                    className="w-28 rounded-lg border px-2 py-1 text-right"
                    placeholder="₹"
                    value={allocInputs[d.id] ?? ""}
                    onChange={(e) =>
                      setAllocInputs((prev) => ({
                        ...prev,
                        [d.id]: e.target.value,
                      }))
                    }
                  />
                </div>
              ))
            )}
          </div>
        ) : null}
        <CollectionFormFields
          collectionDate={collectionDate}
          setCollectionDate={setCollectionDate}
          paymentMode={paymentMode}
          setPaymentMode={setPaymentMode}
          referenceNumber={referenceNumber}
          setReferenceNumber={setReferenceNumber}
          remarks={remarks}
          setRemarks={setRemarks}
          totalPaise={totalPaise}
        />
        {create.isError ? (
          <p className="text-sm text-red-600">{create.error.message}</p>
        ) : null}
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border py-2 text-sm font-semibold">
            Cancel
          </button>
          <button
            type="submit"
            disabled={create.isPending || totalPaise <= 0}
            className="flex-1 rounded-xl bg-[#0F2544] py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {create.isPending ? "Saving…" : "Save collection"}
          </button>
        </div>
      </form>
    </div>
  );
}

function CollectionFormFields(props: {
  collectionDate: string;
  setCollectionDate: (v: string) => void;
  paymentMode: string;
  setPaymentMode: (v: string) => void;
  referenceNumber: string;
  setReferenceNumber: (v: string) => void;
  remarks: string;
  setRemarks: (v: string) => void;
  totalPaise: number;
}) {
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      <AuthField
        label="Collection date"
        name="collectionDate"
        type="date"
        required
        value={props.collectionDate}
        onChange={(e) => props.setCollectionDate(e.target.value)}
      />
      <AuthSelect
        label="Payment mode"
        name="paymentMode"
        value={props.paymentMode}
        onChange={(e) => props.setPaymentMode(e.target.value)}
        options={PAYMENT_MODES}
      />
      <AuthField
        label="Reference #"
        name="referenceNumber"
        value={props.referenceNumber}
        onChange={(e) => props.setReferenceNumber(e.target.value)}
      />
      <AuthField
        label="Remarks"
        name="remarks"
        value={props.remarks}
        onChange={(e) => props.setRemarks(e.target.value)}
      />
      <p className="sm:col-span-2 text-sm font-semibold text-[#0F2544]">
        Total: <Money paise={props.totalPaise} />
      </p>
    </div>
  );
}