import { useMemo, useState } from 'react';
import { Download, RefreshCw, Search } from 'lucide-react';
import {
  BalanceReportRow,
  EmployeeRecord,
  FY_OPTIONS,
  LEAVE_LIMITS,
  LeaveApplicationRecord,
  LeaveCategory,
  SessionState,
} from '../types/portal';
import { buildReportRows, exportReportToCSV } from '../utils/portalHelpers';

interface BalanceReportProps {
  session: SessionState;
  masterData: EmployeeRecord[];
  applications: LeaveApplicationRecord[];
  syncing: boolean;
  onSync: () => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const LEAVE_COLUMNS: { key: LeaveCategory; label: string; shortLabel: string }[] = [
  { key: 'CL', label: 'CL Remaining', shortLabel: 'CL' },
  { key: 'AL', label: 'AL Remaining', shortLabel: 'AL' },
  { key: 'ML', label: 'ML Remaining', shortLabel: 'ML' },
  { key: 'CAL', label: 'C.A.L Remaining', shortLabel: 'C.A.L' },
  { key: 'QL', label: 'Q.L Remaining', shortLabel: 'Q.L' },
];

function getLeaveTone(used: number, max: number) {
  const remaining = Math.max(0, max - used);
  const ratio = remaining / max;
  if (remaining === 0) {
    return { remaining, textCls: 'text-red-700', barCls: 'bg-red-600' };
  }
  if (ratio <= 0.35) {
    return { remaining, textCls: 'text-amber-700', barCls: 'bg-amber-500' };
  }
  return { remaining, textCls: 'text-emerald-700', barCls: 'bg-emerald-600' };
}

export function BalanceReport({
  session,
  masterData,
  applications,
  syncing,
  onSync,
  onToast,
}: BalanceReportProps) {
  const [selectedFy, setSelectedFy] = useState<string>('2026-2027');
  const [searchQuery, setSearchQuery] = useState('');

  const { rows, totalApps, totalDaysApplied, isMaster } = useMemo(
    () => buildReportRows(selectedFy, session, masterData, applications),
    [selectedFy, session, masterData, applications]
  );

  const filteredRows = useMemo(() => {
    if (!isMaster) return rows;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.hrmisId.toLowerCase().includes(q) ||
        r.designation.toLowerCase().includes(q) ||
        r.placeOfPosting.toLowerCase().includes(q)
    );
  }, [rows, isMaster, searchQuery]);

  function handleExport() {
    exportReportToCSV(selectedFy, rows);
    onToast(`Exported leave balance CSV for FY ${selectedFy}.`);
  }

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Scope Context Line (clean inline prose) */}
      <p className="text-sm text-slate-600">
        {isMaster
          ? `Master Admin view (Jagatballavpur) · Showing all employees for FY ${selectedFy}.`
          : `Personal view · Showing balance for ${session.user.name} (${session.user.hrmisId}) in FY ${selectedFy}.`}
      </p>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Employees Shown</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{rows.length}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Total Applications</div>
          <div className="text-2xl font-bold text-[#0b4f8c] mt-1 tabular-nums">{totalApps}</div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Leave Days Applied</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {totalDaysApplied}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="text-xs font-medium text-slate-500">Selected FY</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums font-mono">
            {selectedFy}
          </div>
        </div>
      </div>

      {/* Controls Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          {isMaster && (
            <div className="relative flex-1 max-w-sm">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, HRMIS ID, designation..."
                aria-label="Search employees"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0b4f8c]/20 focus:border-[#0b4f8c]"
              />
            </div>
          )}

          <select
            value={selectedFy}
            onChange={(e) => setSelectedFy(e.target.value)}
            aria-label="Select Financial Year"
            className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0b4f8c]/20 focus:border-[#0b4f8c] tabular-nums"
          >
            {FY_OPTIONS.map((fy) => (
              <option key={fy} value={fy}>
                FY {fy}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            disabled={syncing}
            onClick={onSync}
            className="min-h-[44px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-800 text-xs sm:text-sm font-semibold transition whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
            {syncing ? 'Syncing...' : 'Refresh Sheet'}
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="min-h-[44px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold transition whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Mobile View: Clean Stacked Employee Leave Cards (< md) */}
      <div className="md:hidden space-y-3">
        {filteredRows.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 px-5 py-10 text-center text-sm text-slate-500">
            No leave records found for FY {selectedFy}.
          </div>
        ) : (
          filteredRows.map((row: BalanceReportRow) => (
            <article
              key={`${row.hrmisId}-${row.name}`}
              className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 truncate">{row.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {row.designation} · {row.placeOfPosting}
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#0b4f8c] shrink-0">
                  {row.hrmisId}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2 pt-3 border-t border-slate-100">
                {LEAVE_COLUMNS.map(({ key, shortLabel }) => {
                  const max = LEAVE_LIMITS[key];
                  const used = row.used[key];
                  const { remaining, textCls, barCls } = getLeaveTone(used, max);
                  const pct = Math.min(100, Math.round((remaining / max) * 100));

                  return (
                    <div key={key} className="text-center">
                      <div className="text-[11px] font-semibold text-slate-500">{shortLabel}</div>
                      <div className={`text-base font-bold tabular-nums mt-0.5 ${textCls}`}>
                        {remaining}
                      </div>
                      <div className="h-1 bg-slate-100 rounded-full overflow-hidden mt-1.5">
                        <div className={`h-full ${barCls}`} style={{ width: `${pct}%` }} />
                      </div>
                      <div className="text-[10px] text-slate-400 tabular-nums mt-1">
                        {used}/{max}
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          ))
        )}
      </div>

      {/* Desktop / Tablet View: High-Density Data Table (md+) */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs">
              <tr>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">HRMIS ID</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Employee Name</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Designation</th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Place of Posting</th>
                {LEAVE_COLUMNS.map(({ key, label }) => (
                  <th key={key} className="px-3 py-3 font-semibold text-right whitespace-nowrap">
                    <div>{label}</div>
                    <div className="text-[11px] font-normal text-slate-400 tabular-nums">
                      Max {LEAVE_LIMITS[key]}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-sm text-slate-500">
                    No leave records found for FY {selectedFy}.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row: BalanceReportRow) => (
                  <tr
                    key={`${row.hrmisId}-${row.name}`}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0b4f8c] whitespace-nowrap">
                      {row.hrmisId}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                      {row.name}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{row.designation}</td>
                    <td className="px-4 py-3 text-slate-600">{row.placeOfPosting}</td>
                    {LEAVE_COLUMNS.map(({ key }) => {
                      const max = LEAVE_LIMITS[key];
                      const used = row.used[key];
                      const { remaining, textCls } = getLeaveTone(used, max);
                      return (
                        <td key={key} className="px-3 py-3 text-right whitespace-nowrap">
                          <div className={`text-sm font-bold tabular-nums ${textCls}`}>
                            {remaining}
                          </div>
                          <div className="text-[11px] text-slate-400 tabular-nums">
                            {used}/{max} used
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
