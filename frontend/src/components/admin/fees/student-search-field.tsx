"use client";

import { useEffect, useState } from "react";

import { AuthField } from "@/components/auth-field";
import { useStudentRecordsQuery } from "@/hooks/queries/use-student-records-query";
import type { StudentRecord } from "@/types/student";

export function StudentSearchField({
  studentId,
  onSelect,
  label = "Student",
}: {
  studentId: string;
  onSelect: (row: StudentRecord | null) => void;
  label?: string;
}) {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(search.trim()), 350);
    return () => window.clearTimeout(t);
  }, [search]);

  const records = useStudentRecordsQuery({
    page: 1,
    limit: 12,
    search: debounced.length >= 2 ? debounced : undefined,
    lifecycle: "admitted",
  });

  const options = records.data?.data ?? [];

  return (
    <div className="space-y-2 sm:col-span-2">
      <AuthField
        label={`${label} search`}
        name="studentSearch"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Name, admission #, roll…"
        hint="Type at least 2 characters"
      />
      {studentId ? (
        <p className="text-xs text-gray-500">
          Selected student ID: <span className="font-mono">{studentId}</span>
        </p>
      ) : null}
      {debounced.length >= 2 ? (
        <ul className="max-h-40 space-y-1 overflow-y-auto rounded-xl border border-gray-100 bg-white p-2 text-sm">
          {records.isLoading ? (
            <li className="px-2 py-1 text-gray-500">Searching…</li>
          ) : options.length === 0 ? (
            <li className="px-2 py-1 text-gray-500">No students found</li>
          ) : (
            options.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  onClick={() => onSelect(row)}
                  className={`w-full rounded-lg px-2 py-1.5 text-left hover:bg-amber-50 ${
                    studentId === row.id ? "bg-amber-50 font-semibold" : ""
                  }`}
                >
                  {[row.firstName, row.lastName].filter(Boolean).join(" ")}
                  {row.admissionNumber ? (
                    <span className="ml-2 font-mono text-xs text-gray-500">
                      {row.admissionNumber}
                    </span>
                  ) : null}
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}