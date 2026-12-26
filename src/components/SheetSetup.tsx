import { useState } from 'react';
import { Check, Copy, Link2, Trash2 } from 'lucide-react';
import { APPS_SCRIPT_CODE } from '../constants/appsScript';

interface SheetSetupProps {
  currentUrl: string;
  onSaveUrl: (url: string) => Promise<void>;
  onDisconnect: () => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function SheetSetup({
  currentUrl,
  onSaveUrl,
  onDisconnect,
  onToast,
}: SheetSetupProps) {
  const [urlInput, setUrlInput] = useState(currentUrl);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      await onSaveUrl(urlInput.trim());
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_CODE);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = APPS_SCRIPT_CODE;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    onToast('Apps Script code copied to clipboard.');
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-7 space-y-5">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            Google Sheets Integration Setup
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
            Connect your Google Sheet to store employee credentials (with Mobile Number) in{' '}
            <strong className="font-semibold text-slate-900">MasterData</strong> and submitted forms
            in <strong className="font-semibold text-slate-900">LeaveApplications</strong>.
          </p>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="setupSheetUrlInput"
            className="block text-xs font-semibold text-slate-700"
          >
            Google Apps Script Web App URL
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="setupSheetUrlInput"
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="flex-1 min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-[#0b4f8c]/20 focus:border-[#0b4f8c]"
            />
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-[#0b4f8c] hover:bg-[#083c6b] disabled:opacity-60 text-white text-sm font-semibold transition whitespace-nowrap cursor-pointer"
            >
              <Link2 className="w-4 h-4" aria-hidden="true" />
              {saving ? 'Connecting...' : 'Save & Test Connection'}
            </button>
          </div>
          {currentUrl && (
            <button
              type="button"
              onClick={() => {
                setUrlInput('');
                onDisconnect();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:underline pt-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Disconnect Google Sheet (switch to Local Mode)
            </button>
          )}
        </div>

        <div className="pt-2 border-t border-slate-200 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              Google Apps Script Code (Code.gs)
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="min-h-[40px] self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Apps Script Code'}
            </button>
          </div>

          <pre className="bg-slate-950 text-emerald-300 font-mono text-xs p-4 rounded-xl overflow-x-auto leading-relaxed max-h-[420px]">
            {APPS_SCRIPT_CODE}
          </pre>
        </div>
      </div>
    </div>
  );
}
