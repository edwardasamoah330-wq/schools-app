import type {
  HeadmasterDocument,
  MomoPayment,
  HeadmasterNotification,
  ParentDocument,
  SchoolSettings,
  SchoolState,
  WorkerRole,
} from '../types/school';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Request failed');
  }
  return data as T;
}

export const schoolApi = {
  getState: (): Promise<SchoolState> => request<SchoolState>('/api/state'),

  updateSettings: (payload: Partial<SchoolSettings>): Promise<SchoolState> =>
    request<SchoolState>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  addWorker: (payload: {
    name: string;
    role: WorkerRole;
    subjectOrDept: string;
    phone: string;
    photoUrl?: string;
    monthlySalary: number;
    initialPaid: number;
  }): Promise<SchoolState> =>
    request<SchoolState>('/api/workers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateWorker: (
    id: string,
    payload: {
      name?: string;
      role?: WorkerRole;
      subjectOrDept?: string;
      phone?: string;
      photoUrl?: string;
      monthlySalary?: number;
    }
  ): Promise<SchoolState> =>
    request<SchoolState>(`/api/workers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  payWorker: (id: string, payload: { amount: number; note: string }): Promise<SchoolState> =>
    request<SchoolState>(`/api/workers/${id}/pay`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteWorker: (id: string): Promise<SchoolState> =>
    request<SchoolState>(`/api/workers/${id}`, { method: 'DELETE' }),

  addStudent: (payload: {
    name: string;
    gradeClass: string;
    parentName: string;
    parentPhone: string;
    passportPhotoUrl?: string;
    totalFees: number;
    feesPaid: number;
    documents: Omit<ParentDocument, 'id' | 'uploadedAt'>[];
  }): Promise<SchoolState> =>
    request<SchoolState>('/api/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateStudent: (
    id: string,
    payload: {
      name?: string;
      gradeClass?: string;
      parentName?: string;
      parentPhone?: string;
      passportPhotoUrl?: string;
    }
  ): Promise<SchoolState> =>
    request<SchoolState>(`/api/students/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  addStudentDocument: (
    studentId: string,
    payload: Omit<ParentDocument, 'id' | 'uploadedAt'>
  ): Promise<SchoolState> =>
    request<SchoolState>(`/api/students/${studentId}/documents`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteStudentDocument: (studentId: string, docId: string): Promise<SchoolState> =>
    request<SchoolState>(`/api/students/${studentId}/documents/${docId}`, {
      method: 'DELETE',
    }),

  deleteStudent: (id: string): Promise<SchoolState> =>
    request<SchoolState>(`/api/students/${id}`, { method: 'DELETE' }),

  addHeadmasterDoc: (
    payload: Omit<HeadmasterDocument, 'id' | 'uploadedAt'>
  ): Promise<SchoolState> =>
    request<SchoolState>('/api/headmaster/documents', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteHeadmasterDoc: (docId: string): Promise<SchoolState> =>
    request<SchoolState>(`/api/headmaster/documents/${docId}`, {
      method: 'DELETE',
    }),

  addLesson: (payload: {
    periodTime: string;
    classGrade: string;
    subject: string;
    teacherName: string;
    topic: string;
  }): Promise<SchoolState> =>
    request<SchoolState>('/api/lessons', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateLesson: (
    id: string,
    payload: {
      status?: 'Upcoming' | 'In Progress' | 'Completed';
      topic?: string;
      periodTime?: string;
      teacherName?: string;
    }
  ): Promise<SchoolState> =>
    request<SchoolState>(`/api/lessons/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteLesson: (id: string): Promise<SchoolState> =>
    request<SchoolState>(`/api/lessons/${id}`, { method: 'DELETE' }),

  sendAutoMessage: (payload: {
    recipientGroup: 'All Parents' | 'All Workers' | 'Specific Parent' | 'Specific Worker';
    targetId?: string;
    channel: 'SMS' | 'WhatsApp' | 'App Alert';
    subject: string;
    body: string;
  }): Promise<SchoolState> =>
    request<SchoolState>('/api/messages/send', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  payMomoFees: (payload: {
    studentId: string;
    parentName: string;
    parentMomoNumber: string;
    headmasterMomoNumber: string;
    network: 'MTN MoMo' | 'Telecel Cash' | 'AT Money';
    amount: number;
  }): Promise<{ state: SchoolState; payment: MomoPayment; notification: HeadmasterNotification }> =>
    request('/api/momo/pay', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  markAllNotificationsRead: (): Promise<SchoolState> =>
    request<SchoolState>('/api/notifications/read-all', { method: 'PATCH' }),

  markNotificationRead: (id: string): Promise<SchoolState> =>
    request<SchoolState>(`/api/notifications/${id}/read`, { method: 'PATCH' }),
};
