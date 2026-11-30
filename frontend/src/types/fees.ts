export type FeeHead = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type FeeDueStatus =
  | "pending"
  | "partial"
  | "paid"
  | "overdue"
  | "waived";

export type FeeDueStudentSummary = {
  id: string;
  firstName: string;
  lastName: string;
  admissionNumber: string | null;
  className: string | null;
  section: string | null;
};

export type StudentFeeDue = {
  id: string;
  dueNumber: string;
  studentId: string;
  academicYear: string | null;
  term: string | null;
  dueDate: string;
  status: FeeDueStatus;
  totalAmountPaise: number;
  paidAmountPaise: number;
  outstandingPaise: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  student?: FeeDueStudentSummary;
};

export type FeeDueItem = {
  id: string;
  dueId: string;
  feeHeadId: string | null;
  label: string;
  amountPaise: number;
};

export type FeeDueDetail = StudentFeeDue & { items: FeeDueItem[] };

export type FeePaymentMode =
  | "cash"
  | "cheque"
  | "bank_transfer"
  | "upi_offline"
  | "other";

export type FeeCollection = {
  id: string;
  collectionNumber: string;
  studentId: string;
  collectionDate: string;
  amountPaise: number;
  paymentMode: FeePaymentMode;
  referenceNumber: string | null;
  remarks: string | null;
  status: "completed" | "voided";
  createdAt: string;
  student?: {
    id: string;
    firstName: string;
    lastName: string;
    admissionNumber: string | null;
  };
};

export type FeeReceiptRow = {
  receipt: {
    id: string;
    receiptNumber: string;
    collectionId: string;
    studentId: string;
    issueDate: string;
    amountPaise: number;
    paymentMode: FeePaymentMode;
    referenceNumber: string | null;
    remarks: string | null;
    createdAt: string;
  };
  student: {
    firstName: string;
    lastName: string;
    admissionNumber: string | null;
    rollNumber: string | null;
  };
};

export type OutstandingStudentRow = {
  studentId: string;
  firstName: string;
  lastName: string;
  className: string | null;
  section: string | null;
  admissionNumber: string | null;
  rollNumber: string | null;
  outstandingPaise: number;
  openDueCount: number;
  contactPhone: string | null;
  contactEmail: string | null;
};

export type FeeAlert = {
  id: string;
  studentId: string;
  dueId: string | null;
  alertType: string;
  severity: string;
  status: string;
  title: string;
  message: string;
  scheduledFor: string | null;
  createdAt: string;
};

export type FeeStatement = {
  student: {
    id: string;
    firstName: string;
    lastName: string;
    admissionNumber: string | null;
    rollNumber: string | null;
    className: string | null;
    section: string | null;
  };
  summary: {
    totalDuePaise: number;
    totalPaidPaise: number;
    outstandingPaise: number;
  };
  timeline: Array<Record<string, unknown>>;
  dues: StudentFeeDue[];
  collections: FeeCollection[];
};