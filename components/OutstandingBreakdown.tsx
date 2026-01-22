import React, { useMemo } from 'react';
import { OutstandingItem, Status } from '../types';
import { formatWeight } from '../utils';
import { useLanguage } from '../contexts/LanguageContext';
import { BarChart3 } from 'lucide-react';

interface OutstandingBreakdownProps {
  items: OutstandingItem[];
}

interface GroupedRow {
  vendor: string;
  productType: string;
  transportType: string;
  count: number;
  weight: number;
}

export const OutstandingBreakdown: React.FC<OutstandingBreakdownProps> = ({ items }) => {
  const { t } = useLanguage();

  // --- Classification Logic ---
  const getProductLabel = (text: string): string => {
      const lower = (text || '').toLowerCase();
      if (lower.includes('hrc')) return t('cat_black_coil');
      if (lower.includes('เหล็กสังกะสี')) return t('cat_galvanized');
      if (lower.includes('2ck')) return t('cat_checkered');
      return t('cat_other');
  };

  const getTransportLabel = (remark: string | undefined): string => {
      // Robust Handling: If undefined/null, default to empty string, then trim
      const safeRemark = remark ? String(remark) : '';
      const upper = safeRemark.trim().toUpperCase();
      
      // Explicit Logic: Check for BPL
      if (upper.includes('BPL')) {
        return t('trans_ship');
      }
      
      // Default / Fallback: All others are Truck
      return t('trans_truck');
  };

  // --- Calculation Logic ---
  const { rows, grandTotal } = useMemo(() => {
      const map = new Map<string, GroupedRow>();
      // ใช้ Set เพื่อเก็บ unique trip key (ทะเบียน+เอกสาร)
      const uniqueTripsByGroup = new Map<string, Set<string>>();
      let totalTripCount = 0;
      let totalWeight = 0;

      items.forEach(item => {
          if (item.calculated_status !== Status.PENDING) return;

          const vendor = item.vendor_account || 'Unknown Vendor';
          const pLabel = getProductLabel(item.short_text);
          const tLabel = getTransportLabel(item.remark_2);
          const weight = item.gr_weight || 0;
          const register = item.register || '-';
          const incomingDoc = item.incoming_document || '-';

          // Key สำหรับ group table
          const groupKey = `${vendor}||${pLabel}||${tLabel}`;
          // Key สำหรับ trip (ทะเบียน+เอกสาร)
          const tripKey = `${register}||${incomingDoc}`;

          if (!map.has(groupKey)) {
              map.set(groupKey, {
                  vendor,
                  productType: pLabel,
                  transportType: tLabel,
                  count: 0,
                  weight: 0
              });
              uniqueTripsByGroup.set(groupKey, new Set());
          }

          // เพิ่ม tripKey เฉพาะถ้ายังไม่เคยนับใน group นี้
          const tripSet = uniqueTripsByGroup.get(groupKey)!;
          if (!tripSet.has(tripKey)) {
              tripSet.add(tripKey);
              map.get(groupKey)!.count += 1;
              totalTripCount += 1;
          }
          map.get(groupKey)!.weight += weight;
          totalWeight += weight;
      });

      // Sort: Vendor A-Z -> Product A-Z -> Transport A-Z
      const sortedRows = Array.from(map.values()).sort((a, b) => {
          if (a.vendor !== b.vendor) return a.vendor.localeCompare(b.vendor);
          if (a.productType !== b.productType) return a.productType.localeCompare(b.productType);
          return a.transportType.localeCompare(b.transportType);
      });

      return {
          rows: sortedRows,
          grandTotal: { count: totalTripCount, weight: totalWeight }
      };
  }, [items, t]);

  if (rows.length === 0) {
      return null;
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mb-6 flex-shrink-0">
        {/* Header Title */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
            <BarChart3 size={18} className="text-orange-600"/>
            <h3 className="font-bold text-slate-800 text-sm">
                {t('breakdown_title')}
            </h3>
        </div>

        <div className="overflow-x-auto custom-scrollbar">
            <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50/50">
                    <tr>
                        <th className="px-4 py-3 text-left text-xs font-bold text-slate-800 border-r border-slate-200">
                            {t('col_vendor')}
                        </th>
                        <th className="px-4 py-3 text-center text-xs font-bold text-slate-800 border-r border-slate-200">
                            {t('col_product_type')}
                        </th>
                        <th className="px-4 py-3 text-center text-xs font-bold text-slate-800 border-r border-slate-200">
                            {t('col_transport_type')}
                        </th>
                        <th className="px-4 py-3 text-center text-xs font-bold text-slate-800 border-r border-slate-200">
                            {t('col_coil_count')}
                        </th>
                        <th className="px-4 py-3 text-center text-xs font-bold text-slate-800">
                            {t('col_weight_ton')}
                        </th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                    {rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                            <td className="px-4 py-2.5 text-xs font-medium text-slate-700 border-r border-slate-100 whitespace-nowrap">
                                {row.vendor}
                            </td>
                            <td className="px-4 py-2.5 text-xs text-center text-slate-600 border-r border-slate-100 whitespace-nowrap">
                                {row.productType}
                            </td>
                            <td className="px-4 py-2.5 text-xs text-center text-slate-600 border-r border-slate-100 whitespace-nowrap">
                                {row.transportType}
                            </td>
                            <td className="px-4 py-2.5 text-xs text-center font-mono font-medium text-slate-700 border-r border-slate-100">
                                {row.count}
                            </td>
                            <td className="px-4 py-2.5 text-xs text-center font-mono font-bold text-slate-800">
                                {formatWeight(row.weight)}
                            </td>
                        </tr>
                    ))}
                </tbody>
                <tfoot className="bg-white border-t border-slate-200 font-bold">
                    <tr>
                        <td className="px-4 py-3 text-xs text-center text-slate-800 border-r border-slate-200">
                            {t('grand_total')}
                        </td>
                        <td className="px-4 py-3 border-r border-slate-200 bg-slate-50"></td>
                        <td className="px-4 py-3 border-r border-slate-200 bg-slate-50"></td>
                        <td className="px-4 py-3 text-center text-xs text-slate-800 border-r border-slate-200 font-mono">
                            {grandTotal.count}
                        </td>
                        <td className="px-4 py-3 text-center text-xs text-slate-800 font-mono">
                            {formatWeight(grandTotal.weight)}
                        </td>
                    </tr>
                </tfoot>
            </table>
        </div>
    </div>
  );
};
