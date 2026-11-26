import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import type {
  AutoMessage,
  HeadmasterDocument,
  HeadmasterNotification,
  MomoPayment,
  ParentDocument,
  SchoolState,
  Student,
  TodayLesson,
  Worker,
} from './src/types/school.ts';

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'school-db.json');

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function normalizePhone(value: string): string {
  return value.replace(/[^0-9+]/g, '');
}

function createInitialState(): SchoolState {
  const now = new Date();
  const isoNow = now.toISOString();
  const earlierToday = new Date(now.getTime() - 1000 * 60 * 95).toISOString();

  return {
    settings: {
      schoolName: 'Ghana Schools',
      headmasterName: 'Mr. Samuel Boateng',
      headmasterPhone: '024 555 0199',
      headmasterMomoNumber: '024 555 0199',
      momoNetwork: 'MTN MoMo',
      currency: 'GHS',
      schedule: {
        schoolStart: '07:45',
        firstBreak: '09:30',
        secondBreak: '12:00',
        closeTime: '14:30',
      },
    },
    workers: [
      {
        id: 'wrk_1',
        name: 'Kwame Mensah',
        role: 'Teacher',
        subjectOrDept: 'Mathematics & Science',
        phone: '024 318 4401',
        monthlySalary: 3200,
        amountPaid: 1200,
        billBalance: 2000,
        lastPaidAt: earlierToday,
        paymentHistory: [
          {
            id: 'pay_seed_1',
            amount: 1200,
            date: earlierToday,
            note: 'Mid-month advance transfer',
            paidBy: 'Mr. Samuel Boateng',
          },
        ],
      },
      {
        id: 'wrk_2',
        name: 'Abena Osei',
        role: 'Teacher',
        subjectOrDept: 'English & Literature',
        phone: '055 219 8832',
        monthlySalary: 2950,
        amountPaid: 2950,
        billBalance: 0,
        lastPaidAt: earlierToday,
        paymentHistory: [
          {
            id: 'pay_seed_2',
            amount: 2950,
            date: earlierToday,
            note: 'Full monthly salary settlement',
            paidBy: 'Mr. Samuel Boateng',
          },
        ],
      },
      {
        id: 'wrk_3',
        name: 'Daniel Appiah',
        role: 'Teacher',
        subjectOrDept: 'ICT & Social Studies',
        phone: '020 774 1920',
        monthlySalary: 2800,
        amountPaid: 800,
        billBalance: 2000,
        lastPaidAt: earlierToday,
        paymentHistory: [
          {
            id: 'pay_seed_3',
            amount: 800,
            date: earlierToday,
            note: 'First salary installment',
            paidBy: 'Mr. Samuel Boateng',
          },
        ],
      },
      {
        id: 'wrk_4',
        name: 'Grace Tetteh',
        role: 'Admin Staff',
        subjectOrDept: 'Admissions & Records',
        phone: '024 902 5541',
        monthlySalary: 2200,
        amountPaid: 1000,
        billBalance: 1200,
        lastPaidAt: earlierToday,
        paymentHistory: [
          {
            id: 'pay_seed_4',
            amount: 1000,
            date: earlierToday,
            note: 'Part salary payment',
            paidBy: 'Mr. Samuel Boateng',
          },
        ],
      },
    ],
    students: [
      {
        id: 'stu_1',
        name: 'Kofi Owusu',
        gradeClass: 'Basic 6A',
        parentName: 'Mrs. Akosua Owusu',
        parentPhone: '024 612 3309',
        totalFees: 1500,
        feesPaid: 1000,
        feeBalance: 500,
        enrolledAt: earlierToday,
        documents: [
          {
            id: 'doc_stu_1',
            title: 'Parent Ghana Card Verification',
            docType: 'Parent ID',
            fileName: 'akosua_owusu_id_summary.txt',
            mimeType: 'text/plain',
            sizeBytes: 184,
            uploadedAt: earlierToday,
            dataUrl:
              'data:text/plain;charset=utf-8,' +
              encodeURIComponent(
                'Parent Name: Mrs. Akosua Owusu\nPhone: 024 612 3309\nStudent: Kofi Owusu (Basic 6A)\nID Verified by Admissions Office.'
              ),
          },
        ],
      },
      {
        id: 'stu_2',
        name: 'Ama Serwaa',
        gradeClass: 'Basic 5B',
        parentName: 'Mr. Isaac Serwaa',
        parentPhone: '054 881 7742',
        totalFees: 1400,
        feesPaid: 1400,
        feeBalance: 0,
        enrolledAt: earlierToday,
        documents: [
          {
            id: 'doc_stu_2',
            title: 'Admission & Guardian Form',
            docType: 'Admission Form',
            fileName: 'ama_serwaa_admission.txt',
            mimeType: 'text/plain',
            sizeBytes: 168,
            uploadedAt: earlierToday,
            dataUrl:
              'data:text/plain;charset=utf-8,' +
              encodeURIComponent(
                'Student: Ama Serwaa\nClass: Basic 5B\nGuardian: Mr. Isaac Serwaa (054 881 7742)\nEmergency Contact Verified.'
              ),
          },
        ],
      },
      {
        id: 'stu_3',
        name: 'Yaw Frimpong',
        gradeClass: 'JHS 1A',
        parentName: 'Madam Beatrice Frimpong',
        parentPhone: '027 409 1125',
        totalFees: 1800,
        feesPaid: 600,
        feeBalance: 1200,
        enrolledAt: earlierToday,
        documents: [],
      },
    ],
    headmasterDocs: [
      {
        id: 'hdoc_1',
        title: 'Term 2 School Fees & MoMo Collection Policy',
        category: 'Financial',
        notes: 'All parent MoMo payments go strictly to the Headmaster MoMo line for automated receipting.',
        fileName: 'term2_momo_policy.txt',
        mimeType: 'text/plain',
        sizeBytes: 240,
        uploadedAt: earlierToday,
        dataUrl:
          'data:text/plain;charset=utf-8,' +
          encodeURIComponent(
            'GHANA SCHOOLS — HEADMASTER OFFICE\nTerm 2 MoMo Fee Policy\nOfficial MoMo Number: 024 555 0199 (MTN MoMo)\nEvery parent transfer generates an instant notification in the Headmaster Control Room.'
          ),
      },
      {
        id: 'hdoc_2',
        title: 'Daily Break & Closing Bell Circular',
        category: 'Circular',
        notes: 'First Break at 09:30, Second Break at 12:00, School Closing Time at 14:30.',
        fileName: 'daily_bell_circular.txt',
        mimeType: 'text/plain',
        sizeBytes: 215,
        uploadedAt: earlierToday,
        dataUrl:
          'data:text/plain;charset=utf-8,' +
          encodeURIComponent(
            'DAILY SCHOOL TIMETABLE CIRCULAR\n07:45 Morning Assembly\n09:30 First Break\n12:00 Second Break\n14:30 Close Time\nAll teachers must conclude lessons promptly at the bell.'
          ),
      },
    ],
    lessons: [
      {
        id: 'les_1',
        periodTime: '08:00 - 09:30',
        classGrade: 'Basic 6A',
        subject: 'Mathematics',
        teacherName: 'Kwame Mensah',
        topic: 'Fractions, Percentages & Word Problems',
        status: 'In Progress',
      },
      {
        id: 'les_2',
        periodTime: '09:50 - 12:00',
        classGrade: 'Basic 5B',
        subject: 'English Language',
        teacherName: 'Abena Osei',
        topic: 'Reading Comprehension & Essay Structure',
        status: 'Upcoming',
      },
      {
        id: 'les_3',
        periodTime: '12:40 - 14:30',
        classGrade: 'JHS 1A',
        subject: 'ICT',
        teacherName: 'Daniel Appiah',
        topic: 'Spreadsheets & Basic Data Entry',
        status: 'Upcoming',
      },
    ],
    messages: [
      {
        id: 'msg_1',
        recipientGroup: 'All Parents',
        recipientCount: 3,
        recipientSummary: 'All 3 enrolled parents',
        channel: 'SMS',
        subject: 'Term 2 Fee Reminder & MoMo Line',
        body: 'Dear Parents, kindly pay remaining Term 2 fees via MTN MoMo to Headmaster number 024 555 0199 with your child name as reference.',
        sentAt: earlierToday,
        status: 'Delivered',
      },
    ],
    momoPayments: [
      {
        id: 'momo_1',
        reference: 'MM-2026-410829',
        studentId: 'stu_1',
        studentName: 'Kofi Owusu',
        gradeClass: 'Basic 6A',
        parentName: 'Mrs. Akosua Owusu',
        parentMomoNumber: '024 612 3309',
        headmasterMomoNumber: '024 555 0199',
        network: 'MTN MoMo',
        amount: 500,
        paidAt: earlierToday,
      },
    ],
    notifications: [
      {
        id: 'notif_1',
        type: 'momo_payment',
        title: 'MoMo School Fees Paid',
        message: 'Mrs. Akosua Owusu (024 612 3309) paid GHS 500.00 for Kofi Owusu (Basic 6A) to Headmaster MoMo 024 555 0199.',
        amount: 500,
        studentName: 'Kofi Owusu',
        parentName: 'Mrs. Akosua Owusu',
        reference: 'MM-2026-410829',
        createdAt: isoNow,
        read: false,
      },
    ],
  };
}

function loadState(): SchoolState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialState();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as SchoolState;
    if (parsed.settings?.schoolName === 'Oakridge Academy') {
      parsed.settings.schoolName = 'Ghana Schools';
      fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), 'utf-8');
    }
    return parsed;
  } catch {
    const fallback = createInitialState();
    fs.writeFileSync(DB_FILE, JSON.stringify(fallback, null, 2), 'utf-8');
    return fallback;
  }
}

function saveState(state: SchoolState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Full state endpoint
  app.get('/api/state', (_req, res) => {
    const state = loadState();
    res.json(state);
  });

  // Update school & headmaster settings (including Headmaster MoMo number & bell times)
  app.patch('/api/settings', (req, res) => {
    const state = loadState();
    const {
      schoolName,
      headmasterName,
      headmasterPhotoUrl,
      headmasterPhone,
      headmasterMomoNumber,
      momoNetwork,
      currency,
      schedule,
    } = req.body ?? {};

    if (typeof schoolName === 'string' && schoolName.trim()) {
      state.settings.schoolName = schoolName.trim();
    }
    if (typeof headmasterName === 'string' && headmasterName.trim()) {
      state.settings.headmasterName = headmasterName.trim();
    }
    if (typeof headmasterPhotoUrl === 'string') {
      state.settings.headmasterPhotoUrl = headmasterPhotoUrl || undefined;
    }
    if (typeof headmasterPhone === 'string' && headmasterPhone.trim()) {
      state.settings.headmasterPhone = headmasterPhone.trim();
    }
    if (typeof headmasterMomoNumber === 'string' && headmasterMomoNumber.trim()) {
      state.settings.headmasterMomoNumber = headmasterMomoNumber.trim();
    }
    if (momoNetwork === 'MTN MoMo' || momoNetwork === 'Telecel Cash' || momoNetwork === 'AT Money') {
      state.settings.momoNetwork = momoNetwork;
    }
    if (typeof currency === 'string' && currency.trim()) {
      state.settings.currency = currency.trim();
    }
    if (schedule && typeof schedule === 'object') {
      state.settings.schedule = {
        schoolStart: String(schedule.schoolStart || state.settings.schedule.schoolStart),
        firstBreak: String(schedule.firstBreak || state.settings.schedule.firstBreak),
        secondBreak: String(schedule.secondBreak || state.settings.schedule.secondBreak),
        closeTime: String(schedule.closeTime || state.settings.schedule.closeTime),
      };
    }

    saveState(state);
    res.json(state);
  });

  // Add teacher / worker (computes billBalance = monthlySalary - initialPaid straight away)
  app.post('/api/workers', (req, res) => {
    const state = loadState();
    const { name, role, subjectOrDept, phone, photoUrl, monthlySalary, initialPaid } = req.body ?? {};

    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Worker name is required.' });
      return;
    }
    const salary = Number(monthlySalary);
    const paid = Number(initialPaid || 0);
    if (!Number.isFinite(salary) || salary < 0) {
      res.status(400).json({ error: 'Valid monthly salary is required.' });
      return;
    }
    if (!Number.isFinite(paid) || paid < 0) {
      res.status(400).json({ error: 'Initial amount paid must be zero or positive.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const newWorker: Worker = {
      id: makeId('wrk'),
      name: name.trim(),
      role: role || 'Teacher',
      subjectOrDept: String(subjectOrDept || 'General Studies').trim(),
      phone: String(phone || '').trim(),
      photoUrl: typeof photoUrl === 'string' && photoUrl ? photoUrl : undefined,
      monthlySalary: salary,
      amountPaid: paid,
      billBalance: salary - paid,
      lastPaidAt: paid > 0 ? nowIso : null,
      paymentHistory:
        paid > 0
          ? [
              {
                id: makeId('pay'),
                amount: paid,
                date: nowIso,
                note: 'Initial salary payment',
                paidBy: state.settings.headmasterName,
              },
            ]
          : [],
    };

    state.workers.unshift(newWorker);
    saveState(state);
    res.status(201).json(state);
  });

  // Headmaster edits worker salary or details (recalculates billBalance immediately)
  app.patch('/api/workers/:id', (req, res) => {
    const state = loadState();
    const worker = state.workers.find((w) => w.id === req.params.id);
    if (!worker) {
      res.status(404).json({ error: 'Worker not found.' });
      return;
    }

    const { name, role, subjectOrDept, phone, photoUrl, monthlySalary } = req.body ?? {};
    if (typeof name === 'string' && name.trim()) worker.name = name.trim();
    if (role) worker.role = role;
    if (typeof subjectOrDept === 'string') worker.subjectOrDept = subjectOrDept.trim();
    if (typeof phone === 'string') worker.phone = phone.trim();
    if (typeof photoUrl === 'string') worker.photoUrl = photoUrl || undefined;
    if (monthlySalary !== undefined) {
      const nextSalary = Number(monthlySalary);
      if (!Number.isFinite(nextSalary) || nextSalary < 0) {
        res.status(400).json({ error: 'Salary must be a valid non-negative number.' });
        return;
      }
      worker.monthlySalary = nextSalary;
      worker.billBalance = worker.monthlySalary - worker.amountPaid;
    }

    saveState(state);
    res.json(state);
  });

  // Pay teacher / worker and subtract payment straight from salary balance
  app.post('/api/workers/:id/pay', (req, res) => {
    const state = loadState();
    const worker = state.workers.find((w) => w.id === req.params.id);
    if (!worker) {
      res.status(404).json({ error: 'Worker not found.' });
      return;
    }

    const amount = Number(req.body?.amount);
    const note = String(req.body?.note || 'Salary payment').trim();
    if (!Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ error: 'Payment amount must be greater than zero.' });
      return;
    }

    const nowIso = new Date().toISOString();
    worker.amountPaid += amount;
    worker.billBalance = worker.monthlySalary - worker.amountPaid;
    worker.lastPaidAt = nowIso;
    worker.paymentHistory.unshift({
      id: makeId('pay'),
      amount,
      date: nowIso,
      note,
      paidBy: state.settings.headmasterName,
    });

    saveState(state);
    res.json(state);
  });

  // Delete worker
  app.delete('/api/workers/:id', (req, res) => {
    const state = loadState();
    state.workers = state.workers.filter((w) => w.id !== req.params.id);
    saveState(state);
    res.json(state);
  });

  // Add student with parent phone and parent documents
  app.post('/api/students', (req, res) => {
    const state = loadState();
    const {
      name,
      gradeClass,
      parentName,
      parentPhone,
      passportPhotoUrl,
      totalFees,
      feesPaid,
      documents,
    } = req.body ?? {};

    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Student name is required.' });
      return;
    }
    if (!parentPhone || typeof parentPhone !== 'string' || !parentPhone.trim()) {
      res.status(400).json({ error: 'Parent phone number is required.' });
      return;
    }

    const total = Number(totalFees || 0);
    const paid = Number(feesPaid || 0);
    const nowIso = new Date().toISOString();

    const parsedDocs: ParentDocument[] = Array.isArray(documents)
      ? documents.map((d) => ({
          id: makeId('doc'),
          title: String(d.title || d.fileName || 'Parent Document'),
          docType: d.docType || 'Parent ID',
          fileName: String(d.fileName || 'document'),
          mimeType: String(d.mimeType || 'application/octet-stream'),
          sizeBytes: Number(d.sizeBytes || 0),
          uploadedAt: nowIso,
          dataUrl: String(d.dataUrl || ''),
        }))
      : [];

    const newStudent: Student = {
      id: makeId('stu'),
      name: name.trim(),
      gradeClass: String(gradeClass || 'Basic 1A').trim(),
      parentName: String(parentName || 'Parent / Guardian').trim(),
      parentPhone: parentPhone.trim(),
      passportPhotoUrl:
        typeof passportPhotoUrl === 'string' && passportPhotoUrl ? passportPhotoUrl : undefined,
      totalFees: Number.isFinite(total) ? total : 0,
      feesPaid: Number.isFinite(paid) ? paid : 0,
      feeBalance: (Number.isFinite(total) ? total : 0) - (Number.isFinite(paid) ? paid : 0),
      enrolledAt: nowIso,
      documents: parsedDocs,
    };

    state.students.unshift(newStudent);
    saveState(state);
    res.status(201).json(state);
  });

  // Update student profile or passport picture
  app.patch('/api/students/:id', (req, res) => {
    const state = loadState();
    const student = state.students.find((s) => s.id === req.params.id);
    if (!student) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    const { name, gradeClass, parentName, parentPhone, passportPhotoUrl } = req.body ?? {};
    if (typeof name === 'string' && name.trim()) student.name = name.trim();
    if (typeof gradeClass === 'string' && gradeClass.trim()) student.gradeClass = gradeClass.trim();
    if (typeof parentName === 'string' && parentName.trim()) student.parentName = parentName.trim();
    if (typeof parentPhone === 'string' && parentPhone.trim()) student.parentPhone = parentPhone.trim();
    if (typeof passportPhotoUrl === 'string') {
      student.passportPhotoUrl = passportPhotoUrl || undefined;
    }
    saveState(state);
    res.json(state);
  });

  // Attach additional document to an existing student
  app.post('/api/students/:id/documents', (req, res) => {
    const state = loadState();
    const student = state.students.find((s) => s.id === req.params.id);
    if (!student) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }

    const { title, docType, fileName, mimeType, sizeBytes, dataUrl } = req.body ?? {};
    if (!fileName || !dataUrl) {
      res.status(400).json({ error: 'Document file is required.' });
      return;
    }

    const newDoc: ParentDocument = {
      id: makeId('doc'),
      title: String(title || fileName).trim(),
      docType: docType || 'Parent ID',
      fileName: String(fileName),
      mimeType: String(mimeType || 'application/octet-stream'),
      sizeBytes: Number(sizeBytes || 0),
      uploadedAt: new Date().toISOString(),
      dataUrl: String(dataUrl),
    };

    student.documents.unshift(newDoc);
    saveState(state);
    res.status(201).json(state);
  });

  // Delete student document
  app.delete('/api/students/:id/documents/:docId', (req, res) => {
    const state = loadState();
    const student = state.students.find((s) => s.id === req.params.id);
    if (!student) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }
    student.documents = student.documents.filter((d) => d.id !== req.params.docId);
    saveState(state);
    res.json(state);
  });

  // Delete student
  app.delete('/api/students/:id', (req, res) => {
    const state = loadState();
    state.students = state.students.filter((s) => s.id !== req.params.id);
    saveState(state);
    res.json(state);
  });

  // Upload Headmaster Control Room document
  app.post('/api/headmaster/documents', (req, res) => {
    const state = loadState();
    const { title, category, notes, fileName, mimeType, sizeBytes, dataUrl } = req.body ?? {};
    if (!title || !String(title).trim()) {
      res.status(400).json({ error: 'Document title is required.' });
      return;
    }

    const finalFileName = String(fileName || `${String(title).trim().toLowerCase().replace(/\s+/g, '_')}.txt`);
    const finalDataUrl =
      dataUrl ||
      `data:text/plain;charset=utf-8,${encodeURIComponent(`${title}\nCategory: ${category || 'Circular'}\n\n${notes || ''}`)}`;

    const doc: HeadmasterDocument = {
      id: makeId('hdoc'),
      title: String(title).trim(),
      category: category || 'Circular',
      notes: String(notes || '').trim(),
      fileName: finalFileName,
      mimeType: String(mimeType || 'text/plain'),
      sizeBytes: Number(sizeBytes || finalDataUrl.length),
      uploadedAt: new Date().toISOString(),
      dataUrl: finalDataUrl,
    };

    state.headmasterDocs.unshift(doc);
    saveState(state);
    res.status(201).json(state);
  });

  app.delete('/api/headmaster/documents/:docId', (req, res) => {
    const state = loadState();
    state.headmasterDocs = state.headmasterDocs.filter((d) => d.id !== req.params.docId);
    saveState(state);
    res.json(state);
  });

  // Today's teaching plan CRUD
  app.post('/api/lessons', (req, res) => {
    const state = loadState();
    const { periodTime, classGrade, subject, teacherName, topic } = req.body ?? {};
    if (!subject || !topic) {
      res.status(400).json({ error: 'Subject and teaching topic are required.' });
      return;
    }

    const lesson: TodayLesson = {
      id: makeId('les'),
      periodTime: String(periodTime || '08:00 - 09:30').trim(),
      classGrade: String(classGrade || 'Basic 6A').trim(),
      subject: String(subject).trim(),
      teacherName: String(teacherName || 'Assigned Teacher').trim(),
      topic: String(topic).trim(),
      status: 'Upcoming',
    };

    state.lessons.push(lesson);
    saveState(state);
    res.status(201).json(state);
  });

  app.patch('/api/lessons/:id', (req, res) => {
    const state = loadState();
    const lesson = state.lessons.find((l) => l.id === req.params.id);
    if (!lesson) {
      res.status(404).json({ error: 'Lesson not found.' });
      return;
    }
    const { status, topic, periodTime, teacherName } = req.body ?? {};
    if (status === 'Upcoming' || status === 'In Progress' || status === 'Completed') {
      lesson.status = status;
    }
    if (typeof topic === 'string' && topic.trim()) lesson.topic = topic.trim();
    if (typeof periodTime === 'string' && periodTime.trim()) lesson.periodTime = periodTime.trim();
    if (typeof teacherName === 'string' && teacherName.trim()) lesson.teacherName = teacherName.trim();

    saveState(state);
    res.json(state);
  });

  app.delete('/api/lessons/:id', (req, res) => {
    const state = loadState();
    state.lessons = state.lessons.filter((l) => l.id !== req.params.id);
    saveState(state);
    res.json(state);
  });

  // Headmaster automated messaging to parents or workers
  app.post('/api/messages/send', (req, res) => {
    const state = loadState();
    const { recipientGroup, targetId, channel, subject, body } = req.body ?? {};

    if (!body || typeof body !== 'string' || !body.trim()) {
      res.status(400).json({ error: 'Message content is required.' });
      return;
    }

    let recipientCount = 0;
    let recipientSummary = '';

    if (recipientGroup === 'All Parents') {
      recipientCount = state.students.length;
      const phones = state.students.map((s) => `${s.parentName} (${s.parentPhone})`).slice(0, 2).join(', ');
      recipientSummary =
        recipientCount > 2
          ? `${phones} + ${recipientCount - 2} more`
          : phones || 'No parents registered yet';
    } else if (recipientGroup === 'All Workers') {
      recipientCount = state.workers.length;
      const phones = state.workers.map((w) => `${w.name} (${w.phone || 'Staff'})`).slice(0, 2).join(', ');
      recipientSummary =
        recipientCount > 2
          ? `${phones} + ${recipientCount - 2} more`
          : phones || 'No workers registered yet';
    } else if (recipientGroup === 'Specific Parent') {
      const stu = state.students.find((s) => s.id === targetId);
      recipientCount = stu ? 1 : 0;
      recipientSummary = stu ? `${stu.parentName} (${stu.parentPhone}) · ${stu.name}` : 'Selected parent';
    } else if (recipientGroup === 'Specific Worker') {
      const wrk = state.workers.find((w) => w.id === targetId);
      recipientCount = wrk ? 1 : 0;
      recipientSummary = wrk ? `${wrk.name} (${wrk.phone || 'Staff'})` : 'Selected worker';
    }

    const nowIso = new Date().toISOString();
    const msg: AutoMessage = {
      id: makeId('msg'),
      recipientGroup: recipientGroup || 'All Parents',
      recipientCount,
      recipientSummary,
      channel: channel || 'SMS',
      subject: String(subject || 'Headmaster Notice').trim(),
      body: body.trim(),
      sentAt: nowIso,
      status: 'Delivered',
    };

    state.messages.unshift(msg);

    const notif: HeadmasterNotification = {
      id: makeId('notif'),
      type: 'message_sent',
      title: `Auto-Message Sent (${msg.recipientGroup})`,
      message: `Dispatched via ${msg.channel} to ${recipientCount} recipient(s): "${msg.subject}"`,
      createdAt: nowIso,
      read: true,
    };
    state.notifications.unshift(notif);

    saveState(state);
    res.status(201).json(state);
  });

  // Parent pays school fees via Headmaster MoMo number -> triggers Headmaster Notification
  app.post('/api/momo/pay', (req, res) => {
    const state = loadState();
    const { studentId, parentName, parentMomoNumber, headmasterMomoNumber, network, amount } = req.body ?? {};

    const student = state.students.find((s) => s.id === studentId);
    if (!student) {
      res.status(404).json({ error: 'Please select a valid student.' });
      return;
    }

    const enteredHm = normalizePhone(String(headmasterMomoNumber || ''));
    const configuredHm = normalizePhone(state.settings.headmasterMomoNumber);
    if (!enteredHm || enteredHm !== configuredHm) {
      res.status(400).json({
        error: `Headmaster MoMo number does not match the school account (${state.settings.headmasterMomoNumber}).`,
      });
      return;
    }

    const payAmount = Number(amount);
    if (!Number.isFinite(payAmount) || payAmount <= 0) {
      res.status(400).json({ error: 'Payment amount must be greater than zero.' });
      return;
    }

    const payerPhone = String(parentMomoNumber || student.parentPhone).trim();
    const payerName = String(parentName || student.parentName).trim();
    if (!payerPhone) {
      res.status(400).json({ error: 'Parent MoMo phone number is required.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const reference = `MM-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    student.feesPaid += payAmount;
    student.feeBalance = student.totalFees - student.feesPaid;

    const payment: MomoPayment = {
      id: makeId('momo'),
      reference,
      studentId: student.id,
      studentName: student.name,
      gradeClass: student.gradeClass,
      parentName: payerName,
      parentMomoNumber: payerPhone,
      headmasterMomoNumber: state.settings.headmasterMomoNumber,
      network: network || state.settings.momoNetwork,
      amount: payAmount,
      paidAt: nowIso,
    };

    const notification: HeadmasterNotification = {
      id: makeId('notif'),
      type: 'momo_payment',
      title: 'MoMo School Fees Received',
      message: `${payerName} (${payerPhone}) paid ${state.settings.currency} ${payAmount.toLocaleString()} for ${student.name} (${student.gradeClass}) to Headmaster MoMo ${state.settings.headmasterMomoNumber}.`,
      amount: payAmount,
      studentName: student.name,
      parentName: payerName,
      reference,
      createdAt: nowIso,
      read: false,
    };

    state.momoPayments.unshift(payment);
    state.notifications.unshift(notification);
    saveState(state);
    res.status(201).json({ state, payment, notification });
  });

  // Mark notifications read
  app.patch('/api/notifications/read-all', (_req, res) => {
    const state = loadState();
    state.notifications = state.notifications.map((n) => ({ ...n, read: true }));
    saveState(state);
    res.json(state);
  });

  app.patch('/api/notifications/:id/read', (req, res) => {
    const state = loadState();
    const notif = state.notifications.find((n) => n.id === req.params.id);
    if (notif) {
      notif.read = true;
      saveState(state);
    }
    res.json(state);
  });

  const httpServer = http.createServer(app);

  // Vite middleware in dev or static serving in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Ghana Schools server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
