import { FormEvent, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, FileText, ShieldCheck, Smartphone } from 'lucide-react';
import { MASTER_CREDENTIALS } from '../constants/appsScript';
import { AuthTab, EmployeeRecord, SessionState } from '../types/portal';
import {
  getMasterData,
  getSheetUrl,
  saveMasterData,
  syncFromGoogleSheet,
} from '../utils/portalHelpers';
import { NhmLogo } from './NhmLogo';

interface AuthScreenProps {
  isSheetConnected: boolean;
  onAuthenticated: (session: SessionState) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

interface PendingOtp {
  hrmisId: string;
  mobileNumber: string;
  otp: string;
}

export function AuthScreen({
  isSheetConnected,
  onAuthenticated,
  onToast,
}: AuthScreenProps) {
  const [activeTab, setActiveTab] = useState<AuthTab>('login');

  // Employee Login state
  const [loginHrmis, setLoginHrmis] = useState('');
  const [loginPan, setLoginPan] = useState('');
  const [showLoginPan, setShowLoginPan] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Master Login state
  const [masterId, setMasterId] = useState('');
  const [masterPass, setMasterPass] = useState('');
  const [showMasterPass, setShowMasterPass] = useState(false);
  const [masterError, setMasterError] = useState('');
  const [masterLoading, setMasterLoading] = useState(false);

  // Sign Up state
  const [suName, setSuName] = useState('');
  const [suDesignation, setSuDesignation] = useState('');
  const [suPosting, setSuPosting] = useState('');
  const [suHrmis, setSuHrmis] = useState('');
  const [suMobile, setSuMobile] = useState('');
  const [suPan, setSuPan] = useState('');
  const [signupError, setSignupError] = useState('');
  const [signupLoading, setSignupLoading] = useState(false);

  // Forgot Password OTP state
  const [fpHrmis, setFpHrmis] = useState('');
  const [fpMobile, setFpMobile] = useState('');
  const [fpOtpInput, setFpOtpInput] = useState('');
  const [fpNewPan, setFpNewPan] = useState('');
  const [pendingOtp, setPendingOtp] = useState<PendingOtp | null>(null);
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [forgotStep, setForgotStep] = useState<1 | 2 | 3>(1);
  const [forgotLoading, setForgotLoading] = useState(false);

  function switchTab(next: AuthTab) {
    setActiveTab(next);
    setLoginError('');
    setMasterError('');
    setSignupError('');
    setForgotError('');
    setForgotSuccess('');
    if (next === 'forgot') {
      setForgotStep(1);
      setPendingOtp(null);
      setFpOtpInput('');
      setFpNewPan('');
    }
  }

  async function handleEmployeeLogin(e: FormEvent) {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      if (getSheetUrl()) {
        await syncFromGoogleSheet();
      }
      const hrmis = loginHrmis.trim().toUpperCase();
      const pan = loginPan.trim().toUpperCase();
      const found = getMasterData().find(
        (emp) =>
          String(emp.hrmisId || '').toUpperCase() === hrmis &&
          String(emp.panNumber || '').toUpperCase() === pan
      );
      if (!found) {
        setLoginError(
          'Invalid HRMIS ID or PAN Number. Please verify your details or create a new account.'
        );
        return;
      }
      onAuthenticated({ role: 'employee', user: found });
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleMasterLogin(e: FormEvent) {
    e.preventDefault();
    setMasterError('');
    setMasterLoading(true);
    try {
      const id = masterId.trim().toUpperCase();
      const pass = masterPass.trim();
      if (id === MASTER_CREDENTIALS.ID && pass === MASTER_CREDENTIALS.PASS) {
        if (getSheetUrl()) {
          await syncFromGoogleSheet();
        }
        onAuthenticated({
          role: 'master',
          user: {
            name: 'Master Admin (Jagatballavpur)',
            hrmisId: 'JAGATBALLAVPUR',
            designation: 'Administrator',
          },
        });
      } else {
        setMasterError('Invalid Master Login ID or Password.');
      }
    } finally {
      setMasterLoading(false);
    }
  }

  async function handleSignup(e: FormEvent) {
    e.preventDefault();
    setSignupError('');

    const name = suName.trim().toUpperCase();
    const designation = suDesignation.trim().toUpperCase();
    const placeOfPosting = suPosting.trim().toUpperCase();
    const cleanHrmis = suHrmis.replace(/\s+/g, '').toUpperCase();
    const mobileNumber = suMobile.trim();
    const panNumber = suPan.trim().toUpperCase();

    if (!/^[0-9]{10}$/.test(mobileNumber)) {
      setSignupError('Please enter a valid 10-digit Mobile Number.');
      return;
    }
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(panNumber)) {
      setSignupError('Invalid PAN format. Must be 10 characters (e.g., ABCDE1234F).');
      return;
    }

    setSignupLoading(true);
    try {
      const url = getSheetUrl();
      if (url) await syncFromGoogleSheet();

      const master = getMasterData();
      const existsLocally = master.some(
        (emp) => String(emp.hrmisId || '').replace(/\s+/g, '').toUpperCase() === cleanHrmis
      );
      if (existsLocally) {
        setSignupError(
          `An account with HRMIS ID "${cleanHrmis}" already exists. Please sign in or use Forgot Password.`
        );
        return;
      }

      const newEmp: EmployeeRecord = {
        name,
        designation,
        placeOfPosting,
        hrmisId: cleanHrmis,
        mobileNumber,
        panNumber,
      };

      if (url) {
        try {
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'signup', ...newEmp }),
          });
          if (res.ok) {
            const result = await res.json();
            if (result && result.status === 'duplicate') {
              setSignupError(
                `An account with HRMIS ID "${cleanHrmis}" is already registered in Google Sheet.`
              );
              return;
            }
          }
        } catch {
          // Proceed with local save when remote sheet is unreachable
        }
      }

      saveMasterData([...master, newEmp]);
      onToast(`Account created for ${name}.`);
      onAuthenticated({ role: 'employee', user: newEmp });
    } finally {
      setSignupLoading(false);
    }
  }

  async function handleSendOtp() {
    setForgotError('');
    setForgotSuccess('');
    setForgotLoading(true);
    try {
      if (getSheetUrl()) await syncFromGoogleSheet();
      const hrmisId = fpHrmis.trim().toUpperCase();
      const mobile = fpMobile.trim();
      const emp = getMasterData().find(
        (e) =>
          String(e.hrmisId || '').toUpperCase() === hrmisId &&
          String(e.mobileNumber || '').trim() === mobile
      );
      if (!emp) {
        setForgotError('No account matched that HRMIS ID and registered Mobile Number.');
        return;
      }
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      setPendingOtp({ hrmisId, mobileNumber: mobile, otp });
      setForgotStep(2);
    } finally {
      setForgotLoading(false);
    }
  }

  async function handleVerifyOtp() {
    setForgotError('');
    setForgotSuccess('');
    const enteredOtp = fpOtpInput.trim();
    const newPan = fpNewPan.trim().toUpperCase();

    if (!pendingOtp || enteredOtp !== pendingOtp.otp) {
      setForgotError('Invalid OTP. Please check and try again.');
      return;
    }
    if (!newPan || newPan.length < 4) {
      setForgotError('Please enter a valid new password / PAN Number.');
      return;
    }

    setForgotLoading(true);
    try {
      const master = getMasterData();
      const idx = master.findIndex(
        (e) => String(e.hrmisId || '').toUpperCase() === pendingOtp.hrmisId
      );
      if (idx !== -1) {
        master[idx] = { ...master[idx], panNumber: newPan };
        saveMasterData(master);
      }

      const url = getSheetUrl();
      if (url) {
        try {
          await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({
              action: 'reset_password',
              hrmisId: pendingOtp.hrmisId,
              panNumber: newPan,
            }),
          });
        } catch {
          // Local update already succeeded
        }
      }

      setPendingOtp(null);
      setForgotStep(3);
      setForgotSuccess(
        'Password updated successfully. You can now sign in with your new password.'
      );
    } finally {
      setForgotLoading(false);
    }
  }

  const inputCls =
    'w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0b4f8c]/25 focus:border-[#0b4f8c] transition';

  return (
    <div className="min-h-screen w-full bg-[#f4f7fb] flex flex-col lg:grid lg:grid-cols-12">
      {/* Desktop Left Institutional Brand Panel */}
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-5 bg-[#0a3661] text-white flex-col justify-between p-10 xl:p-14">
        <div>
          <div className="inline-flex items-center justify-center bg-white rounded-2xl p-3 shadow-sm mb-8">
            <NhmLogo className="w-24 h-auto" />
          </div>
          <p className="text-sm font-medium text-sky-200 mb-3">
            National Health Mission · West Bengal
          </p>
          <h1
            className="text-3xl xl:text-4xl font-bold leading-tight tracking-tight text-white"
            style={{ textWrap: 'balance' }}
          >
            Standard Format for Leave Application
          </h1>
          <p className="mt-4 text-base text-slate-200 leading-relaxed max-w-md">
            Prepare, review, and download official Annexure-I leave applications in strict 2-page A4 format while tracking financial year balances from mobile or desktop.
          </p>
        </div>

        <div className="space-y-4 pt-8 border-t border-white/15">
          <div className="flex items-start gap-3">
            <FileText className="w-5 h-5 text-sky-200 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="text-sm font-semibold text-white">Exact 2-Page A4 Export</div>
              <div className="text-xs text-slate-300 mt-0.5">
                Print-ready Annexure-I layout with certification and approval blocks.
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Smartphone className="w-5 h-5 text-sky-200 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="text-sm font-semibold text-white">Mobile & Desktop Ready</div>
              <div className="text-xs text-slate-300 mt-0.5">
                Scaled A4 preview on phones, full table and sidebar workspace on desktop.
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-sky-200 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="text-sm font-semibold text-white">Role-Based Leave Balances</div>
              <div className="text-xs text-slate-300 mt-0.5">
                Personal balance tracking for employees and full reporting for Master Admin.
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Authentication Form Panel (Full Screen on Mobile) */}
      <main className="flex-1 lg:col-span-7 xl:col-span-7 flex flex-col items-center justify-center px-4 py-6 sm:px-8 sm:py-10">
        <div className="w-full max-w-[460px]">
          {/* Mobile Institutional Header */}
          <div className="lg:hidden text-center mb-6">
            <div className="inline-flex items-center justify-center bg-white rounded-2xl p-2.5 border border-slate-200 mb-3">
              <NhmLogo className="w-20 h-auto" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              NHM, West Bengal — Leave Portal
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Annexure-I Leave Application ·{' '}
              {isSheetConnected ? 'Google Sheet connected' : 'Local MasterData mode'}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Desktop Form Heading + Data Mode Text */}
            <div className="hidden lg:flex items-baseline justify-between px-7 pt-7 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Sign in to your account</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Annexure-I Portal ·{' '}
                  {isSheetConnected ? 'Google Sheet connected' : 'Local MasterData mode'}
                </p>
              </div>
            </div>

            {/* Segmented Auth Tabs */}
            <div className="px-5 pt-5 lg:px-7 lg:pt-2">
              <div
                className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl"
                role="tablist"
                aria-label="Authentication mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'login'}
                  onClick={() => switchTab('login')}
                  className={`min-h-[42px] px-2 rounded-lg text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
                    activeTab === 'login'
                      ? 'bg-white text-[#0b4f8c] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Employee
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'master'}
                  onClick={() => switchTab('master')}
                  className={`min-h-[42px] px-2 rounded-lg text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
                    activeTab === 'master'
                      ? 'bg-white text-[#0b4f8c] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Master Admin
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'signup'}
                  onClick={() => switchTab('signup')}
                  className={`min-h-[42px] px-2 rounded-lg text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
                    activeTab === 'signup'
                      ? 'bg-white text-[#0b4f8c] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Create Account
                </button>
              </div>
            </div>

            {/* 1. Employee Login */}
            {activeTab === 'login' && (
              <form onSubmit={handleEmployeeLogin} className="p-5 sm:p-7 space-y-4">
                {loginError && (
                  <div className="bg-red-50 border border-red-200 text-red-800 text-sm rounded-xl px-4 py-3">
                    {loginError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="loginHrmis"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    HRMIS ID
                  </label>
                  <input
                    id="loginHrmis"
                    type="text"
                    required
                    autoComplete="username"
                    value={loginHrmis}
                    onChange={(e) => setLoginHrmis(e.target.value.toUpperCase())}
                    placeholder="e.g., NHMWB1001"
                    className={`${inputCls} font-mono tracking-wide uppercase`}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="loginPan"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Password (PAN Number)
                    </label>
                    <button
                      type="button"
                      onClick={() => switchTab('forgot')}
                      className="text-xs font-semibold text-[#0b4f8c] hover:underline py-1"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="loginPan"
                      type={showLoginPan ? 'text' : 'password'}
                      required
                      maxLength={10}
                      autoComplete="current-password"
                      value={loginPan}
                      onChange={(e) => setLoginPan(e.target.value.toUpperCase())}
                      placeholder="Enter PAN Number"
                      className={`${inputCls} pr-12 font-mono tracking-wider uppercase`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPan((v) => !v)}
                      aria-label={showLoginPan ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 w-11 flex items-center justify-center text-slate-500 hover:text-slate-800"
                    >
                      {showLoginPan ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full min-h-[48px] rounded-xl bg-[#0b4f8c] hover:bg-[#083c6b] disabled:opacity-60 text-white font-semibold text-sm transition cursor-pointer"
                >
                  {loginLoading ? 'Verifying...' : 'Sign In as Employee'}
                </button>
              </form>
            )}

            {/* 2. Master Admin Login */}
            {activeTab === 'master' && (
              <form onSubmit={handleMasterLogin} className="p-5 sm:p-7 space-y-4">
                <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 leading-relaxed">
                  Master Admin access provides all-employee leave balance reports, financial year filtering, CSV export, and Google Sheet setup.
                </p>

                {masterError && (
                  <div className="bg-red-50 border border-red-200 text-red-800 text-sm rounded-xl px-4 py-3">
                    {masterError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="masterId"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Master Login ID
                  </label>
                  <input
                    id="masterId"
                    type="text"
                    required
                    value={masterId}
                    onChange={(e) => setMasterId(e.target.value.toUpperCase())}
                    placeholder="Enter Master Login ID"
                    className={`${inputCls} font-mono tracking-wide uppercase`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="masterPass"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Master Password
                  </label>
                  <div className="relative">
                    <input
                      id="masterPass"
                      type={showMasterPass ? 'text' : 'password'}
                      required
                      value={masterPass}
                      onChange={(e) => setMasterPass(e.target.value)}
                      placeholder="Enter Master Password"
                      className={`${inputCls} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowMasterPass((v) => !v)}
                      aria-label={showMasterPass ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 w-11 flex items-center justify-center text-slate-500 hover:text-slate-800"
                    >
                      {showMasterPass ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={masterLoading}
                  className="w-full min-h-[48px] rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold text-sm transition cursor-pointer"
                >
                  {masterLoading ? 'Signing in...' : 'Sign In as Master Admin'}
                </button>
              </form>
            )}

            {/* 3. Create Account */}
            {activeTab === 'signup' && (
              <form onSubmit={handleSignup} className="p-5 sm:p-7 space-y-3.5">
                {signupError && (
                  <div className="bg-red-50 border border-red-200 text-red-800 text-sm rounded-xl px-4 py-3">
                    {signupError}
                  </div>
                )}

                <div>
                  <label htmlFor="suName" className="block text-xs font-semibold text-slate-700 mb-1">
                    1. Name of Employee *
                  </label>
                  <input
                    id="suName"
                    type="text"
                    required
                    value={suName}
                    onChange={(e) => setSuName(e.target.value.toUpperCase())}
                    placeholder="Enter full name"
                    className={`${inputCls} uppercase`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="suDesignation"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    2. Designation *
                  </label>
                  <input
                    id="suDesignation"
                    type="text"
                    required
                    value={suDesignation}
                    onChange={(e) => setSuDesignation(e.target.value.toUpperCase())}
                    placeholder="e.g., Staff Nurse / BPC ASHA / DEO"
                    className={`${inputCls} uppercase`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="suPosting"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    3. Place of Posting *
                  </label>
                  <input
                    id="suPosting"
                    type="text"
                    required
                    value={suPosting}
                    onChange={(e) => setSuPosting(e.target.value.toUpperCase())}
                    placeholder="e.g., Jagatballavpur RH, Howrah"
                    className={`${inputCls} uppercase`}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="suHrmis"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      4. HRMIS ID *
                    </label>
                    <input
                      id="suHrmis"
                      type="text"
                      required
                      value={suHrmis}
                      onChange={(e) => setSuHrmis(e.target.value.toUpperCase())}
                      placeholder="e.g., NHMWB1004"
                      className={`${inputCls} font-mono uppercase`}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="suMobile"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      5. Mobile Number *
                    </label>
                    <input
                      id="suMobile"
                      type="tel"
                      required
                      maxLength={10}
                      inputMode="numeric"
                      pattern="[0-9]{10}"
                      value={suMobile}
                      onChange={(e) => setSuMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-digit number"
                      className={`${inputCls} font-mono tabular-nums`}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="suPan" className="block text-xs font-semibold text-slate-700 mb-1">
                    6. PAN Number (Login Password) *
                  </label>
                  <input
                    id="suPan"
                    type="text"
                    required
                    maxLength={10}
                    value={suPan}
                    onChange={(e) => setSuPan(e.target.value.toUpperCase())}
                    placeholder="ABCDE1234F"
                    className={`${inputCls} font-mono tracking-wider uppercase`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={signupLoading}
                  className="w-full min-h-[48px] mt-1 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-semibold text-sm transition cursor-pointer"
                >
                  {signupLoading ? 'Checking & creating...' : 'Create Account & Sign In'}
                </button>
              </form>
            )}

            {/* 4. Forgot Password (Mobile OTP) */}
            {activeTab === 'forgot' && (
              <div className="p-5 sm:p-7 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    Reset Password via Mobile OTP
                  </h3>
                  <button
                    type="button"
                    onClick={() => switchTab('login')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0b4f8c] hover:underline shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back
                  </button>
                </div>

                {forgotError && (
                  <div className="bg-red-50 border border-red-200 text-red-800 text-sm rounded-xl px-4 py-3">
                    {forgotError}
                  </div>
                )}

                {forgotSuccess && (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-xl px-4 py-3">
                    {forgotSuccess}
                  </div>
                )}

                {forgotStep === 1 && (
                  <div className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="fpHrmis"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Registered HRMIS ID
                      </label>
                      <input
                        id="fpHrmis"
                        type="text"
                        value={fpHrmis}
                        onChange={(e) => setFpHrmis(e.target.value.toUpperCase())}
                        placeholder="Enter HRMIS ID"
                        className={`${inputCls} font-mono uppercase`}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="fpMobile"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Registered 10-Digit Mobile Number
                      </label>
                      <input
                        id="fpMobile"
                        type="tel"
                        maxLength={10}
                        inputMode="numeric"
                        value={fpMobile}
                        onChange={(e) =>
                          setFpMobile(e.target.value.replace(/\D/g, '').slice(0, 10))
                        }
                        placeholder="Enter registered mobile number"
                        className={`${inputCls} font-mono tabular-nums`}
                      />
                    </div>
                    <button
                      type="button"
                      disabled={forgotLoading}
                      onClick={handleSendOtp}
                      className="w-full min-h-[48px] rounded-xl bg-[#0b4f8c] hover:bg-[#083c6b] disabled:opacity-60 text-white text-sm font-semibold transition cursor-pointer"
                    >
                      {forgotLoading ? 'Verifying...' : 'Send OTP'}
                    </button>
                  </div>
                )}

                {forgotStep === 2 && pendingOtp && (
                  <div className="space-y-3.5">
                    <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-xl px-4 py-3 leading-relaxed">
                      OTP generated for mobile ending in{' '}
                      <span className="font-mono font-semibold">
                        {pendingOtp.mobileNumber.slice(-4)}
                      </span>
                      . Verification code:{' '}
                      <span className="font-mono font-bold text-sm tracking-widest">
                        {pendingOtp.otp}
                      </span>
                    </div>
                    <div>
                      <label
                        htmlFor="fpOtpInput"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Enter 6-Digit OTP
                      </label>
                      <input
                        id="fpOtpInput"
                        type="text"
                        maxLength={6}
                        inputMode="numeric"
                        value={fpOtpInput}
                        onChange={(e) =>
                          setFpOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                        }
                        placeholder="6-digit OTP"
                        className={`${inputCls} font-mono text-center font-semibold tracking-widest tabular-nums`}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="fpNewPan"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        New Password / Updated PAN Number
                      </label>
                      <input
                        id="fpNewPan"
                        type="text"
                        maxLength={10}
                        value={fpNewPan}
                        onChange={(e) => setFpNewPan(e.target.value.toUpperCase())}
                        placeholder="Enter new password / PAN"
                        className={`${inputCls} font-mono tracking-wider uppercase`}
                      />
                    </div>
                    <button
                      type="button"
                      disabled={forgotLoading}
                      onClick={handleVerifyOtp}
                      className="w-full min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-sm font-semibold transition cursor-pointer"
                    >
                      {forgotLoading ? 'Updating...' : 'Verify OTP & Reset Password'}
                    </button>
                  </div>
                )}

                {forgotStep === 3 && (
                  <button
                    type="button"
                    onClick={() => switchTab('login')}
                    className="w-full min-h-[48px] rounded-xl bg-[#0b4f8c] hover:bg-[#083c6b] text-white text-sm font-semibold transition cursor-pointer"
                  >
                    Return to Sign In
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
