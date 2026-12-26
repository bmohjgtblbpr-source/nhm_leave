import { useEffect, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { ArrowLeft, Download, Maximize2, Minimize2, Printer } from 'lucide-react';
import { PreviewData } from '../types/portal';
import { NhmLogo } from './NhmLogo';

interface AnnexurePreviewProps {
  data: PreviewData;
  onBack: () => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function AnnexurePreview({ data, onBack, onToast }: AnnexurePreviewProps) {
  const { record, fy1, fy2 } = data;
  const page1Ref = useRef<HTMLDivElement>(null);
  const page2Ref = useRef<HTMLDivElement>(null);
  const offscreenRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [fitMode, setFitMode] = useState(true);
  const [scale, setScale] = useState(1);
  const [downloading, setDownloading] = useState(false);

  // Responsive A4 fit-to-width calculation for mobile/tablet/small laptops
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const available = el.clientWidth;
      if (!available) return;
      const next = Math.min(1, available / 794);
      setScale(next);
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const appliedScale = fitMode ? scale : 1;
  // Two 1123px pages + 24px gap
  const totalUnscaledHeight = 1123 * 2 + 24;

  async function handleDownloadPDF() {
    if (!page1Ref.current || !page2Ref.current || !offscreenRef.current) return;
    setDownloading(true);
    const host = offscreenRef.current;
    host.innerHTML = '';

    try {
      const p1 = page1Ref.current.cloneNode(true) as HTMLElement;
      const p2 = page2Ref.current.cloneNode(true) as HTMLElement;
      [p1, p2].forEach((p) => {
        p.style.margin = '0';
        p.style.boxShadow = 'none';
        p.style.width = '794px';
        p.style.height = '1123px';
        host.appendChild(p);
      });

      const opts = {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        width: 794,
        height: 1123,
        windowWidth: 794,
        windowHeight: 1123,
      };
      const c1 = await html2canvas(p1, opts);
      const c2 = await html2canvas(p2, opts);

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      pdf.addImage(c1.toDataURL('image/jpeg', 0.98), 'JPEG', 0, 0, 210, 297);
      pdf.addPage('a4', 'portrait');
      pdf.addImage(c2.toDataURL('image/jpeg', 0.98), 'JPEG', 0, 0, 210, 297);

      const safeName = (record.applicantName || 'Applicant').replace(/[^a-zA-Z0-9]+/g, '_');
      pdf.save(`NHM_Leave_Application_${safeName}.pdf`);
      onToast('Downloaded strict 2-page A4 PDF.');
    } catch {
      onToast('PDF export failed. Please use Print / Save PDF.', 'error');
    } finally {
      host.innerHTML = '';
      setDownloading(false);
    }
  }

  return (
    <div className="print-only-root max-w-5xl mx-auto">
      {/* Offscreen host for exact unscaled A4 PDF capture */}
      <div id="pdfOffscreenHost" ref={offscreenRef} aria-hidden="true" />

      {/* Preview Action Toolbar */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 mb-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Annexure-I Application Ready (2-Page A4)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Review both pages below, then download the PDF or print directly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold transition whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Edit Details
          </button>

          {scale < 0.98 && (
            <button
              type="button"
              onClick={() => setFitMode((v) => !v)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold transition whitespace-nowrap cursor-pointer"
            >
              {fitMode ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
              {fitMode ? '100% Size' : 'Fit Screen'}
            </button>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold transition whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print / Save PDF
          </button>

          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadPDF}
            className="min-h-[42px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {downloading ? 'Generating PDF...' : 'Download PDF'}
          </button>
        </div>
      </div>

      {/* Responsive Scaled A4 Container */}
      <div
        ref={containerRef}
        className={`w-full ${fitMode ? 'overflow-hidden' : 'overflow-x-auto pb-4'}`}
      >
        <div
          className="a4-scale-outer mx-auto"
          style={{
            width: fitMode ? `${794 * appliedScale}px` : '794px',
            height: fitMode ? `${totalUnscaledHeight * appliedScale}px` : 'auto',
          }}
        >
          <div
            className="a4-scale-inner flex flex-col gap-6"
            style={{
              width: '794px',
              transform: fitMode ? `scale(${appliedScale})` : 'none',
              transformOrigin: 'top left',
            }}
          >
            {/* ==================== PAGE 1 ==================== */}
            <div ref={page1Ref} className="doc-page">
              <div className="doc-annexure-top-right">Annexure-I</div>
              <div className="doc-header-grid">
                <div className="doc-logo-box">
                  <NhmLogo className="w-[104px] h-auto" />
                </div>
                <div className="doc-title-box">
                  <div className="doc-main-title">
                    Standard Format for Leave Application NHM, West Bengal
                  </div>
                </div>
              </div>

              <table className="doc-field-table">
                <tbody>
                  <tr>
                    <td className="doc-label">1. Name of the Applicant</td>
                    <td className="doc-colon">:</td>
                    <td className="doc-value">{record.applicantName}</td>
                  </tr>
                  <tr>
                    <td className="doc-label">2. Designation</td>
                    <td className="doc-colon">:</td>
                    <td className="doc-value">{record.designation}</td>
                  </tr>
                  <tr>
                    <td className="doc-label">
                      3. Place of Posting (BPMU/ULB/Health Facility of District)/DPMU/District
                      MCH/CPMU/Facilities of Kolkata and MCH/SPMU*
                      <br />
                      <span style={{ fontSize: '11px', fontStyle: 'italic' }}>
                        (Also mention the name of block, district, facility or unit as applicable)
                      </span>
                    </td>
                    <td className="doc-colon">:</td>
                    <td className="doc-value">{record.placeOfPosting}</td>
                  </tr>
                  <tr>
                    <td colSpan={3} style={{ paddingTop: '6px', fontWeight: 'bold' }}>
                      4. Details of leave applied for -
                    </td>
                  </tr>
                  <tr>
                    <td className="doc-label doc-sub-indent">
                      4.1. Nature (CL/AL/Maternity Leave/C.A.L/Q.L)
                    </td>
                    <td className="doc-colon">:</td>
                    <td className="doc-value">{record.leaveNature}</td>
                  </tr>
                  <tr>
                    <td className="doc-label doc-sub-indent">4.2. Period (Date/Dates)</td>
                    <td className="doc-colon">:</td>
                    <td className="doc-value">
                      From {record.leaveFrom} &nbsp;&nbsp; To {record.leaveTo}
                    </td>
                  </tr>
                  <tr>
                    <td className="doc-label doc-sub-indent">
                      4.3. Ground on which leave is applied for
                    </td>
                    <td className="doc-colon">:</td>
                    <td className="doc-value">{record.ground}</td>
                  </tr>
                  <tr>
                    <td className="doc-label doc-sub-indent">
                      4.4. No. of total working days for which Leave applied for
                    </td>
                    <td className="doc-colon">:</td>
                    <td className="doc-value">{record.workingDays} day(s)</td>
                  </tr>
                </tbody>
              </table>

              <div style={{ marginTop: '8px', marginBottom: '6px' }}>
                5. Leave already availed in the FY 20
                <span className="doc-fill-inline">{fy1}</span> - 20
                <span className="doc-fill-inline">{fy2}</span>:
              </div>
              <div className="doc-availed-grid">
                <div className="doc-availed-box">
                  Casual Leave <span className="doc-availed-val">{record.availedCL}</span> (No. of
                  Days)
                </div>
                <div className="doc-availed-box">
                  Annual Leave <span className="doc-availed-val">{record.availedAL}</span> (No. of
                  Days)
                </div>
                <div className="doc-availed-box">
                  Maternity Leave <span className="doc-availed-val">{record.availedML}</span> (No.
                  of Days)
                </div>
                <div className="doc-availed-box">
                  Child Adoption Leave{' '}
                  <span className="doc-availed-val">{record.availedCAL}</span> (No. of Days)
                </div>
                <div className="doc-availed-box">
                  Quarantine Leave <span className="doc-availed-val">{record.availedQL}</span> (No.
                  of Days)
                </div>
              </div>

              <table className="doc-field-table">
                <tbody>
                  <tr>
                    <td colSpan={3} style={{ fontWeight: 'bold' }}>
                      6. Details of last leave availed
                    </td>
                  </tr>
                  <tr>
                    <td className="doc-label doc-sub-indent">
                      6.1. Nature (C.L/A.L/Maternity Leave/C.A.L/Q.L)
                    </td>
                    <td className="doc-colon">:</td>
                    <td className="doc-value">{record.lastLeaveNature}</td>
                  </tr>
                  <tr>
                    <td className="doc-label doc-sub-indent">6.2. Period (Date/Dates)</td>
                    <td className="doc-colon">:</td>
                    <td className="doc-value">
                      {record.lastLeaveNature === 'Nil'
                        ? 'Nil'
                        : `From ${record.lastLeaveFrom}   To ${record.lastLeaveTo}`}
                    </td>
                  </tr>
                  <tr>
                    <td className="doc-label">7. Permission for Station Leave</td>
                    <td className="doc-colon">:</td>
                    <td className="doc-value">{record.stationLeave}</td>
                  </tr>
                  <tr>
                    <td className="doc-label doc-sub-indent">
                      7.1. Contact details during station leave
                    </td>
                    <td className="doc-colon">:</td>
                    <td className="doc-value">{record.stationContact}</td>
                  </tr>
                </tbody>
              </table>

              <div className="doc-sig-row" style={{ marginTop: '42px' }}>
                <div>
                  Date: <span className="doc-fill-inline">{record.applicationDate}</span>
                </div>
                <div className="doc-sig-right">
                  <div className="doc-sig-line">Signature of Applicant</div>
                </div>
              </div>

              <div style={{ marginTop: '34px', fontWeight: 'bold' }}>
                Forwarded/Recommended by the Immediate Reporting Officer
              </div>

              <div className="doc-sig-row" style={{ marginTop: '46px' }}>
                <div>Date: __________________________</div>
                <div className="doc-sig-right">
                  <div className="doc-sig-line">(Signature with Designation)</div>
                </div>
              </div>
            </div>

            {/* ==================== PAGE 2 ==================== */}
            <div ref={page2Ref} className="doc-page">
              <div style={{ marginBottom: '10px', textAlign: 'justify' }}>
                <strong>
                  8. Current Leave Status as certified by the Authorised Representative of HR
                  Cell/Dy.CMOH (in charge of HR)/Immediate Reporting Officer:
                </strong>
              </div>

              <table className="doc-data-table" style={{ fontSize: '12.2px' }}>
                <thead>
                  <tr>
                    <th style={{ width: '24%' }}>Type of Leave</th>
                    <th style={{ width: '20%' }}>
                      Admissible leave in the FY 20{fy1}-20{fy2}
                    </th>
                    <th style={{ width: '22%' }}>
                      Leave already availed till date of application in the FY 20{fy1}-20{fy2}
                    </th>
                    <th style={{ width: '34%' }}>Certification</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="left-cell">Casual Leave</td>
                    <td>14 days</td>
                    <td style={{ fontWeight: 'bold' }}>{record.availedCL}</td>
                    <td
                      rowSpan={5}
                      className="left-cell"
                      style={{ lineHeight: 1.65, padding: '10px' }}
                    >
                      Certified that <span className="doc-fill-inline">{record.leaveNature}</span>{' '}
                      (Nature of leave) for{' '}
                      <span className="doc-fill-inline">{record.workingDays}</span> (No. of Day /
                      Days) from <span className="doc-fill-inline">{record.leaveFrom}</span> (Date)
                      to <span className="doc-fill-inline">{record.leaveTo}</span> (Date) is
                      admissible as per existing leave entitlement of employees under National
                      Health Mission (NHM).
                    </td>
                  </tr>
                  <tr>
                    <td className="left-cell">Annual Leave</td>
                    <td>30 days</td>
                    <td style={{ fontWeight: 'bold' }}>{record.availedAL}</td>
                  </tr>
                  <tr>
                    <td className="left-cell">Maternity Leave (In case of female employees)</td>
                    <td>180 days</td>
                    <td style={{ fontWeight: 'bold' }}>{record.availedML}</td>
                  </tr>
                  <tr>
                    <td className="left-cell">Child Adoption Leave</td>
                    <td>180 days</td>
                    <td style={{ fontWeight: 'bold' }}>{record.availedCAL}</td>
                  </tr>
                  <tr>
                    <td className="left-cell">Quarantine Leave</td>
                    <td>Upto a maximum of 21 days</td>
                    <td style={{ fontWeight: 'bold' }}>{record.availedQL}</td>
                  </tr>
                </tbody>
              </table>

              <div className="doc-sig-row" style={{ marginTop: '56px' }}>
                <div>Date: __________________________</div>
                <div className="doc-sig-right" style={{ maxWidth: '310px' }}>
                  <div className="doc-sig-line">
                    Signature of Authorized Representative of HR Cell/Dy.CMOH (In-charge of
                    HR)/Immediate Reporting Officer
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '48px', textAlign: 'justify' }}>
                <strong>9. For a maximum of 3/7 days of leave:</strong>
                <br />
                Approved by Head of Office - BMOH/BMOH-in charge / In-Charge of ULB/In-charge of
                Concerned Facility (SDH, SGH, DH, RH)/CMOH/CMOH-in charge/In-charge of Concerned
                District MCH/In-charge of Concerned Municipal Corporation/Municipality/Programme
                Officer In-Charge of HR
                <div className="doc-sig-row" style={{ marginTop: '56px' }}>
                  <div>Date: __________________________</div>
                  <div className="doc-sig-right">
                    <div className="doc-sig-line">Signature</div>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '52px', textAlign: 'justify' }}>
                <strong>10. Beyond 3/7 days of leave:</strong>
                <br />
                Approved by Head of Office – CMOH/ CMOH-in charge / In-charge of Concerned MCH/
                In-charge of Concerned Facilities (Kolkata &amp; MCH-Kolkata)/In-charge of
                Concerned Municipal Corporation/Municipality/Executive Director, WBSH&amp;FW Samiti
                <div className="doc-sig-row" style={{ marginTop: '56px' }}>
                  <div>Date: __________________________</div>
                  <div className="doc-sig-right">
                    <div className="doc-sig-line">Signature</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
