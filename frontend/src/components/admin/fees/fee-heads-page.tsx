"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";

import { ListPagination } from "@/components/admin/fees/fee-ui";
import { AuthField } from "@/components/auth-field";
import {
  useCreateFeeHeadMutation,
  useUpdateFeeHeadMutation,
} from "@/hooks/mutations/use-fees-mutations";
import { useFeeHeadsQuery } from "@/hooks/queries/use-fees-queries";
import type { FeeHead } from "@/types/fees";

export function FeeHeadsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [edit, setEdit] = useState<FeeHead | null>(null);

  const list = useFeeHeadsQuery({ page, limit: 20, search: search || undefined });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <FeeIntro
        text="Define fee types (tuition, transport, etc.) used when building student dues."
      />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <AuthField
          label="Search"
          name="headSearch"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="min-w-[220px] flex-1"
        />
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F2544] px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" />
          New fee head
        </button>
      </div>

      <FeeTableWrap list={list} page={page} setPage={setPage}>
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-gray-100 bg-[#F8FAFC] text-xs font-semibold uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Active</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {(list.data?.data ?? []).map((row) => (
              <tr key={row.id} className="hover:bg-gray-50/80">
                <td className="px-4 py-3 font-mono text-xs">{row.code}</td>
                <td className="px-4 py-3 font-medium text-[#0F2544]">
                  {row.name}
                </td>
                <td className="px-4 py-3">
                  {row.isActive ? (
                    <span className="text-xs font-semibold text-emerald-700">
                      Yes
                    </span>
                  ) : (
                    <span className="text-xs text-gray-500">No</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => setEdit(row)}
                    className="text-sm font-semibold text-amber-700"
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </FeeTableWrap>

      {createOpen ? (
        <FeeHeadFormModal title="New fee head" onClose={() => setCreateOpen(false)} />
      ) : null}
      {edit ? (
        <FeeHeadFormModal title="Edit fee head" head={edit} onClose={() => setEdit(null)} />
      ) : null}
    </div>
  );
}

function FeeHeadFormModal({
  title,
  head,
  onClose,
}: {
  title: string;
  head?: FeeHead;
  onClose: () => void;
}) {
  const create = useCreateFeeHeadMutation();
  const update = useUpdateFeeHeadMutation(head?.id ?? "");
  const [code, setCode] = useState(head?.code ?? "");
  const [name, setName] = useState(head?.name ?? "");
  const [description, setDescription] = useState(head?.description ?? "");
  const [isActive, setIsActive] = useState(head?.isActive ?? true);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (head) {
        await update.mutateAsync({
          code: code.trim(),
          name: name.trim(),
          description: description.trim() || undefined,
          isActive,
        });
      } else {
        await create.mutateAsync({
          code: code.trim(),
          name: name.trim(),
          description: description.trim() || undefined,
        });
      }
      onClose();
    } catch {
      /* shown below */
    }
  }

  const busy = create.isPending || update.isPending;
  const err = create.error ?? update.error;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <button type="button" className="absolute inset-0" onClick={onClose} aria-label="Close" />
      <form
        onSubmit={onSubmit}
        className="relative z-10 w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
      >
        <h3 className="text-lg font-bold text-[#0F2544]">{title}</h3>
        <AuthField label="Code" name="code" required value={code} onChange={(e) => setCode(e.target.value)} />
        <AuthField label="Name" name="name" required value={name} onChange={(e) => setName(e.target.value)} />
        <AuthField label="Description" name="description" value={description} onChange={(e) => setDescription(e.target.value)} />
        {head ? (
          <label className="flex items-center gap-2 text-sm font-semibold text-[#0F2544]">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            Active
          </label>
        ) : null}
        {err ? <p className="text-sm text-red-600">{err.message}</p> : null}
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border py-2 text-sm font-semibold">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="flex-1 rounded-xl bg-[#0F2544] py-2 text-sm font-semibold text-white">
            Save
          </button>
        </div>
      </form>
    </div>
  );
}

function FeeIntro({ text }: { text: string }) {
  return <p className="text-sm text-gray-500">{text}</p>;
}

function FeeTableWrap({
  list,
  page,
  setPage,
  children,
}: {
  list: ReturnType<typeof useFeeHeadsQuery>;
  page: number;
  setPage: (p: number) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      {list.isLoading ? (
        <FeeTableLoader />
      ) : list.isError ? (
        <p className="py-12 text-center text-sm text-red-600">{list.error.message}</p>
      ) : (
        <>
          <div className="overflow-x-auto">{children}</div>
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

function FeeTableLoader() {
  return (
    <div className="flex justify-center py-16">
      <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
    </div>
  );
}