import Link from "next/link";

export function FeeMovedNotice({ topic }: { topic: string }) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <p className="text-sm text-gray-700">
        <strong className="text-[#0F2544]">{topic}</strong> are managed on each
        admitted student&apos;s profile — open{" "}
        <Link href="/dashboard/admin/students/classes" className="font-semibold text-amber-800 underline">
          Classes
        </Link>
        , pick a section, then click a student. Use{" "}
        <Link href="/dashboard/admin/fees/outstanding" className="font-semibold text-amber-800 underline">
          Unpaid students
        </Link>{" "}
        to find families who still owe fees.
      </p>
    </div>
  );
}