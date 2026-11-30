"use client";

import Link from "next/link";
import { useMemo } from "react";

import { AuthSelect } from "@/components/auth-field";
import { usePublicClassOptionsQuery } from "@/hooks/queries/use-public-class-options-query";
import { useAcademicOptionsQuery } from "@/hooks/queries/use-student-records-query";
import type { AcademicOptions } from "@/types/student";

export function matchClassSectionIds(
  academic: AcademicOptions | undefined,
  className: string | null | undefined,
  sectionName: string | null | undefined,
): { classId: string; sectionId: string } | null {
  if (!academic || !className?.trim()) return null;
  const cn = className.trim().toLowerCase();
  const schoolClass = academic.classes.find(
    (c) => c.name.trim().toLowerCase() === cn,
  );
  if (!schoolClass) return null;
  if (!sectionName?.trim()) return null;
  const sn = sectionName.trim().toLowerCase();
  const section = academic.sections.find(
    (s) =>
      s.classId === schoolClass.id &&
      s.name.trim().toLowerCase() === sn,
  );
  if (!section) return null;
  return { classId: schoolClass.id, sectionId: section.id };
}

type ClassSectionPickerProps = {
  classId: string;
  sectionId: string;
  onClassChange: (classId: string) => void;
  onSectionChange: (sectionId: string) => void;
  required?: boolean;
  /** Admin uses authenticated academic-options; public uses unauthenticated catalog. */
  source?: "admin" | "public";
};

export function ClassSectionPicker({
  classId,
  sectionId,
  onClassChange,
  onSectionChange,
  required = true,
  source = "admin",
}: ClassSectionPickerProps) {
  const academic = useAcademicOptionsQuery({ enabled: source === "admin" });
  const publicOptions = usePublicClassOptionsQuery();

  const isLoading =
    source === "admin" ? academic.isLoading : publicOptions.isLoading;

  const classes =
    source === "admin"
      ? (academic.data?.classes ?? [])
      : (publicOptions.data?.classes ?? []);

  const allSections =
    source === "admin"
      ? (academic.data?.sections ?? [])
      : (publicOptions.data?.sections ?? []);

  const sectionsForClass = useMemo(() => {
    if (!classId) return [];
    return allSections.filter((s) => s.classId === classId);
  }, [allSections, classId]);

  const classOptions = [
    { value: "", label: "Select class…" },
    ...classes.map((c) => ({ value: c.id, label: c.name })),
  ];

  const sectionOptions = [
    { value: "", label: "Select section…" },
    ...sectionsForClass.map((s) => ({ value: s.id, label: s.name })),
  ];

  if (isLoading) {
    return <p className="text-sm text-gray-500">Loading classes…</p>;
  }

  if (classes.length === 0) {
    if (source === "public") {
      return (
        <p className="text-sm text-white/90">
          Class options are not available yet. Please call the school office.
        </p>
      );
    }
    return (
      <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:col-span-2">
        No classes defined yet.{" "}
        <Link
          href="/dashboard/admin/students/classes"
          className="font-semibold underline"
        >
          Create classes and sections
        </Link>{" "}
        before enrolling students.
      </p>
    );
  }

  return (
    <>
      <AuthSelect
        label="Class"
        name="classId"
        required={required}
        value={classId}
        onChange={(e) => {
          onClassChange(e.target.value);
          onSectionChange("");
        }}
        options={classOptions}
      />
      <AuthSelect
        label="Section"
        name="sectionId"
        required={required}
        value={sectionId}
        disabled={!classId}
        onChange={(e) => onSectionChange(e.target.value)}
        options={sectionOptions}
      />
      {classId && sectionsForClass.length === 0 ? (
        <p className="text-xs text-amber-800 sm:col-span-2">
          This class has no sections. Add a section under{" "}
          <Link
            href="/dashboard/admin/students/classes"
            className="font-semibold underline"
          >
            Classes
          </Link>{" "}
          first.
        </p>
      ) : null}
    </>
  );
}