import { Suspense } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import { StudentRecordsPageClient } from "@/components/admin/students/student-records-page-client";

export default function AdminStudentRecordsPage() {
  return (
    <AdminShell
      title="All students"
      subtitle="Search any student and open their full profile page"
    >
      <Suspense fallback={<p className="text-sm text-gray-500">Loading…</p>}>
        <StudentRecordsPageClient />
      </Suspense>
    </AdminShell>
  );
}