import { STORAGE_KEYS } from '../constants/appsScript';
import {
  BalanceReportRow,
  EmployeeRecord,
  LEAVE_LIMITS,
  LeaveApplicationRecord,
  LeaveCategory,
  SessionState,
} from '../types/portal';

export function getMasterData(): EmployeeRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MASTER);
    return raw ? (JSON.parse(raw) as EmployeeRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveMasterData(list: EmployeeRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.MASTER, JSON.stringify(list));
}

export function getApplications(): LeaveApplicationRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.APPS);
    return raw ? (JSON.parse(raw) as LeaveApplicationRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveApplications(list: LeaveApplicationRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.APPS, JSON.stringify(list));
}

export function getSheetUrl(): string {
  return (localStorage.getItem(STORAGE_KEYS.URL) || '').trim();
}

export function setSheetUrl(url: string): void {
  const clean = (url || '').trim();
  if (clean) localStorage.setItem(STORAGE_KEYS.URL, clean);
  else localStorage.removeItem(STORAGE_KEYS.URL);
}

export function getSavedSession(): SessionState | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEYS.SESSION);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionState;
    if (parsed && parsed.role && parsed.user) return parsed;
    return null;
  } catch {
    sessionStorage.removeItem(STORAGE_KEYS.SESSION);
    return null;
  }
}

export function saveSession(session: SessionState | null): void {
  if (session) {
    sessionStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
  } else {
    sessionStorage.removeItem(STORAGE_KEYS.SESSION);
  }
}

export async function syncFromGoogleSheet(
  urlOverride?: string
): Promise<{ ok: boolean; masterData?: EmployeeRecord[]; applications?: LeaveApplicationRecord[] }> {
  const url = (urlOverride ?? getSheetUrl()).trim();
  if (!url) return { ok: false };

  try {
    const res = await fetch(url, { method: 'GET' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();

    let mergedMaster: EmployeeRecord[] | undefined;
    if (Array.isArray(json.masterData)) {
      const localList = getMasterData();
      const map = new Map<string, EmployeeRecord>();
      localList.forEach((item) => map.set(String(item.hrmisId).toUpperCase(), item));
      json.masterData.forEach((item: Partial<EmployeeRecord>) => {
        if (item && item.hrmisId) {
          map.set(String(item.hrmisId).toUpperCase(), {
            name: String(item.name || '').trim().toUpperCase(),
            designation: String(item.designation || '').trim().toUpperCase(),
            placeOfPosting: String(item.placeOfPosting || '').trim().toUpperCase(),
            hrmisId: String(item.hrmisId).trim().toUpperCase(),
            mobileNumber: String(item.mobileNumber || '').trim(),
            panNumber: String(item.panNumber || '').trim().toUpperCase(),
          });
        }
      });
      mergedMaster = Array.from(map.values());
      saveMasterData(mergedMaster);
    }

    let nextApps: LeaveApplicationRecord[] | undefined;
    if (Array.isArray(json.applications)) {
      nextApps = json.applications as LeaveApplicationRecord[];
      saveApplications(nextApps);
    }

    return { ok: true, masterData: mergedMaster, applications: nextApps };
  } catch (err) {
    console.error('Sync error:', err);
    return { ok: false };
  }
}

export function categorizeLeave(natureStr: string): LeaveCategory | null {
  const s = String(natureStr || '').toLowerCase();
  if (s.includes('casual') || s.includes('(cl)') || s.includes('c.l')) return 'CL';
  if (s.includes('annual') || s.includes('(al)') || s.includes('a.l')) return 'AL';
  if (s.includes('maternity')) return 'ML';
  if (s.includes('adoption') || s.includes('c.a.l')) return 'CAL';
  if (s.includes('quarantine') || s.includes('q.l')) return 'QL';
  return null;
}

export function mapNatureToPoint6Option(natureStr: string): string {
  const cat = categorizeLeave(natureStr);
  if (cat === 'CL') return 'Casual Leave (C.L)';
  if (cat === 'AL') return 'Annual Leave (A.L)';
  if (cat === 'ML') return 'Maternity Leave';
  if (cat === 'CAL') return 'Child Adoption Leave (C.A.L)';
  if (cat === 'QL') return 'Quarantine Leave (Q.L)';
  return 'Nil';
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return 'Nil';
  const parts = isoDate.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : isoDate;
}

export function displayDateToISO(str: string): string {
  if (!str || str === 'Nil') return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const parts = String(str).split('/');
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
  }
  return '';
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeEmployeeHistory(
  hrmisId: string,
  fy1: string,
  fy2: string,
  allApps: LeaveApplicationRecord[]
): {
  totals: Record<LeaveCategory, number>;
  lastNature: string;
  lastFrom: string;
  lastTo: string;
} {
  const cleanId = hrmisId.trim().toUpperCase();
  const targetFy = `20${fy1 || '26'}-20${fy2 || '27'}`;

  const empApps = allApps.filter(
    (a) => String(a.hrmisId || '').trim().toUpperCase() === cleanId
  );
  const fyApps = empApps.filter((a) => String(a.financialYear || '') === targetFy);

  const lastFyApp = fyApps.length > 0 ? fyApps[fyApps.length - 1] : null;
  const totals: Record<LeaveCategory, number> = {
    CL: lastFyApp ? Number(lastFyApp.availedCL) || 0 : 0,
    AL: lastFyApp ? Number(lastFyApp.availedAL) || 0 : 0,
    ML: lastFyApp ? Number(lastFyApp.availedML) || 0 : 0,
    CAL: lastFyApp ? Number(lastFyApp.availedCAL) || 0 : 0,
    QL: lastFyApp ? Number(lastFyApp.availedQL) || 0 : 0,
  };

  if (lastFyApp) {
    const lastCat = categorizeLeave(lastFyApp.leaveNature);
    if (lastCat) totals[lastCat] += Number(lastFyApp.workingDays) || 0;
  }

  const lastApp = empApps.length > 0 ? empApps[empApps.length - 1] : null;
  if (lastApp) {
    return {
      totals,
      lastNature: mapNatureToPoint6Option(lastApp.leaveNature),
      lastFrom: displayDateToISO(lastApp.leaveFrom),
      lastTo: displayDateToISO(lastApp.leaveTo),
    };
  }

  return {
    totals,
    lastNature: 'Nil',
    lastFrom: '',
    lastTo: '',
  };
}

export function buildReportRows(
  selectedFy: string,
  session: SessionState | null,
  master: EmployeeRecord[],
  allApps: LeaveApplicationRecord[]
): {
  rows: BalanceReportRow[];
  totalApps: number;
  totalDaysApplied: number;
  isMaster: boolean;
} {
  const isMaster = session?.role === 'master';
  const myHrmis = session?.user ? String(session.user.hrmisId || '').toUpperCase() : '';

  const apps = allApps.filter((a) => String(a.financialYear || '') === selectedFy);
  const empMap = new Map<string, BalanceReportRow>();

  master.forEach((emp) => {
    const key = String(emp.hrmisId || '').trim().toUpperCase();
    if (!key) return;
    if (!isMaster && key !== myHrmis) return;
    empMap.set(key, {
      hrmisId: emp.hrmisId,
      name: emp.name,
      designation: emp.designation,
      placeOfPosting: emp.placeOfPosting,
      used: { CL: 0, AL: 0, ML: 0, CAL: 0, QL: 0 },
      appCount: 0,
    });
  });

  let totalApps = 0;
  let totalDaysApplied = 0;

  apps.forEach((a) => {
    const key = String(a.hrmisId || a.applicantName || '').trim().toUpperCase();
    if (!key) return;
    if (!isMaster && key !== myHrmis) return;

    if (!empMap.has(key)) {
      empMap.set(key, {
        hrmisId: a.hrmisId || '—',
        name: a.applicantName || '—',
        designation: a.designation || '—',
        placeOfPosting: a.placeOfPosting || '—',
        used: { CL: 0, AL: 0, ML: 0, CAL: 0, QL: 0 },
        appCount: 0,
      });
    }

    const entry = empMap.get(key)!;
    const days = Number(a.workingDays) || 0;
    const cat = categorizeLeave(a.leaveNature);
    entry.used = {
      CL: Number(a.availedCL) || 0,
      AL: Number(a.availedAL) || 0,
      ML: Number(a.availedML) || 0,
      CAL: Number(a.availedCAL) || 0,
      QL: Number(a.availedQL) || 0,
    };
    if (cat) entry.used[cat] += days;
    entry.appCount += 1;
    totalApps += 1;
    totalDaysApplied += days;
  });

  return {
    rows: Array.from(empMap.values()),
    totalApps,
    totalDaysApplied,
    isMaster,
  };
}

export function exportReportToCSV(selectedFy: string, rows: BalanceReportRow[]): void {
  const headers = [
    'Financial Year',
    'HRMIS ID',
    'Employee Name',
    'Designation',
    'Place of Posting',
    'CL Used',
    'CL Remaining',
    'AL Used',
    'AL Remaining',
    'ML Used',
    'ML Remaining',
    'CAL Used',
    'CAL Remaining',
    'QL Used',
    'QL Remaining',
  ];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.map(esc).join(',')];

  rows.forEach((r) => {
    lines.push(
      [
        selectedFy,
        r.hrmisId,
        r.name,
        r.designation,
        r.placeOfPosting,
        r.used.CL,
        Math.max(0, LEAVE_LIMITS.CL - r.used.CL),
        r.used.AL,
        Math.max(0, LEAVE_LIMITS.AL - r.used.AL),
        r.used.ML,
        Math.max(0, LEAVE_LIMITS.ML - r.used.ML),
        r.used.CAL,
        Math.max(0, LEAVE_LIMITS.CAL - r.used.CAL),
        r.used.QL,
        Math.max(0, LEAVE_LIMITS.QL - r.used.QL),
      ]
        .map(esc)
        .join(',')
    );
  });

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `NHM_Leave_Balance_Report_${selectedFy}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}
