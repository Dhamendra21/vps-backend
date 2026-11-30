"use client";

import { useParams, useSearchParams } from "next/navigation";

import { StudentProfileView } from "@/components/admin/students/student-profile-editor";

export function StudentProfilePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const studentId = typeof params.studentId === "string" ? params.studentId : "";
  const from = searchParams.get("from");

  if (!studentId) {
    return <p className="text-sm text-red-600">Missing student id.</p>;
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col">
    <StudentProfileView
      studentId={studentId}
      variant="page"
      backHref={
        from === "classes"
          ? "/dashboard/admin/students/classes"
          : from === "admissions"
            ? "/dashboard/admin/students/admissions"
            : from === "registrations"
              ? "/dashboard/admin/students/registrations"
            : from === "fees"
              ? "/dashboard/admin/fees/outstanding"
              : "/dashboard/admin/students/records"
      }
    />
    </div>
  );
}