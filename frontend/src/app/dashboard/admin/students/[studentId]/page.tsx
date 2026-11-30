import { Suspense } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import { StudentProfilePage } from "@/components/admin/students/student-profile-page";

export default function AdminStudentProfileRoutePage() {
  return (
    <AdminShell
      title="Student profile"
      subtitle="Details, parents, fees, and enrollment actions"
      contentFill
    >
      <Suspense fallback={<p className="text-sm text-gray-500">Loading…</p>}>
        <StudentProfilePage />
      </Suspense>
    </AdminShell>
  );
}