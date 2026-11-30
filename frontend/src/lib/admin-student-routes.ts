/** Admin full-page student profile. Optional `from` query for back navigation. */
export function adminStudentProfileHref(
  studentId: string,
  from?: string,
): string {
  const base = `/dashboard/admin/students/${encodeURIComponent(studentId)}`;
  if (!from) return base;
  return `${base}?from=${encodeURIComponent(from)}`;
}