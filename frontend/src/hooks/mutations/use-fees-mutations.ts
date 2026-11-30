"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api";

export function useCreateFeeHeadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      code: string;
      name: string;
      description?: string;
    }) => {
      const res = await apiFetch("/api/fees/heads", {
        method: "POST",
        body: JSON.stringify(body),
      });
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["feeHeads"] });
    },
  });
}

export function useUpdateFeeHeadMutation(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      code?: string;
      name?: string;
      description?: string;
      isActive?: boolean;
    }) => {
      const res = await apiFetch(`/api/fees/heads/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["feeHeads"] });
    },
  });
}

export function useCreateFeeDueMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const res = await apiFetch("/api/fees/dues", {
        method: "POST",
        body: JSON.stringify(body),
      });
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["feeDues"] });
      void qc.invalidateQueries({ queryKey: ["feeOutstanding"] });
      void qc.invalidateQueries({ queryKey: ["feeStatement"] });
    },
  });
}

export function useUpdateFeeDueMutation(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const res = await apiFetch(`/api/fees/dues/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["feeDues"] });
      void qc.invalidateQueries({ queryKey: ["feeDue", id] });
      void qc.invalidateQueries({ queryKey: ["feeOutstanding"] });
      void qc.invalidateQueries({ queryKey: ["feeStatement"] });
    },
  });
}

export function useCreateFeeCollectionMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const res = await apiFetch("/api/fees/collections", {
        method: "POST",
        body: JSON.stringify(body),
      });
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["feeCollections"] });
      void qc.invalidateQueries({ queryKey: ["feeReceipts"] });
      void qc.invalidateQueries({ queryKey: ["feeDues"] });
      void qc.invalidateQueries({ queryKey: ["feeOutstanding"] });
      void qc.invalidateQueries({ queryKey: ["feeAlerts"] });
      void qc.invalidateQueries({ queryKey: ["feeStatement"] });
    },
  });
}

export function useCreateFeeAlertMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const res = await apiFetch("/api/fees/alerts", {
        method: "POST",
        body: JSON.stringify(body),
      });
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["feeAlerts"] });
    },
  });
}

export function useUpdateFeeAlertMutation(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { status: "read" | "dismissed" }) => {
      const res = await apiFetch(`/api/fees/alerts/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["feeAlerts"] });
    },
  });
}

export function useGenerateOverdueAlertsMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await apiFetch("/api/fees/alerts/generate-overdue", {
        method: "POST",
        body: JSON.stringify({}),
      });
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["feeAlerts"] });
    },
  });
}

export function useGenerateDueRemindersMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await apiFetch("/api/fees/alerts/generate-due-reminders", {
        method: "POST",
        body: JSON.stringify({}),
      });
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["feeAlerts"] });
    },
  });
}