import "dotenv/config";
import fs from "node:fs";
import { hashPassword } from "better-auth/crypto";
import { and, eq } from "drizzle-orm";
import pg from "pg";

import { db, pool } from "../src/db/index.js";
import {
  academicYears,
  schoolClasses,
  schoolHouses,
  schoolSections,
  sectionStaffAssignments,
} from "../src/db/schema/academic.js";
import { account, user } from "../src/db/schema/auth.js";
import {
  feeCollectionAllocations,
  feeCollections,
  feeHeads,
  feePaymentAlerts,
  feeReceipts,
  studentFeeDueItems,
  studentFeeDues,
} from "../src/db/schema/fees.js";
import { staffLedgerEntries, staffMembers } from "../src/db/schema/staff.js";
import {
  studentAdmissions,
  studentBifurcations,
  studentInquiries,
  studentParents,
  studentRegistrations,
  students,
} from "../src/db/schema/students.js";
import { createId } from "../src/utils/ids.js";
import { ROLES } from "../src/utils/roles.js";

type DummyData = {
  academicYears: {
    code: string;
    label: string;
    startsOn: string;
    endsOn: string;
    isCurrent: boolean;
  }[];
  classes: { name: string; sortOrder: number; sections: string[] }[];
  houses: { name: string; color: string }[];
  staffMembers: {
    staffCode: string;
    firstName: string;
    lastName: string;
    designation: string;
    department: string | null;
    employmentType: "permanent" | "contract" | "part_time";
    isTeachingStaff: number;
    dateOfJoining: string;
    email: string | null;
    phone: string | null;
    gender: string | null;
    dateOfBirth: string | null;
    address: string | null;
    qualifications: string | null;
    subjectsTaught: string | null;
    baseSalaryPaise: number | null;
    status: "active" | "inactive" | "resigned";
  }[];
  sectionStaffAssignments: {
    className: string;
    section: string;
    staffCode: string;
    role: "class_teacher" | "subject_teacher" | "assistant";
    subject: string | null;
  }[];
  staffLedgerEntries: {
    staffCode: string;
    entryDate: string;
    entryType: "credit" | "debit";
    category:
      | "opening_balance"
      | "salary_payment"
      | "advance"
      | "deduction"
      | "bonus"
      | "reimbursement"
      | "adjustment";
    amountPaise: number;
    referenceNumber: string;
    description: string;
  }[];
  feeHeads: {
    code: string;
    name: string;
    description: string;
    isActive: number;
  }[];
  students: {
    key: string;
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    gender: string;
    bloodGroup: string;
    email: string;
    phone: string;
    addressLine1: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    academicYearCode: string;
    className: string;
    sectionName: string;
    houseName: string | null;
    stream: string | null;
    rollNumber: string | null;
    lifecycleStatus:
      | "inquiry"
      | "registered"
      | "admitted"
      | "transferred"
      | "left";
    recordStatus: "active" | "inactive" | "graduated" | "withdrawn";
    enrollmentStatus:
      | "not_enrolled"
      | "enrolled"
      | "transferred"
      | "graduated"
      | "left";
    departedAt?: string;
    departureReason?: string;
    inquiry: {
      inquiryNumber: string;
      inquirerName: string;
      email: string;
      phone: string;
      intendedClass: string;
      intendedStream?: string;
      notes: string;
      status: "open" | "converted" | "closed";
    };
    registration?: {
      registrationNumber: string;
      registrationDate: string;
      status: "pending" | "approved" | "rejected";
      remarks: string;
    };
    admission?: {
      admissionNumber: string;
      admissionDate: string;
      status: "active" | "completed" | "cancelled";
    };
    portalAccount?: {
      email: string;
      password: string;
      name: string;
    };
    bifurcations?: {
      fromClass: string | null;
      fromSection: string | null;
      fromStream: string | null;
      toClass: string;
      toSection: string | null;
      toStream: string | null;
      effectiveDate: string;
      reason: string;
    }[];
    parents: {
      relationship: "father" | "mother" | "guardian" | "other";
      firstName: string;
      lastName: string;
      email: string;
      phone: string;
      occupation: string;
      isPrimaryContact: boolean;
    }[];
  }[];
  feeDues: {
    dueNumber: string;
    studentKey: string;
    academicYear: string;
    term: string;
    dueDate: string;
    status: "pending" | "partial" | "paid" | "overdue" | "waived";
    totalAmountPaise: number;
    paidAmountPaise: number;
    notes: string;
    items: { feeHeadCode: string; label: string; amountPaise: number }[];
  }[];
  feeCollections: {
    collectionNumber: string;
    receiptNumber: string;
    studentKey: string;
    collectionDate: string;
    amountPaise: number;
    paymentMode: "cash" | "cheque" | "bank_transfer" | "upi_offline" | "other";
    referenceNumber: string;
    remarks: string;
    allocations: { dueNumber: string; amountPaise: number }[];
  }[];
  feePaymentAlerts: {
    studentKey: string;
    dueNumber: string;
    alertType: "due_reminder" | "overdue" | "payment_received" | "custom";
    severity: "info" | "warning" | "critical";
    status: "unread" | "read" | "dismissed";
    title: string;
    message: string;
    scheduledFor: string;
  }[];
};

async function assertDatabaseReachable(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is missing in .env");
  }
  const client = new pg.Client({
    connectionString: url,
    connectionTimeoutMillis: 8_000,
  });
  try {
    await client.connect();
    await client.query("select 1");
  } finally {
    await client.end().catch(() => undefined);
  }
}

async function ensureStudentUser(portal: {
  email: string;
  password: string;
  name: string;
}): Promise<string> {
  const [existing] = await db
    .select()
    .from(user)
    .where(eq(user.email, portal.email))
    .limit(1);

  if (existing) {
    return existing.id;
  }

  const userId = createId();
  const accountId = createId();
  const hashedPassword = await hashPassword(portal.password);
  const now = new Date();

  await db.transaction(async (tx) => {
    await tx.insert(user).values({
      id: userId,
      name: portal.name,
      email: portal.email,
      emailVerified: true,
      role: ROLES.STUDENT,
      banned: false,
      createdAt: now,
      updatedAt: now,
    });

    await tx.insert(account).values({
      id: accountId,
      accountId: userId,
      providerId: "credential",
      userId,
      password: hashedPassword,
      createdAt: now,
      updatedAt: now,
    });
  });

  return userId;
}

async function main(): Promise<void> {
  await assertDatabaseReachable();

  const jsonPath = new URL("./dummy-data.json", import.meta.url);
  const data = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as DummyData;

  const [adminUser] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.role, ROLES.ADMIN))
    .limit(1);
  const actorUserId = adminUser?.id ?? null;

  console.log("Seeding dummy school data from scripts/dummy-data.json...\n");

  const academicYearMap = new Map<string, string>();
  for (const item of data.academicYears) {
    const [existing] = await db
      .select()
      .from(academicYears)
      .where(eq(academicYears.code, item.code))
      .limit(1);

    if (existing) {
      academicYearMap.set(item.code, existing.id);
    } else {
      const id = createId();
      await db.insert(academicYears).values({ id, ...item });
      academicYearMap.set(item.code, id);
    }
  }
  console.log(`Academic years ready: ${academicYearMap.size}`);

  const classMap = new Map<string, string>();
  const sectionMap = new Map<string, string>();
  for (const cls of data.classes) {
    const [existingClass] = await db
      .select()
      .from(schoolClasses)
      .where(eq(schoolClasses.name, cls.name))
      .limit(1);

    let classId: string;
    if (existingClass) {
      classId = existingClass.id;
    } else {
      classId = createId();
      await db.insert(schoolClasses).values({
        id: classId,
        name: cls.name,
        sortOrder: cls.sortOrder,
      });
    }
    classMap.set(cls.name, classId);

    for (const secName of cls.sections) {
      const [existingSec] = await db
        .select()
        .from(schoolSections)
        .where(
          and(
            eq(schoolSections.classId, classId),
            eq(schoolSections.name, secName),
          ),
        )
        .limit(1);

      if (existingSec) {
        sectionMap.set(`${cls.name}::${secName}`, existingSec.id);
      } else {
        const secId = createId();
        await db.insert(schoolSections).values({
          id: secId,
          classId,
          name: secName,
        });
        sectionMap.set(`${cls.name}::${secName}`, secId);
      }
    }
  }
  console.log(
    `Classes ready: ${classMap.size}, Sections ready: ${sectionMap.size}`,
  );

  const houseMap = new Map<string, string>();
  for (const house of data.houses) {
    const [existing] = await db
      .select()
      .from(schoolHouses)
      .where(eq(schoolHouses.name, house.name))
      .limit(1);

    if (existing) {
      houseMap.set(house.name, existing.id);
    } else {
      const id = createId();
      await db.insert(schoolHouses).values({ id, ...house });
      houseMap.set(house.name, id);
    }
  }
  console.log(`Houses ready: ${houseMap.size}`);

  const staffMap = new Map<string, string>();
  for (const staff of data.staffMembers) {
    const [existing] = await db
      .select()
      .from(staffMembers)
      .where(eq(staffMembers.staffCode, staff.staffCode))
      .limit(1);

    if (existing) {
      staffMap.set(staff.staffCode, existing.id);
    } else {
      const id = createId();
      await db.insert(staffMembers).values({
        id,
        ...staff,
        registeredByUserId: actorUserId,
      });
      staffMap.set(staff.staffCode, id);
    }
  }
  console.log(`Staff members ready: ${staffMap.size}`);

  let assignmentCount = 0;
  for (const assign of data.sectionStaffAssignments) {
    const staffId = staffMap.get(assign.staffCode);
    if (!staffId) continue;

    const [existing] = await db
      .select()
      .from(sectionStaffAssignments)
      .where(
        and(
          eq(sectionStaffAssignments.className, assign.className),
          eq(sectionStaffAssignments.section, assign.section),
          eq(sectionStaffAssignments.staffId, staffId),
          eq(sectionStaffAssignments.role, assign.role),
        ),
      )
      .limit(1);

    if (!existing) {
      await db.insert(sectionStaffAssignments).values({
        id: createId(),
        className: assign.className,
        section: assign.section,
        staffId,
        role: assign.role,
        subject: assign.subject,
      });
      assignmentCount++;
    }
  }
  console.log(`Section-staff assignments inserted: ${assignmentCount}`);

  let ledgerCount = 0;
  for (const entry of data.staffLedgerEntries) {
    const staffId = staffMap.get(entry.staffCode);
    if (!staffId) continue;

    const [existing] = await db
      .select()
      .from(staffLedgerEntries)
      .where(
        and(
          eq(staffLedgerEntries.staffId, staffId),
          eq(staffLedgerEntries.referenceNumber, entry.referenceNumber),
        ),
      )
      .limit(1);

    if (!existing) {
      await db.insert(staffLedgerEntries).values({
        id: createId(),
        staffId,
        entryDate: entry.entryDate,
        entryType: entry.entryType,
        category: entry.category,
        amountPaise: entry.amountPaise,
        referenceNumber: entry.referenceNumber,
        description: entry.description,
        recordedByUserId: actorUserId,
      });
      ledgerCount++;
    }
  }
  console.log(`Staff ledger entries inserted: ${ledgerCount}`);

  const feeHeadMap = new Map<string, string>();
  for (const head of data.feeHeads) {
    const [existing] = await db
      .select()
      .from(feeHeads)
      .where(eq(feeHeads.code, head.code))
      .limit(1);

    if (existing) {
      feeHeadMap.set(head.code, existing.id);
    } else {
      const id = createId();
      await db.insert(feeHeads).values({ id, ...head });
      feeHeadMap.set(head.code, id);
    }
  }
  console.log(`Fee heads ready: ${feeHeadMap.size}`);

  const studentMap = new Map<string, string>();
  for (const s of data.students) {
    const [existingInquiry] = await db
      .select()
      .from(studentInquiries)
      .where(eq(studentInquiries.inquiryNumber, s.inquiry.inquiryNumber))
      .limit(1);

    let studentId = existingInquiry?.studentId ?? null;

    if (!studentId && s.admission?.admissionNumber) {
      const [existingByAdm] = await db
        .select({ id: students.id })
        .from(students)
        .where(eq(students.admissionNumber, s.admission.admissionNumber))
        .limit(1);
      studentId = existingByAdm?.id ?? null;
    }

    if (!studentId && s.registration?.registrationNumber) {
      const [existingByReg] = await db
        .select({ id: students.id })
        .from(students)
        .where(
          eq(students.registrationNumber, s.registration.registrationNumber),
        )
        .limit(1);
      studentId = existingByReg?.id ?? null;
    }

    const portalUserId = s.portalAccount
      ? await ensureStudentUser(s.portalAccount)
      : null;

    const father = s.parents.find((p) => p.relationship === "father");
    const mother = s.parents.find((p) => p.relationship === "mother");

    if (!studentId) {
      studentId = createId();
      await db.insert(students).values({
        id: studentId,
        userId: portalUserId,
        admissionNumber: s.admission?.admissionNumber ?? null,
        registrationNumber: s.registration?.registrationNumber ?? null,
        rollNumber: s.rollNumber,
        firstName: s.firstName,
        lastName: s.lastName,
        dateOfBirth: s.dateOfBirth,
        gender: s.gender,
        bloodGroup: s.bloodGroup,
        recordStatus: s.recordStatus,
        enrollmentStatus: s.enrollmentStatus,
        lifecycleStatus: s.lifecycleStatus,
        email: s.email,
        phone: s.phone,
        addressLine1: s.addressLine1,
        city: s.city,
        state: s.state,
        postalCode: s.postalCode,
        country: s.country,
        address: `${s.addressLine1}, ${s.city}, ${s.state} ${s.postalCode}`,
        admissionDate: s.admission?.admissionDate ?? null,
        academicYearId: academicYearMap.get(s.academicYearCode) ?? null,
        classId: classMap.get(s.className) ?? null,
        sectionId: sectionMap.get(`${s.className}::${s.sectionName}`) ?? null,
        houseId: s.houseName ? (houseMap.get(s.houseName) ?? null) : null,
        className: s.className,
        section: s.sectionName,
        stream: s.stream,
        academicYear: s.academicYearCode,
        fatherName: father
          ? `${father.firstName} ${father.lastName}`
          : null,
        motherName: mother
          ? `${mother.firstName} ${mother.lastName}`
          : null,
        departedAt: s.departedAt ?? null,
        departureReason: s.departureReason ?? null,
        createdByUserId: actorUserId,
        updatedByUserId: actorUserId,
      });
    }

    studentMap.set(s.key, studentId);

    const existingParents = await db
      .select({ id: studentParents.id })
      .from(studentParents)
      .where(eq(studentParents.studentId, studentId))
      .limit(1);

    if (existingParents.length === 0) {
      for (const p of s.parents) {
        await db.insert(studentParents).values({
          id: createId(),
          studentId,
          relationship: p.relationship,
          firstName: p.firstName,
          lastName: p.lastName,
          email: p.email,
          phone: p.phone,
          occupation: p.occupation,
          addressLine1: s.addressLine1,
          city: s.city,
          state: s.state,
          postalCode: s.postalCode,
          country: s.country,
          isPrimaryContact: p.isPrimaryContact,
        });
      }
    }

    let inquiryId = existingInquiry?.id ?? null;
    if (!inquiryId) {
      inquiryId = createId();
      await db.insert(studentInquiries).values({
        id: inquiryId,
        inquiryNumber: s.inquiry.inquiryNumber,
        studentId,
        inquirerName: s.inquiry.inquirerName,
        email: s.inquiry.email,
        phone: s.inquiry.phone,
        intendedClass: s.inquiry.intendedClass,
        intendedStream: s.inquiry.intendedStream ?? null,
        academicYear: s.academicYearCode,
        notes: s.inquiry.notes,
        status: s.inquiry.status,
        createdByUserId: actorUserId,
      });
    }

    let registrationId: string | null = null;
    if (s.registration) {
      const [existingReg] = await db
        .select()
        .from(studentRegistrations)
        .where(
          eq(
            studentRegistrations.registrationNumber,
            s.registration.registrationNumber,
          ),
        )
        .limit(1);

      if (existingReg) {
        registrationId = existingReg.id;
      } else {
        registrationId = createId();
        await db.insert(studentRegistrations).values({
          id: registrationId,
          registrationNumber: s.registration.registrationNumber,
          studentId,
          inquiryId,
          registrationDate: s.registration.registrationDate,
          status: s.registration.status,
          remarks: s.registration.remarks,
          registeredByUserId: actorUserId,
        });
      }
    }

    if (s.admission) {
      const [existingAdm] = await db
        .select()
        .from(studentAdmissions)
        .where(
          eq(studentAdmissions.admissionNumber, s.admission.admissionNumber),
        )
        .limit(1);

      if (!existingAdm) {
        await db.insert(studentAdmissions).values({
          id: createId(),
          admissionNumber: s.admission.admissionNumber,
          studentId,
          registrationId,
          admissionDate: s.admission.admissionDate,
          className: s.className,
          section: s.sectionName,
          stream: s.stream,
          academicYear: s.academicYearCode,
          status: s.admission.status,
          admittedByUserId: actorUserId,
        });
      }
    }

    if (s.bifurcations?.length) {
      for (const b of s.bifurcations) {
        const [existingBif] = await db
          .select()
          .from(studentBifurcations)
          .where(
            and(
              eq(studentBifurcations.studentId, studentId),
              eq(studentBifurcations.effectiveDate, b.effectiveDate),
              eq(studentBifurcations.toClass, b.toClass),
            ),
          )
          .limit(1);

        if (!existingBif) {
          await db.insert(studentBifurcations).values({
            id: createId(),
            studentId,
            fromClass: b.fromClass,
            fromSection: b.fromSection,
            fromStream: b.fromStream,
            toClass: b.toClass,
            toSection: b.toSection,
            toStream: b.toStream,
            effectiveDate: b.effectiveDate,
            reason: b.reason,
            recordedByUserId: actorUserId,
          });
        }
      }
    }
  }
  console.log(`Students ready: ${studentMap.size}`);

  const dueMap = new Map<string, string>();
  for (const due of data.feeDues) {
    const studentId = studentMap.get(due.studentKey);
    if (!studentId) continue;

    const [existing] = await db
      .select()
      .from(studentFeeDues)
      .where(eq(studentFeeDues.dueNumber, due.dueNumber))
      .limit(1);

    if (existing) {
      dueMap.set(due.dueNumber, existing.id);
      continue;
    }

    const dueId = createId();
    await db.transaction(async (tx) => {
      await tx.insert(studentFeeDues).values({
        id: dueId,
        dueNumber: due.dueNumber,
        studentId,
        academicYear: due.academicYear,
        term: due.term,
        dueDate: due.dueDate,
        status: due.status,
        totalAmountPaise: due.totalAmountPaise,
        paidAmountPaise: due.paidAmountPaise,
        notes: due.notes,
        createdByUserId: actorUserId,
      });

      for (const item of due.items) {
        await tx.insert(studentFeeDueItems).values({
          id: createId(),
          dueId,
          feeHeadId: feeHeadMap.get(item.feeHeadCode) ?? null,
          label: item.label,
          amountPaise: item.amountPaise,
        });
      }
    });
    dueMap.set(due.dueNumber, dueId);
  }
  console.log(`Fee dues ready: ${dueMap.size}`);

  let collectionCount = 0;
  for (const col of data.feeCollections) {
    const studentId = studentMap.get(col.studentKey);
    if (!studentId) continue;

    const [existing] = await db
      .select()
      .from(feeCollections)
      .where(eq(feeCollections.collectionNumber, col.collectionNumber))
      .limit(1);

    if (existing) continue;

    const collectionId = createId();
    await db.transaction(async (tx) => {
      await tx.insert(feeCollections).values({
        id: collectionId,
        collectionNumber: col.collectionNumber,
        studentId,
        collectionDate: col.collectionDate,
        amountPaise: col.amountPaise,
        paymentMode: col.paymentMode,
        referenceNumber: col.referenceNumber,
        remarks: col.remarks,
        status: "completed",
        collectedByUserId: actorUserId,
      });

      for (const alloc of col.allocations) {
        const dueId = dueMap.get(alloc.dueNumber);
        if (!dueId) continue;
        await tx.insert(feeCollectionAllocations).values({
          id: createId(),
          collectionId,
          dueId,
          amountPaise: alloc.amountPaise,
        });
      }

      await tx.insert(feeReceipts).values({
        id: createId(),
        receiptNumber: col.receiptNumber,
        collectionId,
        studentId,
        issueDate: col.collectionDate,
        amountPaise: col.amountPaise,
        paymentMode: col.paymentMode,
        referenceNumber: col.referenceNumber,
        remarks: col.remarks,
        issuedByUserId: actorUserId,
      });
    });
    collectionCount++;
  }
  console.log(`Fee collections & receipts inserted: ${collectionCount}`);

  let alertCount = 0;
  for (const alert of data.feePaymentAlerts) {
    const studentId = studentMap.get(alert.studentKey);
    const dueId = dueMap.get(alert.dueNumber) ?? null;
    if (!studentId) continue;

    const [existing] = await db
      .select()
      .from(feePaymentAlerts)
      .where(
        and(
          eq(feePaymentAlerts.studentId, studentId),
          eq(feePaymentAlerts.alertType, alert.alertType),
          eq(feePaymentAlerts.title, alert.title),
        ),
      )
      .limit(1);

    if (!existing) {
      await db.insert(feePaymentAlerts).values({
        id: createId(),
        studentId,
        dueId,
        alertType: alert.alertType,
        severity: alert.severity,
        status: alert.status,
        title: alert.title,
        message: alert.message,
        scheduledFor: alert.scheduledFor,
        createdByUserId: actorUserId,
        readAt: alert.status === "read" ? new Date() : null,
        smsStatus: "skipped",
      });
      alertCount++;
    }
  }
  console.log(`Fee payment alerts inserted: ${alertCount}`);

  console.log("\nDummy data seed completed successfully!");
  console.log("Student portal logins created (password: Student@123456):");
  console.log("  - aarav.sharma@student.school.local");
  console.log("  - diya.patel@student.school.local");
}

main()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Dummy seed failed:", message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
