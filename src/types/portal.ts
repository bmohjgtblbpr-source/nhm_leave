export type UserRole = 'employee' | 'master';

export type AppTab = 'form' | 'preview' | 'report' | 'setup';

export type AuthTab = 'login' | 'master' | 'signup' | 'forgot';

export type LeaveCategory = 'CL' | 'AL' | 'ML' | 'CAL' | 'QL';

export interface EmployeeRecord {
  name: string;
  designation: string;
  placeOfPosting: string;
  hrmisId: string;
  mobileNumber: string;
  panNumber: string;
}

export interface SessionUser {
  name: string;
  hrmisId: string;
  designation: string;
  placeOfPosting?: string;
  mobileNumber?: string;
  panNumber?: string;
}

export interface SessionState {
  role: UserRole;
  user: SessionUser;
}

export interface LeaveApplicationRecord {
  action?: 'leave';
  timestamp: string;
  hrmisId: string;
  applicantName: string;
  designation: string;
  placeOfPosting: string;
  financialYear: string;
  leaveNature: string;
  leaveFrom: string;
  leaveTo: string;
  workingDays: number;
  ground: string;
  availedCL: number;
  availedAL: number;
  availedML: number;
  availedCAL: number;
  availedQL: number;
  lastLeaveNature: string;
  lastLeaveFrom: string;
  lastLeaveTo: string;
  stationLeave: string;
  stationContact: string;
  applicationDate: string;
}

export interface PreviewData {
  record: LeaveApplicationRecord;
  fy1: string;
  fy2: string;
}

export interface BalanceReportRow {
  hrmisId: string;
  name: string;
  designation: string;
  placeOfPosting: string;
  used: Record<LeaveCategory, number>;
  appCount: number;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export const LEAVE_LIMITS: Record<LeaveCategory, number> = {
  CL: 14,
  AL: 30,
  ML: 180,
  CAL: 180,
  QL: 21,
};

export const LEAVE_OPTIONS = [
  'Casual Leave (CL)',
  'Annual Leave (AL)',
  'Maternity Leave',
  'Child Adoption Leave (C.A.L)',
  'Quarantine Leave (Q.L)',
] as const;

export const LAST_LEAVE_OPTIONS = [
  'Nil',
  'Casual Leave (C.L)',
  'Annual Leave (A.L)',
  'Maternity Leave',
  'Child Adoption Leave (C.A.L)',
  'Quarantine Leave (Q.L)',
] as const;

export const FY_OPTIONS = ['2025-2026', '2026-2027', '2027-2028'] as const;
