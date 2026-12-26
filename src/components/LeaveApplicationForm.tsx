import { FormEvent, useEffect, useState } from 'react';
import { FileOutput } from 'lucide-react';
import {
  LAST_LEAVE_OPTIONS,
  LEAVE_OPTIONS,
  LeaveApplicationRecord,
  PreviewData,
  SessionUser,
} from '../types/portal';
import {
  computeEmployeeHistory,
  formatDisplayDate,
  getApplications,
  getSheetUrl,
  getTodayISO,
  saveApplications,
} from '../utils/portalHelpers';

interface LeaveApplicationFormProps {
  user: SessionUser;
  applications: LeaveApplicationRecord[];
  onApplicationsChange: (next: LeaveApplicationRecord[]) => void;
  onGenerated: (data: PreviewData) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function LeaveApplicationForm({
  user,
  applications,
  onApplicationsChange,
  onGenerated,
  onToast,
}: LeaveApplicationFormProps) {
  const [name, setName] = useState(user.name || '');
  const [designation, setDesignation] = useState(user.designation || '');
  const [posting, setPosting] = useState(user.placeOfPosting || '');
  const [hrmisId, setHrmisId] = useState(user.hrmisId || '');

  const [nature, setNature] = useState<string>(LEAVE_OPTIONS[0]);
  const [leaveFrom, setLeaveFrom] = useState('');
  const [leaveTo, setLeaveTo] = useState('');
  const [workingDays, setWorkingDays] = useState('');
  const [ground, setGround] = useState('');

  const [fyStart, setFyStart] = useState('26');
  const [fyEnd, setFyEnd] = useState('27');
  const [availedCL, setAvailedCL] = useState(0);
  const [availedAL, setAvailedAL] = useState(0);
  const [availedML, setAvailedML] = useState(0);
  const [availedCAL, setAvailedCAL] = useState(0);
  const [availedQL, setAvailedQL] = useState(0);

  const [lastNature, setLastNature] = useState<string>('Nil');
  const [lastFrom, setLastFrom] = useState('');
  const [lastTo, setLastTo] = useState('');

  const [stationLeave, setStationLeave] = useState<'No' | 'Yes'>('No');
  const [stationContact, setStationContact] = useState('');
  const [appDate, setAppDate] = useState(getTodayISO());
  const [submitting, setSubmitting] = useState(false);

  // Auto-populate Points 5 & 6 when employee ID, FY, or saved applications change
  useEffect(() => {
    const clean = hrmisId.trim().toUpperCase();
    if (!clean) return;
    const hist = computeEmployeeHistory(clean, fyStart.trim(), fyEnd.trim(), applications);
    setAvailedCL(hist.totals.CL);
    setAvailedAL(hist.totals.AL);
    setAvailedML(hist.totals.ML);
    setAvailedCAL(hist.totals.CAL);
    setAvailedQL(hist.totals.QL);
    setLastNature(hist.lastNature);
    setLastFrom(hist.lastFrom);
    setLastTo(hist.lastTo);
  }, [hrmisId, fyStart, fyEnd, applications]);

  function recalcDays(fromVal: string, toVal: string) {
    if (!fromVal || !toVal) return;
    const d1 = new Date(`${fromVal}T00:00:00`);
    const d2 = new Date(`${toVal}T00:00:00`);
    if (d2 >= d1) {
      const diff = Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      setWorkingDays(String(diff));
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fy1 = fyStart.trim() || '26';
      const fy2 = fyEnd.trim() || '27';
      const financialYear = `20${fy1}-20${fy2}`;

      const record: LeaveApplicationRecord = {
        action: 'leave',
        timestamp: new Date().toISOString(),
        hrmisId: hrmisId.trim().toUpperCase() || '—',
        applicantName: name.trim(),
        designation: designation.trim(),
        placeOfPosting: posting.trim(),
        financialYear,
        leaveNature: nature,
        leaveFrom: formatDisplayDate(leaveFrom),
        leaveTo: formatDisplayDate(leaveTo),
        workingDays: Number(workingDays) || 0,
        ground: ground.trim(),
        availedCL: Number(availedCL) || 0,
        availedAL: Number(availedAL) || 0,
        availedML: Number(availedML) || 0,
        availedCAL: Number(availedCAL) || 0,
        availedQL: Number(availedQL) || 0,
        lastLeaveNature: lastNature,
        lastLeaveFrom: lastNature === 'Nil' ? 'Nil' : formatDisplayDate(lastFrom),
        lastLeaveTo: lastNature === 'Nil' ? 'Nil' : formatDisplayDate(lastTo),
        stationLeave,
        stationContact: stationContact.trim() || 'N/A',
        applicationDate: formatDisplayDate(appDate),
      };

      const nextApps = [...getApplications(), record];
      saveApplications(nextApps);
      onApplicationsChange(nextApps);

      const url = getSheetUrl();
      if (url) {
        try {
          await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(record),
          });
          onToast('Application saved and synced to Google Sheet.');
        } catch {
          onToast('Saved locally. Google Sheet sync was unavailable.', 'info');
        }
      } else {
        onToast('Application saved locally. Ready for A4 PDF export.');
      }

      onGenerated({ record, fy1, fy2 });
    } finally {
      setSubmitting(false);
    }
  }

  const inputCls =
    'w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0b4f8c]/20 focus:border-[#0b4f8c] transition';
  const labelCls = 'block text-xs font-semibold text-slate-700 mb-1.5';

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Form Header */}
        <div className="px-5 py-5 sm:px-7 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Annexure-I · NHM, West Bengal
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
              Leave Application Form
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Points 1, 2, 3, 5 &amp; 6 auto-filled and editable
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-7 space-y-8">
          {/* Sections 1–3: Applicant Details */}
          <fieldset className="space-y-4">
            <legend className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-200 w-full">
              1–3. Applicant Details
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label htmlFor="fName" className={labelCls}>
                  1. Name of the Applicant *
                </label>
                <input
                  id="fName"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="fDesignation" className={labelCls}>
                  2. Designation *
                </label>
                <input
                  id="fDesignation"
                  type="text"
                  required
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-1">
                <label htmlFor="fHrmis" className={labelCls}>
                  HRMIS ID
                </label>
                <input
                  id="fHrmis"
                  type="text"
                  value={hrmisId}
                  onChange={(e) => setHrmisId(e.target.value.toUpperCase())}
                  className={`${inputCls} font-mono uppercase tracking-wide`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="fPosting" className={labelCls}>
                3. Place of Posting (BPMU / ULB / Health Facility / DPMU / MCH / CPMU / SPMU) *
              </label>
              <input
                id="fPosting"
                type="text"
                required
                value={posting}
                onChange={(e) => setPosting(e.target.value)}
                placeholder="Mention block, district, facility or unit"
                className={inputCls}
              />
            </div>
          </fieldset>

          {/* Section 4: Details of Leave Applied For */}
          <fieldset className="space-y-4">
            <legend className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-200 w-full">
              4. Details of Leave Applied For
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="fNature" className={labelCls}>
                  4.1. Nature of Leave *
                </label>
                <select
                  id="fNature"
                  required
                  value={nature}
                  onChange={(e) => setNature(e.target.value)}
                  className={inputCls}
                >
                  {LEAVE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="fWorkingDays" className={labelCls}>
                  4.4. No. of Total Working Days *
                </label>
                <input
                  id="fWorkingDays"
                  type="number"
                  min={1}
                  required
                  value={workingDays}
                  onChange={(e) => setWorkingDays(e.target.value)}
                  placeholder="Auto-calculated from dates"
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="fFrom" className={labelCls}>
                  4.2. Period From *
                </label>
                <input
                  id="fFrom"
                  type="date"
                  required
                  value={leaveFrom}
                  onChange={(e) => {
                    setLeaveFrom(e.target.value);
                    recalcDays(e.target.value, leaveTo);
                  }}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="fTo" className={labelCls}>
                  4.2. Period To *
                </label>
                <input
                  id="fTo"
                  type="date"
                  required
                  value={leaveTo}
                  onChange={(e) => {
                    setLeaveTo(e.target.value);
                    recalcDays(leaveFrom, e.target.value);
                  }}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="fGround" className={labelCls}>
                4.3. Ground on which leave is applied for *
              </label>
              <input
                id="fGround"
                type="text"
                required
                value={ground}
                onChange={(e) => setGround(e.target.value)}
                placeholder="e.g., Personal work, medical reason, family urgency"
                className={inputCls}
              />
            </div>
          </fieldset>

          {/* Section 5: Leave Already Availed */}
          <fieldset className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 pb-2 border-b border-slate-200">
              <legend className="text-sm font-bold text-slate-900">
                5. Leave Already Availed in the Financial Year
              </legend>
              <span className="text-xs text-emerald-700 font-medium">
                Auto-collected from saved records
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="fFyStart" className={labelCls}>
                  FY Start (20__)
                </label>
                <input
                  id="fFyStart"
                  type="text"
                  maxLength={2}
                  inputMode="numeric"
                  value={fyStart}
                  onChange={(e) => setFyStart(e.target.value.replace(/\D/g, '').slice(0, 2))}
                  className={`${inputCls} text-center font-mono font-semibold tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="fFyEnd" className={labelCls}>
                  FY End (20__)
                </label>
                <input
                  id="fFyEnd"
                  type="text"
                  maxLength={2}
                  inputMode="numeric"
                  value={fyEnd}
                  onChange={(e) => setFyEnd(e.target.value.replace(/\D/g, '').slice(0, 2))}
                  className={`${inputCls} text-center font-mono font-semibold tabular-nums`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <div>
                <label htmlFor="fAvailedCL" className={labelCls}>
                  Casual Leave
                </label>
                <input
                  id="fAvailedCL"
                  type="number"
                  min={0}
                  value={availedCL}
                  onChange={(e) => setAvailedCL(Number(e.target.value) || 0)}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="fAvailedAL" className={labelCls}>
                  Annual Leave
                </label>
                <input
                  id="fAvailedAL"
                  type="number"
                  min={0}
                  value={availedAL}
                  onChange={(e) => setAvailedAL(Number(e.target.value) || 0)}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="fAvailedML" className={labelCls}>
                  Maternity Leave
                </label>
                <input
                  id="fAvailedML"
                  type="number"
                  min={0}
                  value={availedML}
                  onChange={(e) => setAvailedML(Number(e.target.value) || 0)}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div>
                <label htmlFor="fAvailedCAL" className={labelCls}>
                  Child Adoption
                </label>
                <input
                  id="fAvailedCAL"
                  type="number"
                  min={0}
                  value={availedCAL}
                  onChange={(e) => setAvailedCAL(Number(e.target.value) || 0)}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label htmlFor="fAvailedQL" className={labelCls}>
                  Quarantine Leave
                </label>
                <input
                  id="fAvailedQL"
                  type="number"
                  min={0}
                  value={availedQL}
                  onChange={(e) => setAvailedQL(Number(e.target.value) || 0)}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>
          </fieldset>

          {/* Section 6: Last Leave Availed */}
          <fieldset className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 pb-2 border-b border-slate-200">
              <legend className="text-sm font-bold text-slate-900">
                6. Details of Last Leave Availed
              </legend>
              <span className="text-xs text-emerald-700 font-medium">
                Auto-collected from last saved leave
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="fLastNature" className={labelCls}>
                  6.1. Nature of Last Leave
                </label>
                <select
                  id="fLastNature"
                  value={lastNature}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLastNature(val);
                    if (val === 'Nil') {
                      setLastFrom('');
                      setLastTo('');
                    }
                  }}
                  className={inputCls}
                >
                  {LAST_LEAVE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="fLastFrom" className={labelCls}>
                  6.2. Period From
                </label>
                <input
                  id="fLastFrom"
                  type="date"
                  disabled={lastNature === 'Nil'}
                  value={lastFrom}
                  onChange={(e) => setLastFrom(e.target.value)}
                  className={`${inputCls} tabular-nums disabled:bg-slate-100 disabled:text-slate-400`}
                />
              </div>
              <div>
                <label htmlFor="fLastTo" className={labelCls}>
                  6.2. Period To
                </label>
                <input
                  id="fLastTo"
                  type="date"
                  disabled={lastNature === 'Nil'}
                  value={lastTo}
                  onChange={(e) => setLastTo(e.target.value)}
                  className={`${inputCls} tabular-nums disabled:bg-slate-100 disabled:text-slate-400`}
                />
              </div>
            </div>
          </fieldset>

          {/* Section 7: Station Leave & Application Date */}
          <fieldset className="space-y-4">
            <legend className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-200 w-full">
              7. Station Leave &amp; Application Date
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="fStationLeave" className={labelCls}>
                  7. Permission for Station Leave
                </label>
                <select
                  id="fStationLeave"
                  value={stationLeave}
                  onChange={(e) => setStationLeave(e.target.value as 'No' | 'Yes')}
                  className={inputCls}
                >
                  <option value="No">No</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>
              <div>
                <label htmlFor="fStationContact" className={labelCls}>
                  7.1. Contact Details During Station Leave
                </label>
                <input
                  id="fStationContact"
                  type="text"
                  value={stationContact}
                  onChange={(e) => setStationContact(e.target.value)}
                  placeholder="Phone number or address"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="fAppDate" className={labelCls}>
                  Application Date *
                </label>
                <input
                  id="fAppDate"
                  type="date"
                  required
                  value={appDate}
                  onChange={(e) => setAppDate(e.target.value)}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>
          </fieldset>

          {/* Primary Submit CTA */}
          <div className="pt-2 flex items-center justify-end border-t border-slate-100">
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-[#0b4f8c] hover:bg-[#083c6b] disabled:opacity-60 text-white font-semibold text-sm transition cursor-pointer"
            >
              <FileOutput className="w-4 h-4" aria-hidden="true" />
              {submitting ? 'Saving & generating...' : 'Submit & Generate Annexure-I PDF'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
