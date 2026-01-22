import React, { useMemo, useState } from 'react';
import { ReceivedItem, OutstandingItem } from '../types';
import { formatNumber, formatWeight } from '../utils';
import { Sun, Moon, Calendar, ListFilter, Truck, Package, Info, Coffee, Users, ChevronDown, ChevronRight, BarChart3 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface ShiftAnalysisProps {
  data: ReceivedItem[];
  reconciledItems: OutstandingItem[]; 
}

// REMOVED 'Lunch_Break' and 'Midnight_Break' from ShiftType
type ShiftType = 'Morning' | 'Afternoon' | 'Evening_OT' | 'Late_Night' | 'Post_Midnight' | 'Early_Morning' | 'Unknown';
type MainShift = 'Day' | 'Night' | 'Other';

interface ShiftDef {
  id: ShiftType;
  labelKey: string; // Changed from label to labelKey for translation
  shortLabel?: string; 
  mainShift: MainShift;
  startTime: number; 
  endTime: number;   
  secondaryStartTime?: number; 
  secondaryEndTime?: number;
  isBreak?: boolean;
}

// Helper to convert HH:MM string to minutes
const getMinutes = (timeStr: any): number => {
  if (!timeStr) return -1;
  
  const str = String(timeStr).trim().replace(/\./g, ':');
  if (!str.includes(':')) return -1;

  const parts = str.split(':');
  if (parts.length < 2) return -1;
  
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  
  if (isNaN(h) || isNaN(m)) return -1;

  return h * 60 + m;
};

// --- Operational Date Helper ---
const getOperationalDate = (dateStr: string, timeStr: string): string => {
  if (!dateStr) return 'Unknown';
  
  let day, month, year;

  if (dateStr.includes('/')) {
    const parts = dateStr.split('/');
    day = parseInt(parts[0], 10);
    month = parseInt(parts[1], 10) - 1; 
    year = parseInt(parts[2], 10);
  } else if (dateStr.includes('-')) {
    const parts = dateStr.split('-');
    year = parseInt(parts[0], 10);
    month = parseInt(parts[1], 10) - 1;
    day = parseInt(parts[2], 10);
  } else {
    return dateStr; 
  }

  if (isNaN(day) || isNaN(month) || isNaN(year)) return dateStr;

  const dateObj = new Date(year, month, day);

  const mins = getMinutes(timeStr);
  const isNextDayShift = mins >= 0 && mins < 480; 

  if (isNextDayShift) {
    dateObj.setDate(dateObj.getDate() - 1); 
  }

  const newD = String(dateObj.getDate()).padStart(2, '0');
  const newM = String(dateObj.getMonth() + 1).padStart(2, '0');
  const newY = dateObj.getFullYear();

  return `${newD}/${newM}/${newY}`;
};

// Shift Definitions
const SHIFTS: ShiftDef[] = [
  // --- DAY SHIFT ---
  { id: 'Morning', labelKey: 'shift_morning', mainShift: 'Day', startTime: 480, endTime: 780 },
  { id: 'Afternoon', labelKey: 'shift_afternoon', mainShift: 'Day', startTime: 781, endTime: 1020 },
  { id: 'Evening_OT', labelKey: 'shift_evening', mainShift: 'Day', startTime: 1021, endTime: 1200 },
  
  // --- NIGHT SHIFT ---
  { 
    id: 'Late_Night', 
    labelKey: 'shift_latenight', 
    mainShift: 'Night', 
    startTime: 1201, 
    endTime: 1440,
    secondaryStartTime: 1, 
    secondaryEndTime: 60 
  },
  { id: 'Post_Midnight', labelKey: 'shift_postmidnight', mainShift: 'Night', startTime: 61, endTime: 300 },
  { id: 'Early_Morning', labelKey: 'shift_earlymorning', mainShift: 'Night', startTime: 301, endTime: 479 },
];

const identifyShift = (timeStr: string): ShiftType => {
  let mins = getMinutes(timeStr);
  if (mins === -1) return 'Unknown';

  if (mins === 0) mins = 1440; 

  for (const shift of SHIFTS) {
    if (mins >= shift.startTime && mins <= shift.endTime) {
      return shift.id;
    }
    if (shift.secondaryStartTime !== undefined && shift.secondaryEndTime !== undefined) {
      if (mins >= shift.secondaryStartTime && mins <= shift.secondaryEndTime) {
        return shift.id;
      }
    }
  }
  return 'Unknown'; 
};

export const ShiftAnalysis: React.FC<ShiftAnalysisProps> = ({ data, reconciledItems }) => {
  const { t } = useLanguage();
  const [selectedDate, setSelectedDate] = useState<string>('All');
  const [expandedShifts, setExpandedShifts] = useState<Record<string, boolean>>({});

  // Get Unique OPERATIONAL Dates
  const availableDates = useMemo(() => {
    const dates = new Set<string>();
    data.forEach(d => {
        const opDate = getOperationalDate(d.weight_date, d.weight_time);
        if (opDate !== 'Unknown') {
          dates.add(opDate);
        }
    });
    return Array.from(dates).sort((a, b) => {
        const [d1, m1, y1] = a.split('/').map(Number);
        const [d2, m2, y2] = b.split('/').map(Number);
        if (!isNaN(y1) && !isNaN(y2)) {
             return new Date(y1, m1-1, d1).getTime() - new Date(y2, m2-1, d2).getTime();
        }
        return a.localeCompare(b);
    }).reverse(); 
  }, [data]);

  // Process Data
  const { stats, vendorStats, vendorDetailedStats, grandTotal } = useMemo(() => {
    const filtered = selectedDate === 'All' 
      ? data 
      : data.filter(d => getOperationalDate(d.weight_date, d.weight_time) === selectedDate);

    const createGroup = () => ({ count: 0, weight: 0, items: [] as ReceivedItem[], registers: new Set<string>() });
    const shiftGrouping: Record<string, { count: number; weight: number; items: ReceivedItem[]; registers: Set<string> }> = {};
    SHIFTS.forEach(s => shiftGrouping[s.id] = createGroup());
    shiftGrouping['Unknown'] = createGroup();

    const vStats: Record<string, { count: number; weight: number }> = {};
    
    interface DetailedVendorStat {
        name: string;
        planCoils: number;
        planWeight: number;
        receivedCoils: number;
        receivedWeight: number;
        outstandingCoils: number;
        outstandingWeight: number;
        shifts: Record<ShiftType, { coils: number; weight: number }>;
    }
    const vDetailed: Record<string, DetailedVendorStat> = {};

    // 1. Process Received Items (for Today/Selected Date)
    filtered.forEach(item => {
      const shiftId = identifyShift(item.weight_time);
      const w = (item.actual_weight || item.gr_weight || 0);

      // Shift Stats
      if (shiftGrouping[shiftId]) {
        shiftGrouping[shiftId].count++;
        shiftGrouping[shiftId].weight += w;
        shiftGrouping[shiftId].items.push(item);
        if (item.register) {
          shiftGrouping[shiftId].registers.add(item.register);
        }
      }

      // Simple Vendor Stats
      const vendorName = item.vendor_account || 'Unknown Vendor';
      if (!vStats[vendorName]) {
        vStats[vendorName] = { count: 0, weight: 0 };
      }
      vStats[vendorName].count++;
      vStats[vendorName].weight += w;

      // Detailed Vendor Stats (Init & Add Received)
      if (!vDetailed[vendorName]) {
          vDetailed[vendorName] = {
              name: vendorName,
              planCoils: 0,
              planWeight: 0,
              receivedCoils: 0,
              receivedWeight: 0,
              outstandingCoils: 0,
              outstandingWeight: 0,
              shifts: {} as any
          };
          SHIFTS.forEach(s => {
              vDetailed[vendorName].shifts[s.id] = { coils: 0, weight: 0 };
          });
          vDetailed[vendorName].shifts['Unknown'] = { coils: 0, weight: 0 };
      }

      vDetailed[vendorName].receivedCoils++;
      vDetailed[vendorName].receivedWeight += w;
      
      if (vDetailed[vendorName].shifts[shiftId]) {
          vDetailed[vendorName].shifts[shiftId].coils++;
          vDetailed[vendorName].shifts[shiftId].weight += w;
      }
    });

    const activeVendors = Object.keys(vDetailed);
    
    // 2. Process Reconciled Items (for Plan & Outstanding)
    // We filter for active vendors in this daily view to keep the table focused
    reconciledItems.forEach(item => {
        const vendor = item.vendor_account || 'Unknown Vendor';
        if (activeVendors.includes(vendor)) {
             // A. Add to Plan (Announced) - All items in the outstanding list count as "Planned"
             vDetailed[vendor].planCoils++;
             vDetailed[vendor].planWeight += item.gr_weight;

             // B. Add to Outstanding (Remaining)
             const received = item.calculated_received_weight || 0;
             const remaining = Math.max(0, item.gr_weight - received);
             
             if (remaining > 0) {
                 vDetailed[vendor].outstandingCoils++;
                 vDetailed[vendor].outstandingWeight += remaining;
             }
        }
    });

    const vendorStatsArray = Object.entries(vStats)
      .map(([name, stat]) => ({ name, ...stat }))
      .sort((a, b) => b.weight - a.weight);

    const vendorDetailedArray = Object.values(vDetailed).sort((a, b) => b.receivedWeight - a.receivedWeight);

    // 3. Calculate Grand Total
    const grandTotal = {
      planCoils: 0, planWeight: 0,
      receivedCoils: 0, receivedWeight: 0,
      outstandingCoils: 0, outstandingWeight: 0,
      shifts: {} as Record<string, { coils: number, weight: number }>
    };
    SHIFTS.forEach(s => grandTotal.shifts[s.id] = { coils: 0, weight: 0 });

    vendorDetailedArray.forEach(v => {
      grandTotal.planCoils += v.planCoils;
      grandTotal.planWeight += v.planWeight;
      grandTotal.receivedCoils += v.receivedCoils;
      grandTotal.receivedWeight += v.receivedWeight;
      grandTotal.outstandingCoils += v.outstandingCoils;
      grandTotal.outstandingWeight += v.outstandingWeight;

      SHIFTS.forEach(s => {
        if(v.shifts[s.id]) {
          grandTotal.shifts[s.id].coils += v.shifts[s.id].coils;
          grandTotal.shifts[s.id].weight += v.shifts[s.id].weight;
        }
      });
    });

    return { 
        stats: shiftGrouping, 
        vendorStats: vendorStatsArray,
        vendorDetailedStats: vendorDetailedArray,
        grandTotal
    };
  }, [data, selectedDate, reconciledItems]);

  // Calculate Totals for Summary Cards
  const { dayTotal, nightTotal } = useMemo(() => {
      const day = { count: 0, weight: 0, registers: new Set<string>() };
      const night = { count: 0, weight: 0, registers: new Set<string>() };

      SHIFTS.forEach(shift => {
          const stat = stats[shift.id];
          if (stat) {
            if (shift.mainShift === 'Day') {
                day.count += stat.count;
                day.weight += stat.weight;
                stat.registers.forEach(r => day.registers.add(r));
            } else if (shift.mainShift === 'Night') {
                night.count += stat.count;
                night.weight += stat.weight;
                stat.registers.forEach(r => night.registers.add(r));
            }
          }
      });

      return { dayTotal: day, nightTotal: night };
  }, [stats]);

  const toggleShift = (shiftId: string) => {
    setExpandedShifts(prev => {
        const current = prev[shiftId] ?? false; 
        return { ...prev, [shiftId]: !current };
    });
  };

  const renderSummaryCard = (type: 'Day' | 'Night', total: typeof dayTotal) => {
    const isDay = type === 'Day';
    // Style variables for Summary Card (Designed to fit in grid)
    const borderColor = isDay ? 'border-amber-200' : 'border-indigo-200';
    const bgColor = isDay ? 'bg-amber-50/40' : 'bg-indigo-50/40';
    const iconColor = isDay ? 'text-amber-500' : 'text-indigo-500';
    const headerTextColor = isDay ? 'text-amber-700' : 'text-indigo-700';
    const headerBg = isDay ? 'bg-amber-100/40' : 'bg-indigo-100/40';
    const labelKey = isDay ? 'summary_total_day' : 'summary_total_night';

    return (
      <div className={`rounded-lg border shadow-sm flex flex-col hover:shadow-md transition-shadow relative overflow-hidden ${bgColor} ${borderColor}`}>
        
        {/* Header */}
        <div className={`flex justify-between items-center px-4 py-3 border-b ${isDay ? 'border-amber-200' : 'border-indigo-200'} ${headerBg}`}>
          <span className={`text-xs font-bold uppercase tracking-wide truncate flex items-center gap-2 ${headerTextColor}`}>
            {isDay ? <Sun size={16}/> : <Moon size={16}/>}
            {t(labelKey)}
          </span>
        </div>
        
        <div className="p-4 flex flex-col flex-1">
            {/* Count Grid */}
            <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="flex flex-col p-2 rounded border border-white bg-white/60 shadow-sm">
                    <span className="text-[10px] text-slate-400 uppercase flex items-center gap-1 mb-1">
                        <Package size={12} className={iconColor} /> {t('col_coil')}
                    </span>
                    <span className="text-xl font-bold leading-none text-slate-700">{total.count}</span>
                </div>
                <div className="flex flex-col p-2 rounded border border-white bg-white/60 shadow-sm">
                    <span className="text-[10px] text-slate-400 uppercase flex items-center gap-1 mb-1">
                        <Truck size={12} className={iconColor} /> {t('card_car_count')}
                    </span>
                    <span className="text-xl font-bold leading-none text-slate-700">{total.registers.size}</span>
                </div>
            </div>

            {/* Footer */}
            <div className={`mt-auto pt-3 border-t ${isDay ? 'border-amber-200' : 'border-indigo-200'} flex justify-between items-center`}>
                <span className="text-xs text-slate-500 font-medium">{t('col_actual_weight')}</span>
                <div className={`text-lg font-bold ${isDay ? 'text-amber-800' : 'text-indigo-800'}`}>
                    {formatWeight(total.weight)} <span className="text-xs font-normal text-slate-500">Ton</span>
                </div>
            </div>
        </div>
      </div>
    );
  };

  const renderShiftCard = (def: ShiftDef) => {
    const stat = stats[def.id];
    const isBreak = def.isBreak;
    const isDay = def.mainShift === 'Day';
    const isNight = def.mainShift === 'Night';

    // Style configuration
    let containerClass = "bg-white border-slate-200 hover:shadow-md";
    let titleClass = "text-slate-500";
    let headerBorderClass = "border-slate-100";
    let iconClass = "text-slate-400"; // Fallback
    let statBoxClass = "bg-slate-50 border-slate-100/50";
    let footerClass = "bg-slate-50 border-slate-100";
    let weightTextClass = "text-slate-800";

    if (isBreak) {
        containerClass = "bg-slate-50 border-slate-200/60";
        titleClass = "text-slate-400";
        headerBorderClass = "border-slate-200";
        iconClass = "text-slate-300";
        statBoxClass = "bg-white border-slate-100";
        footerClass = "bg-slate-100 border-slate-200";
        weightTextClass = "text-slate-500";
    } else if (isDay) {
        containerClass = "bg-white border-amber-200 hover:border-amber-300 hover:shadow-md shadow-sm";
        titleClass = "text-amber-700";
        headerBorderClass = "border-amber-100";
        iconClass = "text-amber-500";
        statBoxClass = "bg-amber-50/30 border-amber-100/50";
        footerClass = "bg-amber-50/50 border-amber-100";
        weightTextClass = "text-slate-800";
    } else if (isNight) {
        containerClass = "bg-white border-indigo-200 hover:border-indigo-300 hover:shadow-md shadow-sm";
        titleClass = "text-indigo-700";
        headerBorderClass = "border-indigo-100";
        iconClass = "text-indigo-500";
        statBoxClass = "bg-indigo-50/30 border-indigo-100/50";
        footerClass = "bg-indigo-50/50 border-indigo-100";
        weightTextClass = "text-slate-800";
    }
    
    return (
      <div key={def.id} className={`p-4 rounded-lg border flex flex-col transition-all relative overflow-hidden ${containerClass}`}>
        
        {isBreak && (
          <div className="absolute top-0 right-0 p-1.5 bg-slate-100 rounded-bl-lg text-slate-400">
            <Coffee size={14} />
          </div>
        )}

        <div className={`flex justify-between items-start mb-3 pb-2 border-b ${headerBorderClass}`}>
          <span className={`text-xs font-bold uppercase tracking-wide truncate pr-6 ${titleClass}`}>
            {def.shortLabel || t(def.labelKey)}
          </span>
        </div>
        
        <div className="grid grid-cols-2 gap-3 mb-4">
            <div className={`flex flex-col p-2 rounded border ${statBoxClass}`}>
                <span className="text-[10px] text-slate-400 uppercase flex items-center gap-1 mb-1">
                    <Package size={12} className={iconClass} /> {t('col_coil')}
                </span>
                <span className={`text-xl font-bold leading-none ${isBreak ? 'text-slate-500' : 'text-slate-700'}`}>{stat.count}</span>
            </div>
            <div className={`flex flex-col p-2 rounded border ${statBoxClass}`}>
                <span className="text-[10px] text-slate-400 uppercase flex items-center gap-1 mb-1">
                    <Truck size={12} className={iconClass} /> {t('card_car_count')}
                </span>
                <span className={`text-xl font-bold leading-none ${isBreak ? 'text-slate-500' : 'text-slate-700'}`}>{stat.registers.size}</span>
            </div>
        </div>

        <div className={`mt-auto -mx-4 -mb-4 p-3 border-t flex justify-between items-center rounded-b-lg ${footerClass}`}>
           <span className="text-xs text-slate-400 font-medium">{t('col_actual_weight')}</span>
           <div className={`text-lg font-bold ${weightTextClass}`}>
             {formatWeight(stat.weight)} <span className="text-xs font-normal text-slate-400">Ton</span>
           </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 md:min-h-0 md:h-full h-auto md:overflow-y-auto overflow-visible custom-scrollbar p-1 pb-24 space-y-6">
      
      {/* Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <ListFilter size={20} className="text-blue-600" />
            {t('menu_shiftanalysis')}
          </h2>
          <div className="flex items-center gap-1 mt-1 text-xs text-slate-500">
             <Info size={12} className="text-blue-500" />
             <span>{t('operational_day')}: 08:00 AM - 08:00 AM (Next Day)</span>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-600 font-medium flex items-center gap-1">
            <Calendar size={16} />
            {t('select_date')}
          </label>
          <select 
            value={selectedDate} 
            onChange={(e) => setSelectedDate(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-slate-50 focus:ring-2 focus:ring-blue-500 outline-none font-mono"
          >
            <option value="All">{t('all_dates')}</option>
            {availableDates.map(date => (
              <option key={date} value={date}>{date}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Day Shift Section */}
      <div>
        <h3 className="flex items-center gap-2 text-md font-bold text-amber-600 mb-3 bg-amber-50 p-2 rounded-lg w-fit border border-amber-100">
          <Sun size={18} /> {t('day_shift')}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {renderSummaryCard('Day', dayTotal)}
          {SHIFTS.filter(s => s.mainShift === 'Day').map(renderShiftCard)}
        </div>
      </div>

      {/* Night Shift Section */}
      <div>
        <h3 className="flex items-center gap-2 text-md font-bold text-indigo-600 mb-3 bg-indigo-50 p-2 rounded-lg w-fit border border-indigo-100">
          <Moon size={18} /> {t('night_shift')}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {renderSummaryCard('Night', nightTotal)}
          {SHIFTS.filter(s => s.mainShift === 'Night').map(renderShiftCard)}
        </div>
      </div>

       {/* Unknown/Break Section */}
       {stats['Unknown'].count > 0 && (
        <div>
          <h3 className="text-sm font-bold text-slate-400 mb-3 uppercase">{t('unclassified')}</h3>
          <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 shadow-sm border-dashed">
             <div className="flex justify-between items-center">
                <span className="text-slate-600 text-sm">Outside known operational hours</span>
                <div className="text-right">
                   <div className="text-lg font-bold text-slate-700">{formatWeight(stats['Unknown'].weight)} Ton</div>
                   <div className="text-xs text-slate-400">{stats['Unknown'].count} items</div>
                </div>
             </div>
          </div>
        </div>
      )}

      {/* Detailed Vendor Breakdown Table */}
      {vendorDetailedStats.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <BarChart3 size={18} className="text-purple-600"/>
                    {t('daily_vendor_breakdown')}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{t('showing_received_stats')}</p>
              </div>
              <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded text-xs font-bold">{selectedDate}</span>
            </div>
            
            <div className="overflow-x-auto custom-scrollbar">
                <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-100">
                        <tr>
                            <th rowSpan={2} className="px-4 py-3 text-left text-xs font-bold text-slate-600 uppercase tracking-wider sticky left-0 bg-slate-100 z-10 border-r border-slate-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">{t('col_vendor_account')}</th>
                            
                            {/* New Column: Total Announced */}
                            <th colSpan={2} className="px-2 py-2 text-center text-xs font-bold text-blue-700 bg-blue-50 border-b border-blue-100 uppercase tracking-wider border-r border-slate-200">{t('th_total_plan')}</th>
                            
                            <th colSpan={2} className="px-2 py-2 text-center text-xs font-bold text-emerald-700 bg-emerald-50 border-b border-emerald-100 uppercase tracking-wider border-r border-slate-200">{t('th_received_today')}</th>
                            <th colSpan={2} className="px-2 py-2 text-center text-xs font-bold text-rose-700 bg-rose-50 border-b border-rose-100 uppercase tracking-wider border-r border-slate-200">{t('th_outstanding_total')}</th>
                            
                            {/* Dynamic Shift Headers */}
                            <th colSpan={2} className="px-2 py-2 text-center text-xs font-semibold text-slate-500 bg-slate-50 border-r border-slate-200 border-b border-slate-200">{t('th_morning')}</th>
                            <th colSpan={2} className="px-2 py-2 text-center text-xs font-semibold text-slate-500 bg-slate-50 border-r border-slate-200 border-b border-slate-200">{t('th_afternoon')}</th>
                            <th colSpan={2} className="px-2 py-2 text-center text-xs font-semibold text-slate-500 bg-slate-50 border-r border-slate-200 border-b border-slate-200">{t('th_evening')}</th>
                            <th colSpan={2} className="px-2 py-2 text-center text-xs font-semibold text-slate-500 bg-slate-50 border-r border-slate-200 border-b border-slate-200">{t('th_latenight')}</th>
                            <th colSpan={2} className="px-2 py-2 text-center text-xs font-semibold text-slate-500 bg-slate-50 border-r border-slate-200 border-b border-slate-200">{t('th_postmid')}</th>
                            <th colSpan={2} className="px-2 py-2 text-center text-xs font-semibold text-slate-500 bg-slate-50 border-b border-slate-200">{t('th_earlymorn')}</th>
                        </tr>
                        <tr>
                            {/* Sub Headers */}
                            <th className="px-2 py-2 text-right text-[10px] font-semibold text-blue-600 bg-blue-50/50">{t('col_coil')}</th>
                            <th className="px-2 py-2 text-right text-[10px] font-semibold text-blue-600 bg-blue-50/50 border-r border-slate-200">{t('th_wgt')}</th>

                            <th className="px-2 py-2 text-right text-[10px] font-semibold text-emerald-600 bg-emerald-50/50">{t('col_coil')}</th>
                            <th className="px-2 py-2 text-right text-[10px] font-semibold text-emerald-600 bg-emerald-50/50 border-r border-slate-200">{t('th_wgt')}</th>
                            
                            <th className="px-2 py-2 text-right text-[10px] font-semibold text-rose-600 bg-rose-50/50">{t('col_coil')}</th>
                            <th className="px-2 py-2 text-right text-[10px] font-semibold text-rose-600 bg-rose-50/50 border-r border-slate-200">{t('th_wgt')}</th>

                            {/* Shift Sub Headers x6 */}
                            {[1,2,3,4,5,6].map((i) => (
                                <React.Fragment key={i}>
                                    <th className={`px-2 py-2 text-right text-[10px] text-slate-400 font-normal bg-slate-50`}>{t('col_coil')}</th>
                                    <th className={`px-2 py-2 text-right text-[10px] text-slate-400 font-normal bg-slate-50 ${i < 6 ? 'border-r border-slate-200' : ''}`}>{t('th_wgt')}</th>
                                </React.Fragment>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-200">
                        {vendorDetailedStats.map((v) => (
                            <tr key={v.name} className="hover:bg-slate-50">
                                <td className="px-4 py-2 text-xs font-bold text-slate-700 sticky left-0 bg-white z-10 border-r border-slate-100 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)] whitespace-nowrap">
                                    {v.name}
                                </td>
                                
                                {/* Total Plan (Announced) */}
                                <td className="px-2 py-2 text-xs text-right text-blue-700 font-bold bg-blue-50/30">{v.planCoils}</td>
                                <td className="px-2 py-2 text-xs text-right text-blue-700 font-bold bg-blue-50/30 border-r border-slate-100 font-mono">{formatWeight(v.planWeight)}</td>

                                {/* Total Received Today */}
                                <td className="px-2 py-2 text-xs text-right text-emerald-700 font-bold bg-emerald-50/30">{v.receivedCoils}</td>
                                <td className="px-2 py-2 text-xs text-right text-emerald-700 font-bold bg-emerald-50/30 border-r border-slate-100 font-mono">{formatWeight(v.receivedWeight)}</td>

                                {/* Total Outstanding Global */}
                                <td className="px-2 py-2 text-xs text-right text-rose-700 font-bold bg-rose-50/30">{v.outstandingCoils}</td>
                                <td className="px-2 py-2 text-xs text-right text-rose-700 font-bold bg-rose-50/30 border-r border-slate-200 font-mono">{formatWeight(v.outstandingWeight)}</td>

                                {/* Shifts Breakdown */}
                                <td className="px-2 py-2 text-xs text-right text-slate-600">{v.shifts['Morning']?.coils || '-'}</td>
                                <td className="px-2 py-2 text-xs text-right text-slate-600 border-r border-slate-100 font-mono">{v.shifts['Morning']?.weight ? formatWeight(v.shifts['Morning'].weight) : '-'}</td>
                                
                                <td className="px-2 py-2 text-xs text-right text-slate-600">{v.shifts['Afternoon']?.coils || '-'}</td>
                                <td className="px-2 py-2 text-xs text-right text-slate-600 border-r border-slate-100 font-mono">{v.shifts['Afternoon']?.weight ? formatWeight(v.shifts['Afternoon'].weight) : '-'}</td>

                                <td className="px-2 py-2 text-xs text-right text-slate-600">{v.shifts['Evening_OT']?.coils || '-'}</td>
                                <td className="px-2 py-2 text-xs text-right text-slate-600 border-r border-slate-100 font-mono">{v.shifts['Evening_OT']?.weight ? formatWeight(v.shifts['Evening_OT'].weight) : '-'}</td>

                                <td className="px-2 py-2 text-xs text-right text-slate-600">{v.shifts['Late_Night']?.coils || '-'}</td>
                                <td className="px-2 py-2 text-xs text-right text-slate-600 border-r border-slate-100 font-mono">{v.shifts['Late_Night']?.weight ? formatWeight(v.shifts['Late_Night'].weight) : '-'}</td>

                                <td className="px-2 py-2 text-xs text-right text-slate-600">{v.shifts['Post_Midnight']?.coils || '-'}</td>
                                <td className="px-2 py-2 text-xs text-right text-slate-600 border-r border-slate-100 font-mono">{v.shifts['Post_Midnight']?.weight ? formatWeight(v.shifts['Post_Midnight'].weight) : '-'}</td>

                                <td className="px-2 py-2 text-xs text-right text-slate-600">{v.shifts['Early_Morning']?.coils || '-'}</td>
                                <td className="px-2 py-2 text-xs text-right text-slate-600 font-mono">{v.shifts['Early_Morning']?.weight ? formatWeight(v.shifts['Early_Morning'].weight) : '-'}</td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot className="bg-slate-100 font-bold border-t-2 border-slate-300">
                        <tr>
                            <td className="px-4 py-3 text-xs text-slate-800 sticky left-0 bg-slate-100 z-10 border-r border-slate-300 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] text-right uppercase">
                                {t('row_total')}
                            </td>
                            {/* Plan Total */}
                            <td className="px-2 py-3 text-xs text-right text-blue-800">{grandTotal.planCoils}</td>
                            <td className="px-2 py-3 text-xs text-right text-blue-800 border-r border-slate-300 font-mono">{formatWeight(grandTotal.planWeight)}</td>

                            {/* Received Total */}
                            <td className="px-2 py-3 text-xs text-right text-emerald-800">{grandTotal.receivedCoils}</td>
                            <td className="px-2 py-3 text-xs text-right text-emerald-800 border-r border-slate-300 font-mono">{formatWeight(grandTotal.receivedWeight)}</td>

                            {/* Outstanding Total */}
                            <td className="px-2 py-3 text-xs text-right text-rose-800">{grandTotal.outstandingCoils}</td>
                            <td className="px-2 py-3 text-xs text-right text-rose-800 border-r border-slate-300 font-mono">{formatWeight(grandTotal.outstandingWeight)}</td>
                            
                            {/* Shifts Total */}
                            <td className="px-2 py-3 text-xs text-right text-slate-700">{grandTotal.shifts['Morning'].coils}</td>
                            <td className="px-2 py-3 text-xs text-right text-slate-700 border-r border-slate-300 font-mono">{formatWeight(grandTotal.shifts['Morning'].weight)}</td>

                            <td className="px-2 py-3 text-xs text-right text-slate-700">{grandTotal.shifts['Afternoon'].coils}</td>
                            <td className="px-2 py-3 text-xs text-right text-slate-700 border-r border-slate-300 font-mono">{formatWeight(grandTotal.shifts['Afternoon'].weight)}</td>

                            <td className="px-2 py-3 text-xs text-right text-slate-700">{grandTotal.shifts['Evening_OT'].coils}</td>
                            <td className="px-2 py-3 text-xs text-right text-slate-700 border-r border-slate-300 font-mono">{formatWeight(grandTotal.shifts['Evening_OT'].weight)}</td>

                            <td className="px-2 py-3 text-xs text-right text-slate-700">{grandTotal.shifts['Late_Night'].coils}</td>
                            <td className="px-2 py-3 text-xs text-right text-slate-700 border-r border-slate-300 font-mono">{formatWeight(grandTotal.shifts['Late_Night'].weight)}</td>

                            <td className="px-2 py-3 text-xs text-right text-slate-700">{grandTotal.shifts['Post_Midnight'].coils}</td>
                            <td className="px-2 py-3 text-xs text-right text-slate-700 border-r border-slate-300 font-mono">{formatWeight(grandTotal.shifts['Post_Midnight'].weight)}</td>

                            <td className="px-2 py-3 text-xs text-right text-slate-700">{grandTotal.shifts['Early_Morning'].coils}</td>
                            <td className="px-2 py-3 text-xs text-right text-slate-700 font-mono">{formatWeight(grandTotal.shifts['Early_Morning'].weight)}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
          </div>
      )}

      {/* Detailed Table (List of Items) */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden mt-4">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
          <h3 className="font-bold text-slate-700 text-sm">
            {t('shift_item_details')} <span className="text-blue-600 font-mono">{selectedDate}</span>
          </h3>
        </div>
        <div className="overflow-x-auto w-full">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase w-1">Shift</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase whitespace-nowrap">{t('col_status')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase whitespace-nowrap">{t('col_register')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase whitespace-nowrap">{t('col_batch')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase whitespace-nowrap">{t('col_heat')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase whitespace-nowrap">{t('col_coil')}</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase whitespace-nowrap">{t('col_gr_weight')}</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-slate-600 uppercase whitespace-nowrap">{t('col_actual_weight')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase whitespace-nowrap">{t('col_short_text')}</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase whitespace-nowrap">{t('col_vendor_account')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {SHIFTS.map(shift => {
                 const items = stats[shift.id].items;
                 if (items.length === 0) return null;
                 
                 const isExpanded = expandedShifts[shift.id] ?? false; 

                 return (
                   <React.Fragment key={shift.id}>
                     <tr 
                        className={`border-y border-slate-200 cursor-pointer transition-colors ${shift.isBreak ? 'bg-slate-100/50 hover:bg-slate-100' : 'bg-slate-50/50 hover:bg-slate-100'}`}
                        onClick={() => toggleShift(shift.id)}
                     >
                        <td colSpan={10} className="px-4 py-2 text-xs font-bold text-slate-700">
                          <div className="flex items-center gap-2 select-none">
                             <div className="text-slate-400">
                                {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                             </div>
                             {shift.isBreak && <Coffee size={12} className="text-slate-400"/>}
                             <span>{t(shift.labelKey)}</span>
                             <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full text-[10px] ml-1 font-mono">
                               {items.length}
                             </span>
                          </div>
                        </td>
                     </tr>
                     {isExpanded && items.map((item, idx) => (
                       <tr key={`${item.id}-${idx}`} className="hover:bg-blue-50/50 bg-white transition-colors">
                         <td className="px-4 py-2 text-xs text-slate-400"></td>
                         <td className="px-4 py-2 text-xs text-slate-700 whitespace-nowrap">{item.status || '-'}</td>
                         <td className="px-4 py-2 text-xs text-slate-700 whitespace-nowrap">{item.register || '-'}</td>
                         <td className="px-4 py-2 text-xs text-slate-700 whitespace-nowrap">{item.batch || '-'}</td>
                         <td className="px-4 py-2 text-xs text-slate-700 whitespace-nowrap">{item.heat || '-'}</td>
                         <td className="px-4 py-2 text-xs text-slate-700 whitespace-nowrap">{item.coil || '-'}</td>
                         <td className="px-4 py-2 text-xs text-slate-700 text-right font-mono whitespace-nowrap">{formatWeight(item.gr_weight || 0)}</td>
                         <td className="px-4 py-2 text-xs text-slate-700 text-right font-mono whitespace-nowrap">{formatWeight(item.actual_weight || 0)}</td>
                         <td className="px-4 py-2 text-xs text-slate-700 whitespace-nowrap truncate max-w-[200px]" title={item.short_text}>{item.short_text || '-'}</td>
                         <td className="px-4 py-2 text-xs text-slate-700 whitespace-nowrap">{item.vendor_account || '-'}</td>
                       </tr>
                     ))}
                   </React.Fragment>
                 )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};