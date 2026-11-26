export type WorkerRole = 'Teacher' | 'Admin Staff' | 'Security' | 'Support Staff';

export interface SalaryPayment {
  id: string;
  amount: number;
  date: string;
  note: string;
  paidBy: string;
}

export interface Worker {
  id: string;
  name: string;
  role: WorkerRole;
  subjectOrDept: string;
  phone: string;
  photoUrl?: string;
  monthlySalary: number;
  amountPaid: number;
  billBalance: number;
  lastPaidAt: string | null;
  paymentHistory: SalaryPayment[];
}

export interface ParentDocument {
  id: string;
  title: string;
  docType: 'Parent ID' | 'Birth Certificate' | 'Admission Form' | 'Medical Record' | 'Other';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  dataUrl: string;
}

export interface Student {
  id: string;
  name: string;
  gradeClass: string;
  parentName: string;
  parentPhone: string;
  passportPhotoUrl?: string;
  totalFees: number;
  feesPaid: number;
  feeBalance: number;
  enrolledAt: string;
  documents: ParentDocument[];
}

export interface HeadmasterDocument {
  id: string;
  title: string;
  category: 'Policy' | 'Circular' | 'Staff Memo' | 'Inspection' | 'Financial';
  notes: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  dataUrl: string;
}

export interface TodayLesson {
  id: string;
  periodTime: string;
  classGrade: string;
  subject: string;
  teacherName: string;
  topic: string;
  status: 'Upcoming' | 'In Progress' | 'Completed';
}

export interface AutoMessage {
  id: string;
  recipientGroup: 'All Parents' | 'All Workers' | 'Specific Parent' | 'Specific Worker';
  recipientCount: number;
  recipientSummary: string;
  channel: 'SMS' | 'WhatsApp' | 'App Alert';
  subject: string;
  body: string;
  sentAt: string;
  status: 'Delivered';
}

export interface MomoPayment {
  id: string;
  reference: string;
  studentId: string;
  studentName: string;
  gradeClass: string;
  parentName: string;
  parentMomoNumber: string;
  headmasterMomoNumber: string;
  network: 'MTN MoMo' | 'Telecel Cash' | 'AT Money';
  amount: number;
  paidAt: string;
}

export interface HeadmasterNotification {
  id: string;
  type: 'momo_payment' | 'system' | 'message_sent';
  title: string;
  message: string;
  amount?: number;
  studentName?: string;
  parentName?: string;
  reference?: string;
  createdAt: string;
  read: boolean;
}

export interface BellSchedule {
  schoolStart: string;
  firstBreak: string;
  secondBreak: string;
  closeTime: string;
}

export interface SchoolSettings {
  schoolName: string;
  headmasterName: string;
  headmasterPhotoUrl?: string;
  headmasterPhone: string;
  headmasterMomoNumber: string;
  momoNetwork: 'MTN MoMo' | 'Telecel Cash' | 'AT Money';
  currency: string;
  schedule: BellSchedule;
}

export interface SchoolState {
  settings: SchoolSettings;
  workers: Worker[];
  students: Student[];
  headmasterDocs: HeadmasterDocument[];
  lessons: TodayLesson[];
  messages: AutoMessage[];
  momoPayments: MomoPayment[];
  notifications: HeadmasterNotification[];
}
