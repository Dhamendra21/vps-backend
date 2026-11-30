import { and, eq, isNull, or, sql, type SQL } from "drizzle-orm";
import { db } from "../db/index.js";
import { schoolClasses, schoolSections } from "../db/schema/academic.js";
import { students } from "../db/schema/students.js";

export type ResolvedClassSectionLabels = {
  className: string;
  classId: string | null;
  sectionName: string;
  sectionId: string | null;
  /** Empty when UI section is "Unassigned". */
  sectionFilter: string;
};

export async function resolveClassSectionLabels(
  className: string,
  sectionUiLabel: string,
): Promise<ResolvedClassSectionLabels> {
  const sectionFilter =
    sectionUiLabel === "Unassigned" ? "" : sectionUiLabel.trim();

  const [schoolClass] = await db
    .select({ id: schoolClasses.id, name: schoolClasses.name })
    .from(schoolClasses)
    .where(eq(schoolClasses.name, className))
    .limit(1);

  let sectionId: string | null = null;
  let sectionName = sectionFilter;

  if (schoolClass && sectionFilter) {
    const [section] = await db
      .select({ id: schoolSections.id, name: schoolSections.name })
      .from(schoolSections)
      .where(
        and(
          eq(schoolSections.classId, schoolClass.id),
          eq(schoolSections.name, sectionFilter),
        ),
      )
      .limit(1);
    if (section) {
      sectionId = section.id;
      sectionName = section.name;
    }
  }

  return {
    className,
    classId: schoolClass?.id ?? null,
    sectionName,
    sectionId,
    sectionFilter,
  };
}

function normalizedEq(
  column: typeof students.className | typeof students.section,
  value: string,
): SQL {
  return sql`trim(lower(${column})) = trim(lower(${value}))`;
}

/** Match students in a class/section by catalog IDs and/or trimmed text labels. */
export function studentClassSectionWhere(
  resolved: ResolvedClassSectionLabels,
): SQL {
  const branches: SQL[] = [];

  if (resolved.classId && resolved.sectionId) {
    branches.push(
      and(
        eq(students.classId, resolved.classId),
        eq(students.sectionId, resolved.sectionId),
      )!,
    );
  }

  if (resolved.classId && resolved.sectionFilter && !resolved.sectionId) {
    branches.push(
      and(
        eq(students.classId, resolved.classId),
        normalizedEq(students.section, resolved.sectionFilter),
      )!,
    );
  }

  const className = resolved.className.trim();
  if (className) {
    if (resolved.sectionFilter) {
      branches.push(
        and(
          normalizedEq(students.className, className),
          normalizedEq(students.section, resolved.sectionFilter),
        )!,
      );
    } else {
      branches.push(
        and(
          normalizedEq(students.className, className),
          or(
            isNull(students.section),
            eq(students.section, ""),
            sql`trim(${students.section}) = ''`,
          )!,
        )!,
      );
    }
  }

  if (branches.length === 0) {
    return sql`false`;
  }

  return or(...branches)!;
}