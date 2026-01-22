import React, { useState, useEffect } from 'react';
import { X, Printer, ArrowLeft, ZoomIn, ZoomOut, Maximize, Download, MessageSquare, ClipboardCheck, CheckCircle2, UserCheck, Lock } from 'lucide-react';
import { formatNumber, formatWeight } from '../utils';
import { useLanguage } from '../contexts/LanguageContext';
import { InspectionReport } from './InspectionReport';
import { AppSettings, InspectionChecklistState, Inspector } from '../types';

interface DetailModalProps {
  data: any;
  onClose: () => void;
  title: string;
  settings: AppSettings;
  onUpdateItem?: (id: string, updates: any) => void;
  currentUser?: Inspector | null;
}

export const DetailModal: React.FC<DetailModalProps> = ({ data, onClose, title, settings, onUpdateItem, currentUser }) => {
  const { t } = useLanguage();
  const [showReport, setShowReport] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(0.65); // Default scale to fit mostly
  const [isDownloading, setIsDownloading] = useState(false);
  
  // Initialize from stored data if available, else default
  const [reportRemark, setReportRemark] = useState(data.inspection_remark || '');
  const [checklist, setChecklist] = useState<InspectionChecklistState>(
      data.inspection_checklist || {
        edge: 'undamaged',
        surface: 'no_rust',
        packing: 'good'
      }
  );
  
  // Auto-select current user if no inspector is assigned yet
  const [selectedInspectorId, setSelectedInspectorId] = useState<string>(
      data.inspector_id || currentUser?.id || ''
  );

  // Helper to persist changes
  const updateParent = (updates: any) => {
    if (onUpdateItem && data.id) {
       onUpdateItem(data.id, updates);
    }
  };

  // Effect to auto-save the default inspector selection if it changed from empty
  useEffect(() => {
     if (!data.inspector_id && currentUser?.id && selectedInspectorId === currentUser.id) {
         updateParent({ inspector_id: currentUser.id });
     }
  }, []);

  const handleChecklistChange = (key: keyof InspectionChecklistState, val: string) => {
      const newChecklist = { ...checklist, [key]: val };
      setChecklist(newChecklist);
      updateParent({ inspection_checklist: newChecklist });
  };

  const handleRemarkChange = (val: string) => {
      setReportRemark(val);
      updateParent({ inspection_remark: val });
  };

  const handleInspectorChange = (id: string) => {
      setSelectedInspectorId(id);
      updateParent({ inspector_id: id });
  };

  // Reset zoom when opening report
  useEffect(() => {
    if (showReport) {
        setZoomLevel(0.65);
    }
  }, [showReport]);

  if (!data) return null;

  const handlePrint = () => {
    // Attempt to select the specific print area
    const printContent = document.querySelector('.print-area');
    
    if (printContent) {
      // Open a new window to bypass potential sandbox restrictions on the main window
      // and to provide a clean print context.
      const printWindow = window.open('', '_blank', 'width=900,height=800');
      
      if (printWindow) {
        // Construct the HTML document for the print window
        // We inject Tailwind CDN again to ensure styles are applied correctly.
        const html = `
          <!DOCTYPE html>
          <html>
            <head>
              <title>Inspection Report - Print</title>
              <script src="https://cdn.tailwindcss.com"></script>
              <script>
                tailwind.config = {
                  theme: {
                    extend: {
                      colors: {
                        erp: {
                          50: '#f8fafc',
                          100: '#f1f5f9',
                          200: '#e2e8f0',
                          300: '#cbd5e1',
                          400: '#94a3b8',
                          500: '#64748b',
                          600: '#475569',
                          700: '#334155',
                          800: '#1e293b',
                          900: '#0f172a',
                        }
                      }
                    }
                  }
                }
              </script>
              <style>
                body { 
                  background-color: white;
                  display: flex;
                  justify-content: center;
                }
                @media print {
                  @page { size: A4; margin: 0; }
                  body { margin: 0; padding: 0; }
                  .print-area {
                     border: none !important; /* Optional: remove border for print if needed, but the design has a border */
                     width: 100% !important;
                     max-width: none !important;
                  }
                }
              </style>
            </head>
            <body>
              ${printContent.outerHTML}
              <script>
                // Wait for Tailwind to parse classes
                setTimeout(() => {
                  window.print();
                  // window.close(); // Optional: auto-close
                }, 800);
              </script>
            </body>
          </html>
        `;

        printWindow.document.write(html);
        printWindow.document.close(); // Ensure content is rendered
      } else {
        alert("Pop-up blocked. Please allow pop-ups for this site to print.");
      }
    } else {
        // Fallback
        window.print();
    }
  };

  const handleDownloadPDF = () => {
    const element = document.querySelector('.print-area');
    if (!element) return;

    setIsDownloading(true);

    // Filename format: [Incoming No]_[Batch No].pdf
    const incoming = data.incoming_document || 'Unknown';
    const batch = data.batch || 'Unknown';
    const fileName = `${incoming}_${batch}.pdf`;

    const opt = {
      margin:       5, 
      filename:     fileName,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true, logging: false },
      jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    // @ts-ignore - html2pdf loaded via CDN
    if (window.html2pdf) {
      // @ts-ignore
      window.html2pdf().set(opt).from(element).save().then(() => {
        setIsDownloading(false);
      }).catch((err: any) => {
        console.error('PDF Generation Error:', err);
        setIsDownloading(false);
        alert('Failed to generate PDF. Please try again.');
      });
    } else {
      alert("PDF library is loading or not available.");
      setIsDownloading(false);
    }
  };

  const handleZoomIn = () => setZoomLevel(prev => Math.min(prev + 0.1, 1.5));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(prev - 0.1, 0.3));
  const handleFit = () => setZoomLevel(0.65);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className={`bg-white rounded-xl shadow-2xl w-full flex flex-col transition-all duration-300 ${showReport ? 'max-w-6xl h-[95vh]' : 'max-w-lg max-h-[90vh]'}`}>
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 rounded-t-xl no-print flex-shrink-0">
          <div className="flex items-center gap-3">
             {showReport && (
                 <button onClick={() => setShowReport(false)} className="p-1 hover:bg-slate-200 rounded-full text-slate-500">
                     <ArrowLeft size={20} />
                 </button>
             )}
             <div>
                <h2 className="text-lg font-bold text-slate-800">{showReport ? t('report_title') : title}</h2>
                <p className="text-xs text-slate-500 mt-0.5">{showReport ? 'Print or Download' : 'Full details for selected item'}</p>
             </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-500 hover:text-slate-700"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className={`overflow-auto custom-scrollbar flex-1 relative ${showReport ? 'bg-gray-200/50 overflow-hidden' : 'p-6'}`}>
          {showReport ? (
             <div className="w-full h-full relative flex items-start justify-center overflow-auto custom-scrollbar p-4">
                 
                 {/* Zoom Controls */}
                 <div className="absolute bottom-6 right-6 flex flex-col gap-2 bg-white/90 p-2 rounded-lg shadow-md backdrop-blur border border-slate-200 z-20 no-print">
                    <button onClick={handleZoomIn} className="p-2 hover:bg-slate-100 rounded text-slate-600 transition-colors" title="Zoom In"><ZoomIn size={20}/></button>
                    <button onClick={handleFit} className="p-2 hover:bg-slate-100 rounded text-slate-600 transition-colors" title="Fit to Screen"><Maximize size={20}/></button>
                    <button onClick={handleZoomOut} className="p-2 hover:bg-slate-100 rounded text-slate-600 transition-colors" title="Zoom Out"><ZoomOut size={20}/></button>
                    <div className="text-[10px] text-center font-mono text-slate-400 border-t border-slate-100 pt-1 mt-1 select-none">{Math.round(zoomLevel * 100)}%</div>
                 </div>

                 {/* Scalable Container */}
                 <div 
                    style={{ 
                        transform: `scale(${zoomLevel})`,
                        transformOrigin: 'top center',
                        transition: 'transform 0.2s cubic-bezier(0.25, 0.8, 0.25, 1)'
                    }}
                    className="shadow-2xl bg-white origin-top"
                 >
                    <InspectionReport 
                      data={{...data, inspector_id: selectedInspectorId}}
                      settings={settings} 
                      customRemark={reportRemark} 
                      inspectionChecklist={checklist}
                    />
                 </div>
             </div>
          ) : (
             <div className="space-y-6">
                 {/* Data List */}
                 <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
                    {Object.entries(data).map(([key, value]) => {
                       // Skip internal ID and inspection props
                       if (key === 'id' || key === 'inspection_checklist' || key === 'inspection_remark' || key === 'inspector_id') return null; 
                       
                       let displayValue = value as React.ReactNode;
                       const isWeight = key.includes('weight');

                       // Formatting
                       if (typeof value === 'number') {
                         if (isWeight) {
                            displayValue = <span className="font-mono text-slate-700">{formatWeight(value)} Ton</span>;
                         } else {
                            displayValue = <span className="font-mono text-slate-700">{formatNumber(value)}</span>;
                         }
                       }
                       if (value === '' || value === null || value === undefined) {
                         displayValue = <span className="text-slate-300 italic text-xs">Empty</span>;
                       }
                       
                       // Highlighting specific keys
                       const isStatus = key.includes('status');

                       // Format Key Label (snake_case to Title Case)
                       const label = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

                       return (
                         <div key={key} className={`sm:col-span-1 p-2 rounded-md ${isStatus || isWeight ? 'bg-slate-50' : ''}`}>
                           <dt className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{label}</dt>
                           <dd className="text-sm text-slate-800 font-medium break-words leading-relaxed">
                             {displayValue}
                           </dd>
                         </div>
                       );
                    })}
                 </dl>

                 {/* Custom Remark Input & Inspector */}
                 <div className="space-y-4 pt-4 border-t border-slate-100">
                    
                    {/* Inspector Selector */}
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                           <UserCheck size={16} className="text-blue-600" />
                           Inspector
                        </label>
                        <div className="relative">
                            <select 
                                value={selectedInspectorId}
                                onChange={(e) => handleInspectorChange(e.target.value)}
                                disabled={!!currentUser}
                                className={`w-full border border-slate-300 rounded-md p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none appearance-none ${currentUser ? 'bg-slate-200/50 text-slate-500 cursor-not-allowed' : 'bg-white text-slate-800'}`}
                            >
                                <option value="">-- No Signature / Manual Sign --</option>
                                {settings.inspectors?.map(inspector => (
                                    <option key={inspector.id} value={inspector.id}>
                                        {inspector.name}
                                    </option>
                                ))}
                            </select>
                            {currentUser && (
                                <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-slate-400">
                                    <Lock size={14} />
                                </div>
                            )}
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1">
                            {currentUser 
                                ? "Locked to logged-in user." 
                                : (settings.inspectors?.length === 0 ? "No inspectors added. Go to Settings to add one." : "Select inspector manually.")
                            }
                        </p>
                    </div>

                    {/* Inspection Checklist Controls */}
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <label className="block text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
                           <ClipboardCheck size={16} className="text-emerald-600" />
                           Inspection Checklist Results
                        </label>
                        
                        <div className="grid grid-cols-1 gap-4">
                            {/* Edge Condition */}
                            <div>
                                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">สภาพขอบม้วน (Coil Edge)</span>
                                <div className="flex gap-4 mt-1.5">
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input type="radio" name="edge" 
                                            checked={checklist.edge === 'undamaged'} 
                                            onChange={() => handleChecklistChange('edge', 'undamaged')}
                                            className="text-blue-600 focus:ring-blue-500"
                                        />
                                        <span className="text-sm text-slate-700">ขอบไม่บี้ (Undamaged)</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input type="radio" name="edge" 
                                            checked={checklist.edge === 'damaged'} 
                                            onChange={() => handleChecklistChange('edge', 'damaged')}
                                            className="text-blue-600 focus:ring-blue-500"
                                        />
                                        <span className="text-sm text-slate-700">ขอบบี้ (Damaged)</span>
                                    </label>
                                </div>
                            </div>

                            {/* Surface Condition */}
                            <div>
                                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">สภาพผิว (Surface)</span>
                                <div className="flex flex-col gap-2 mt-1.5">
                                    <div className="flex gap-4">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input type="radio" name="surface" 
                                                checked={checklist.surface === 'no_rust'} 
                                                onChange={() => handleChecklistChange('surface', 'no_rust')}
                                                className="text-blue-600 focus:ring-blue-500"
                                            />
                                            <span className="text-sm text-slate-700">ไม่มีสนิม (No Rust)</span>
                                        </label>
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input type="radio" name="surface" 
                                                checked={checklist.surface === 'rust'} 
                                                onChange={() => handleChecklistChange('surface', 'rust')}
                                                className="text-blue-600 focus:ring-blue-500"
                                            />
                                            <span className="text-sm text-slate-700">สนิมกินผิว (Rust)</span>
                                        </label>
                                    </div>
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input type="radio" name="surface" 
                                            checked={checklist.surface === 'water_stain'} 
                                            onChange={() => handleChecklistChange('surface', 'water_stain')}
                                            className="text-blue-600 focus:ring-blue-500"
                                        />
                                        <span className="text-sm text-slate-700">คราบน้ำสนิมไม่กินผิว (Water Stain)</span>
                                    </label>
                                </div>
                            </div>

                            {/* Packing Condition */}
                            <div>
                                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">ลักษณะการแพ็ค (Packing)</span>
                                <div className="flex gap-4 mt-1.5">
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input type="radio" name="packing" 
                                            checked={checklist.packing === 'good'} 
                                            onChange={() => handleChecklistChange('packing', 'good')}
                                            className="text-blue-600 focus:ring-blue-500"
                                        />
                                        <span className="text-sm text-slate-700">สภาพดี (Good)</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input type="radio" name="packing" 
                                            checked={checklist.packing === 'damaged'} 
                                            onChange={() => handleChecklistChange('packing', 'damaged')}
                                            className="text-blue-600 focus:ring-blue-500"
                                        />
                                        <span className="text-sm text-slate-700">เสียหาย (Damaged)</span>
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Remark Input */}
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                            <MessageSquare size={16} className="text-blue-500" />
                            <span>Remark (For Inspection Report)</span>
                            <span className="text-[10px] font-normal text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                                Printed on report only
                            </span>
                        </label>
                        <textarea 
                            value={reportRemark}
                            onChange={(e) => handleRemarkChange(e.target.value)}
                            placeholder="Type additional remarks here to appear on the printed inspection report..."
                            className="w-full border border-slate-300 rounded-md p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none min-h-[60px] bg-white text-slate-800"
                        />
                    </div>
                 </div>
             </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 rounded-b-xl flex justify-between items-center no-print flex-shrink-0">
          <div>
            {!showReport && (data.batch || data.coil) && (
                <button 
                  onClick={() => setShowReport(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white text-sm font-medium rounded-lg hover:bg-slate-700 transition-colors shadow-sm"
                >
                   <Printer size={16} />
                   {t('btn_print_report')}
                </button>
            )}
             {showReport && (
               <div className="flex gap-3">
                  <button 
                    onClick={handleDownloadPDF}
                    disabled={isDownloading}
                    className="flex items-center gap-2 px-5 py-2 bg-emerald-600 text-white text-sm font-bold rounded-lg hover:bg-emerald-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                     <Download size={18} />
                     {isDownloading ? 'Generating...' : 'Download PDF'}
                  </button>
                  <button 
                    onClick={handlePrint}
                    className="flex items-center gap-2 px-5 py-2 bg-blue-600 text-white text-sm font-bold rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                  >
                     <Printer size={18} />
                     Print Now
                  </button>
               </div>
            )}
          </div>
          <button 
            onClick={onClose}
            className="px-5 py-2 bg-white border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors text-sm shadow-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};