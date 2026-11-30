"use client";

import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api";
import type { SchoolClass, SchoolSection } from "@/types/student";

export type PublicClassOptions = {
  classes: Pick<SchoolClass, "id" | "name">[];
  sections: Pick<SchoolSection, "id" | "classId" | "name">[];
};

export function usePublicClassOptionsQuery() {
  return useQuery({
    queryKey: ["publicClassOptions"],
    queryFn: async () => {
      const res = await apiFetch<PublicClassOptions>(
        "/api/students/inquiries/public/class-options",
      );
      return res.data;
    },
    staleTime: 60_000,
  });
}