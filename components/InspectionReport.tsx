import React, { useMemo } from 'react';
import { ReceivedItem, AppSettings, InspectionChecklistState } from '../types';
import { formatNumber } from '../utils';

interface InspectionReportProps {
  data: ReceivedItem;
  settings?: AppSettings;
  customRemark?: string; 
  inspectionChecklist?: InspectionChecklistState;
}

export const InspectionReport: React.FC<InspectionReportProps> = ({ 
    data, 
    settings = { 
      isoDocumentNumber: 'W-FM-QA-33 R07', 
      inspectionMethod: 'W-WI-QA-01', 
      effectiveDateText: '',
      tisMappings: {},
      inspectors: [],
      headerLogoImage: ''
    },
    customRemark,
    inspectionChecklist
}) => {
  
  // Resolve Checklist State: Prop (Edit Mode) -> Data (Saved) -> Default
  const activeChecklist = inspectionChecklist ?? data.inspection_checklist ?? { 
      edge: 'undamaged', 
      surface: 'no_rust', 
      packing: 'good' 
  };

  // Resolve Remark: Prop (Edit Mode) -> Data (Saved)
  const activeRemark = customRemark ?? data.inspection_remark;

  // Logic to parse Short Text based on provided patterns
  const { grade, thickness, width } = useMemo(() => {
    const text = data.short_text || '';
    let g = '-';
    let t = '-';
    let w = '-';

    if (text) {
        // Thickness (finds decimal number like 1.30)
        const thicknessMatch = text.match(/(\d+\.\d+)/);
        if (thicknessMatch) t = thicknessMatch[1];

        // Width (finds number after 'x')
        const widthMatch = text.match(/x(\d+(?:'\d*)?)/i);
        if (widthMatch) w = widthMatch[1];

        // Grade Parsing Logic
        // Priority 1: Explicit HRC pattern (e.g., "HRC SS400")
        const hrcMatch = text.match(/HRC\s+([A-Z0-9/-]+)/i);

        if (hrcMatch) {
            g = hrcMatch[1];
        } else {
            // Priority 2: Generic pattern for Mixed Thai/English (e.g., "เหล็กสังกะสีSGMCC 1.30")
            // Captures uppercase/alphanumeric code that appears immediately before a space and a number (thickness)
            const genericMatch = text.match(/([A-Z0-9/-]{2,})(?=\s+\d)/);
            if (genericMatch) {
                g = genericMatch[1];
            }
        }
    }

    return { grade: g, thickness: t, width: w };
  }, [data.short_text]);

  // Determine TIS String based on Grade
  const tisString = useMemo(() => {
      if (!settings.tisMappings || !grade || grade === '-') return null;
      const tisNo = settings.tisMappings[grade];
      if (tisNo) {
          return `รายละเอียดการบ่งชี้และตราสัญลักษณ์ สอดคล้องตามมอก. ${tisNo}`;
      }
      return null;
  }, [grade, settings.tisMappings]);

  // Find Inspector based on ID
  const activeInspector = useMemo(() => {
      if (!data.inspector_id || !settings.inspectors) return null;
      return settings.inspectors.find(i => i.id === data.inspector_id);
  }, [data.inspector_id, settings.inspectors]);

  // Helper to render a checkbox - Using Text for better PDF rendering compatibility
  const CheckBox = ({ checked }: { checked: boolean }) => (
    <div className="w-3 h-3 border border-slate-900 flex items-center justify-center text-slate-900 leading-none select-none bg-white">
        {checked && <span className="text-[14px] font-bold -mt-1.5 font-sans">✓</span>}
    </div>
  );


  return (
    <div className="bg-white p-4 w-full max-w-[210mm] mx-auto text-slate-900 text-sm font-sans leading-tight">
      {/* 
         NOTE: The style block is moved INSIDE .print-area so it gets copied to the popup print window.
         We wrap everything in print-area so the ISO number (now outside the border) is still printed.
      */}
      <div className="print-area relative">
        <style>{`
            @media print {
                @page { size: A4; margin: 10mm; }
                body { margin: 0; -webkit-print-color-adjust: exact; }
                .print-area { 
                    width: 100%;
                    margin: 0 auto;
                }
                .report-frame {
                    border: 2px solid #0f172a !important;
                    min-height: 260mm;
                    overflow: hidden; 
                    padding: 15px !important;
                    position: relative;
                }
            }
        `}</style>

        {/* 1. ISO Document Number (Moved Outside the Frame) */}
        <div className="w-full text-right text-[10px] mb-1 font-medium">
            {settings.isoDocumentNumber}
        </div>

        {/* 2. Main Bordered Frame */}
        <div className="report-frame border border-slate-900 p-5 min-h-[260mm] flex flex-col justify-between relative">
            
            {/* TOP CONTENT */}
            <div>
                {/* Header */}
                <div className="flex justify-between items-start mb-3">
                    {settings.headerLogoImage ? (
                        <div className="w-full flex justify-start">
                             <img 
                                src={settings.headerLogoImage} 
                                alt="Company Header" 
                                className="max-h-20 max-w-[400px] object-contain" 
                            />
                        </div>
                    ) : (
                        <div className="flex items-center gap-3">
                            {/* TMT Logo Placeholder */}
                            <div className="w-10 h-10 border-2 border-orange-500 rounded-full flex items-center justify-center text-orange-600 font-bold text-base">
                                TMT
                            </div>
                            <div>
                                <h1 className="font-bold text-xs">บริษัท ทีเอ็มที สตีล จำกัด (มหาชน)</h1>
                                <p className="text-[9px] text-slate-500 uppercase">TMT STEEL PUBLIC COMPANY LIMITED</p>
                            </div>
                        </div>
                    )}
                </div>

                <div className="text-center mb-6"> 
                    <h2 className="font-bold text-lg">ใบรายงานการตรวจสอบรับเข้า</h2>
                    <h3 className="font-bold text-sm uppercase tracking-wide text-slate-600">INCOMING INSPECTION RAW MATERIALS</h3>
                </div>

                {/* Info Grid */}
                <div className="mb-4 px-2 flex flex-col gap-2 text-xs">
                    <div className="flex gap-4">
                        <div className="w-[25%] flex items-end gap-2 border-b border-dotted border-slate-400 pb-0.5">
                            <span className="font-bold whitespace-nowrap">Date :</span>
                            <span className="truncate">{data.create_date || data.weight_date || '-'}</span>
                        </div>
                        <div className="w-[25%] flex items-end gap-2 border-b border-dotted border-slate-400 pb-0.5">
                            <span className="font-bold whitespace-nowrap">External ID.</span>
                            <span className="truncate">{data.register || '-'}</span>
                        </div>
                        <div className="w-[50%] flex justify-end gap-3 border-b border-dotted border-slate-400 pb-0.5">
                            <span className="font-bold whitespace-nowrap">Incoming No.</span>
                            <span>{data.incoming_document || '-'}</span>
                        </div>
                    </div>

                    <div className="flex gap-4 items-end">
                        <div className="flex-1 flex items-end gap-3 border-b border-dotted border-slate-400 pb-0.5">
                            <span className="font-bold whitespace-nowrap">Vendor / Customer</span>
                            <span className="flex-1 text-left whitespace-nowrap overflow-hidden text-ellipsis">{data.vendor_account || '-'}</span>
                        </div>
                        <div className="w-auto whitespace-nowrap text-right pb-0.5 text-xs">
                            Inspection Method &nbsp;&nbsp; {settings.inspectionMethod} &nbsp;&nbsp; 100%
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div className="mb-0"> 
                    <table className="w-full border-collapse border border-slate-900 text-xs table-fixed">
                        <thead>
                            <tr className="bg-gray-100">
                                <th className="border border-slate-900 p-1 w-10 text-center">No.</th>
                                <th className="border border-slate-900 p-1 text-center">Inspection Items</th>
                                <th className="border border-slate-900 p-1 text-center">Identification</th>
                                <th className="border border-slate-900 p-1 text-center">รายละเอียด</th>
                            </tr>
                        </thead>
                        <tbody>
                            {/* Compact Rows - Padding reduced to p-1.5 */}
                            <tr>
                                <td className="border border-slate-900 p-1.5 text-center">1</td>
                                <td className="border border-slate-900 p-1.5 font-bold">ประเภทการใช้งาน</td>
                                <td className="border border-slate-900 p-1.5 text-center bg-gray-50"></td>
                                <td className="border border-slate-900 p-1.5 text-center"></td>
                            </tr>
                            <tr>
                                <td className="border border-slate-900 p-1.5 text-center">2</td>
                                <td className="border border-slate-900 p-1.5">Batch No.(TMT)</td>
                                <td className="border border-slate-900 p-1.5 text-center">ม้วนวัตถุดิบ</td>
                                <td className="border border-slate-900 p-1.5 text-center">{data.batch || '-'}</td>
                            </tr>
                            <tr>
                                <td className="border border-slate-900 p-1.5 text-center">3</td>
                                <td className="border border-slate-900 p-1.5">Coil No.</td>
                                <td className="border border-slate-900 p-1.5 text-center">สติ๊กเกอร์ม้วนวัตถุดิบ</td>
                                <td className="border border-slate-900 p-1.5 text-center">{data.coil || '-'}</td>
                            </tr>
                            <tr>
                                <td className="border border-slate-900 p-1.5 text-center">4</td>
                                <td className="border border-slate-900 p-1.5">Heat No.</td>
                                <td className="border border-slate-900 p-1.5 text-center">สติ๊กเกอร์ม้วนวัตถุดิบ</td>
                                <td className="border border-slate-900 p-1.5 text-center">{data.heat || '-'}</td>
                            </tr>
                            <tr>
                                <td className="border border-slate-900 p-1.5 text-center">5</td>
                                <td className="border border-slate-900 p-1.5">ความหนา</td>
                                <td className="border border-slate-900 p-1.5 text-center">สติ๊กเกอร์ม้วนวัตถุดิบ</td>
                                <td className="border border-slate-900 p-1.5 text-center">{thickness !== '-' ? `${thickness}` : '-'}</td>
                            </tr>
                            <tr>
                                <td className="border border-slate-900 p-1.5 text-center">6</td>
                                <td className="border border-slate-900 p-1.5">ความกว้าง</td>
                                <td className="border border-slate-900 p-1.5 text-center">สติ๊กเกอร์ม้วนวัตถุดิบ</td>
                                <td className="border border-slate-900 p-1.5 text-center">{width}</td>
                            </tr>
                            <tr>
                                <td className="border border-slate-900 p-1.5 text-center">7</td>
                                <td className="border border-slate-900 p-1.5">เกรด</td>
                                <td className="border border-slate-900 p-1.5 text-center">สติ๊กเกอร์ม้วนวัตถุดิบ</td>
                                <td className="border border-slate-900 p-1.5 text-center">{grade}</td>
                            </tr>
                            <tr>
                                <td className="border border-slate-900 p-1.5 text-center">8</td>
                                <td className="border border-slate-900 p-1.5">น้ำหนักโรงงาน</td>
                                <td className="border border-slate-900 p-1.5 text-center">สติ๊กเกอร์ม้วนวัตถุดิบ</td>
                                <td className="border border-slate-900 p-1.5 text-center">{data.gr_weight ? formatNumber(data.gr_weight) : '-'}</td>
                            </tr>
                            <tr>
                                <td className="border border-slate-900 p-1.5 text-center">9</td>
                                <td className="border border-slate-900 p-1.5">สภาพขอบม้วน</td>
                                <td className="border border-slate-900 p-1.5 text-center">ม้วนวัตถุดิบ</td>
                                <td className="border border-slate-900 p-1.5">
                                    <div className="flex items-center gap-8 pl-4">
                                        <label className="flex items-center gap-1.5">
                                            <CheckBox checked={activeChecklist.edge === 'damaged'} /> ขอบบี้
                                        </label>
                                        <label className="flex items-center gap-1.5">
                                            <CheckBox checked={activeChecklist.edge === 'undamaged'} /> ขอบไม่บี้
                                        </label>
                                    </div>
                                </td>
                            </tr>
                            <tr>
                                <td className="border border-slate-900 p-1.5 text-center">10</td>
                                <td className="border border-slate-900 p-1.5">สภาพผิว</td>
                                <td className="border border-slate-900 p-1.5 text-center">ม้วนวัตถุดิบ</td>
                                <td className="border border-slate-900 p-1.5">
                                    <div className="flex flex-col gap-1.5 pl-4">
                                        <label className="flex items-center gap-1.5">
                                            <CheckBox checked={activeChecklist.surface === 'water_stain'} /> คราบน้ำสนิมไม่กินผิว
                                        </label>
                                        <div className="flex items-center gap-3">
                                            <label className="flex items-center gap-1.5">
                                                <CheckBox checked={activeChecklist.surface === 'rust'} /> สนิมกินผิว ,
                                            </label>
                                            <label className="flex items-center gap-1.5">
                                                <CheckBox checked={activeChecklist.surface === 'no_rust'} /> ไม่มีสนิม
                                            </label>
                                        </div>
                                    </div>
                                </td>
                            </tr>
                            <tr>
                                <td className="border border-slate-900 p-1.5 text-center">11</td>
                                <td className="border border-slate-900 p-1.5">ลักษณะการแพ็ค</td>
                                <td className="border border-slate-900 p-1.5 text-center">สายรัดวัตถุดิบ</td>
                                <td className="border border-slate-900 p-1.5">
                                    <div className="flex items-center gap-8 pl-4">
                                        <label className="flex items-center gap-1.5">
                                            <CheckBox checked={activeChecklist.packing === 'damaged'} /> เสียหาย
                                        </label>
                                        <label className="flex items-center gap-1.5">
                                            <CheckBox checked={activeChecklist.packing === 'good'} /> สภาพดี
                                        </label>
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                {/* REMARK SECTION */}
                <div className="mt-2">
                    <h4 className="font-bold mb-2 text-xs px-1 pt-1">Remark</h4>
                    
                    {/* Line 1 */}
                    <div className="border-b border-dotted border-slate-900 h-5 mb-1 px-1 flex items-end">
                            {tisString && (
                                <span className="mb-[1px] text-xs font-medium w-full truncate text-slate-800">
                                {tisString}
                                </span>
                        )}
                    </div>

                    {/* Line 2 */}
                    <div className="border-b border-dotted border-slate-900 h-6 px-1 flex items-end">
                        {activeRemark && (
                                <span className="mb-[2px] text-xs font-medium w-full truncate">
                                {activeRemark}
                                </span>
                        )}
                    </div>
                </div>

                {/* SIGNATURE SECTION (Below Remarks, Right Aligned) */}
                <div className="mt-4 flex justify-end">
                    <div className="border border-slate-900 w-40 text-center relative">
                        <div className="bg-gray-100 border-b border-slate-900 py-1 font-bold text-xs">ผู้ตรวจสอบ</div>
                        <div className="h-14 flex items-end justify-center pb-1 relative overflow-hidden">
                            {activeInspector ? (
                                    <img 
                                    src={activeInspector.signatureImage} 
                                    alt={activeInspector.name}
                                    className="max-h-[45px] max-w-[130px] object-contain mb-1"
                                    />
                            ) : (
                                    <div className="border-t border-dotted border-slate-400 w-28 mb-2"></div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* BOTTOM CONTENT (Effective Date) */}
            <div className="mt-4">
                <div className="text-[10px] font-medium pb-1">
                    {settings.effectiveDateText}
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};