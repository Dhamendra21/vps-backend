import { FeeMovedNotice } from "@/components/admin/fees/fee-moved-notice";
import { AdminShell } from "@/components/admin/admin-shell";

export default function Page() {
  return (
    <AdminShell title="Payment alerts" subtitle="Moved to student profiles and unpaid list">
      <FeeMovedNotice topic="Fee due notices" />
    </AdminShell>
  );
}