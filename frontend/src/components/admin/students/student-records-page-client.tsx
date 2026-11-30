"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { StudentRecordsPage } from "@/components/admin/students/student-records-page";
import { adminStudentProfileHref } from "@/lib/admin-student-routes";

export function StudentRecordsPageClient() {
  const params = useSearchParams();
  const router = useRouter();
  const legacyOpen = params.get("studentId");

  useEffect(() => {
    if (legacyOpen) {
      router.replace(adminStudentProfileHref(legacyOpen, "records"));
    }
  }, [legacyOpen, router]);

  if (legacyOpen) {
    return <p className="text-sm text-gray-500">Opening student profile…</p>;
  }

  return <StudentRecordsPage />;
}