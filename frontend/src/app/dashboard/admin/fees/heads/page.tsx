import { FeeHeadsPage } from "@/components/admin/fees/fee-heads-page";
import { AdminShell } from "@/components/admin/admin-shell";

export default function Page() {
  return (
    <AdminShell title="Fee heads" subtitle="Fee types for student dues">
      <FeeHeadsPage />
    </AdminShell>
  );
}