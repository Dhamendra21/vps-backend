"use client";

import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api";
import { buildQuery } from "@/lib/build-query";
import type {
  FeeCollection,
  FeeDueDetail,
  FeeHead,
  FeeReceiptRow,
  FeeStatement,
  OutstandingStudentRow,
  StudentFeeDue,
  FeeAlert,
} from "@/types/fees";

export type FeeListMeta = { page: number; limit: number; total: number };

export function useFeeHeadsQuery(params: {
  page: number;
  limit: number;
  search?: string;
  isActive?: "true" | "false";
}) {
  const qs = buildQuery(params);
  return useQuery({
    queryKey: ["feeHeads", params],
    queryFn: async () => {
      const res = await apiFetch<FeeHead[]>(`/api/fees/heads${qs}`);
      return { data: res.data, meta: res.meta as FeeListMeta };
    },
  });
}

export function useFeeDuesQuery(params: {
  page: number;
  limit: number;
  studentId?: string;
  status?: string;
  academicYear?: string;
}) {
  const qs = buildQuery(params);
  return useQuery({
    queryKey: ["feeDues", params],
    queryFn: async () => {
      const res = await apiFetch<StudentFeeDue[]>(`/api/fees/dues${qs}`);
      return { data: res.data, meta: res.meta as FeeListMeta };
    },
  });
}

export function useFeeDueQuery(id: string | null) {
  return useQuery({
    queryKey: ["feeDue", id],
    enabled: Boolean(id),
    queryFn: async () => {
      const res = await apiFetch<FeeDueDetail>(`/api/fees/dues/${id}`);
      return res.data;
    },
  });
}

export function useFeeCollectionsQuery(params: {
  page: number;
  limit: number;
  studentId?: string;
  fromDate?: string;
  toDate?: string;
  paymentMode?: string;
}) {
  const qs = buildQuery(params);
  return useQuery({
    queryKey: ["feeCollections", params],
    queryFn: async () => {
      const res = await apiFetch<FeeCollection[]>(
        `/api/fees/collections${qs}`,
      );
      return { data: res.data, meta: res.meta as FeeListMeta };
    },
  });
}

export function useFeeReceiptsQuery(params: {
  page: number;
  limit: number;
  studentId?: string;
  fromDate?: string;
  toDate?: string;
}) {
  const qs = buildQuery(params);
  return useQuery({
    queryKey: ["feeReceipts", params],
    queryFn: async () => {
      const res = await apiFetch<FeeReceiptRow[]>(`/api/fees/receipts${qs}`);
      return { data: res.data, meta: res.meta as FeeListMeta };
    },
  });
}

export function useOutstandingQuery(params: {
  page: number;
  limit: number;
  search?: string;
  className?: string;
  section?: string;
}) {
  const qs = buildQuery(params);
  return useQuery({
    queryKey: ["feeOutstanding", params],
    queryFn: async () => {
      const res = await apiFetch<OutstandingStudentRow[]>(
        `/api/fees/outstanding${qs}`,
      );
      return { data: res.data, meta: res.meta as FeeListMeta };
    },
  });
}

export function useFeeStatementQuery(studentId: string | null) {
  return useQuery({
    queryKey: ["feeStatement", studentId],
    enabled: Boolean(studentId),
    queryFn: async () => {
      const res = await apiFetch<FeeStatement>(
        `/api/fees/statement/${studentId}`,
      );
      return res.data;
    },
  });
}

export function useFeeAlertsQuery(params: {
  page: number;
  limit: number;
  status?: string;
  alertType?: string;
  studentId?: string;
}) {
  const qs = buildQuery(params);
  return useQuery({
    queryKey: ["feeAlerts", params],
    queryFn: async () => {
      const res = await apiFetch<FeeAlert[]>(`/api/fees/alerts${qs}`);
      return { data: res.data, meta: res.meta as FeeListMeta };
    },
  });
}