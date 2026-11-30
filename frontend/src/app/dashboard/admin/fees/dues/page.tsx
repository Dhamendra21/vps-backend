import { FeeMovedNotice } from "@/components/admin/fees/fee-moved-notice";
import { AdminShell } from "@/components/admin/admin-shell";

export default function Page() {
  return (
    <AdminShell title="Student dues" subtitle="Moved to student profiles">
      <FeeMovedNotice topic="Student dues and payments" />
    </AdminShell>
  );
}