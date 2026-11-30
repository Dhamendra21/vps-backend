import { FeeOutstandingPage } from "@/components/admin/fees/fee-outstanding-page";
import { AdminShell } from "@/components/admin/admin-shell";

export default function Page() {
  return (
    <AdminShell
      title="Unpaid students"
      subtitle="Follow up with families — fee details are managed on each student profile"
    >
      <FeeOutstandingPage />
    </AdminShell>
  );
}