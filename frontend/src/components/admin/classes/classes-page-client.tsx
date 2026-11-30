"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { ClassesPage } from "@/components/admin/classes/classes-page";
import { adminStudentProfileHref } from "@/lib/admin-student-routes";

export function ClassesPageClient() {
  const params = useSearchParams();
  const router = useRouter();
  const studentId = params.get("studentId");

  useEffect(() => {
    if (studentId) {
      router.replace(adminStudentProfileHref(studentId, "classes"));
    }
  }, [studentId, router]);

  if (studentId) {
    return <p className="text-sm text-gray-500">Opening student profile…</p>;
  }

  return <ClassesPage />;
}