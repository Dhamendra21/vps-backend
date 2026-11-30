"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { classOverviewQueryKey } from "@/hooks/queries/use-classes-query";
import { apiFetch } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import type {
  CreateRegistrationInput,
  StudentRegistration,
  UpdateRegistrationInput,
} from "@/types/registration";

export function useCreateRegistrationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateRegistrationInput) => {
      const res = await apiFetch<StudentRegistration>(
        "/api/students/registrations",
        {
          method: "POST",
          body: JSON.stringify(body),
        },
      );
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["registrations"], exact: false });
    },
  });
}

export function useUpdateRegistrationMutation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: UpdateRegistrationInput) => {
      const res = await apiFetch<StudentRegistration>(
        `/api/students/registrations/${id}`,
        {
          method: "PATCH",
          body: JSON.stringify(body),
        },
      );
      return res.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["registrations"], exact: false });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.registration(id),
      });
      void queryClient.invalidateQueries({ queryKey: classOverviewQueryKey });
      void queryClient.invalidateQueries({ queryKey: ["classSectionDetail"] });
      void queryClient.invalidateQueries({ queryKey: ["studentProfile"] });
    },
  });
}
