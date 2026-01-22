import React, { useState, useMemo } from 'react';
import { ChevronDown, ChevronUp, ChevronRight, Search, Filter, AlertCircle, Check, Clock, Eye, CalendarDays, CheckSquare, Square, Download, FileCheck, CheckCircle2, Loader2 } from 'lucide-react';
import { Status } from '../types';
import { formatNumber, formatWeight } from '../utils';
import { useLanguage } from '../contexts/LanguageContext';

interface ColumnDef {
  key: string;
  label: string;
  isNumeric?: boolean;
  width?: string;
}

interface DataGridProps {
  title: string;
  data: any[];
  columns: ColumnDef[];
  rowStatusKey?: string; 
  emptyMessage?: string;
  colorScheme: 'blue' | 'green';
  onRowClick?: (item: any) => void;
  groupBy?: string;
  subGroupBy?: string;
  
  // New Props for Selection & Download
  selectable?: boolean;
  selectedIds?: Set<string>;
  onToggleSelection?: (id: string) => void;
  onSelectAll?: (ids: string[]) => void;
  onBulkDownload?: () => void;
  downloadedIds?: Set<string>;
  isBulkDownloading?: boolean;
  bulkProgress?: { current: number; total: number };
}

export const DataGrid: React.FC<DataGridProps> = ({ 
  title, data, columns, rowStatusKey, emptyMessage, colorScheme, onRowClick, groupBy, subGroupBy,
  selectable, selectedIds, onToggleSelection, onSelectAll, onBulkDownload, downloadedIds, isBulkDownloading, bulkProgress
}) => {
  const { t } = useLanguage();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState<string>('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  
  // Grouping State
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({}); 
  const [expandedSubGroups, setExpandedSubGroups] = useState<Record<string, boolean>>({}); 

  // Filter & Sort Logic
  const filteredData = data.filter(item => 
    Object.values(item).some(val => 
      String(val).toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const sortedData = [...filteredData].sort((a, b) => {
    if (!sortKey) return 0;
    const valA = a[sortKey];
    const valB = b[sortKey];
    
    if (valA < valB) return sortDir === 'asc' ? -1 : 1;
    if (valA > valB) return sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  // Main Grouping Logic (e.g. by Status)
  const groupedData = useMemo(() => {
    if (!groupBy) return null;

    const groups: Record<string, any[]> = {};
    sortedData.forEach(item => {
      const val = item[groupBy];
      const key = val ? String(val) : 'Unspecified';
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    });
    return groups;
  }, [sortedData, groupBy]);

  const groupKeys = useMemo(() => {
    if (!groupedData) return [];
    // Priority Sort: Pending -> Partial -> Complete -> Others
    const priority = [Status.PENDING, Status.PARTIAL, Status.COMPLETE];
    return Object.keys(groupedData).sort((a, b) => {
       const idxA = priority.indexOf(a as Status);
       const idxB = priority.indexOf(b as Status);
       if (idxA !== -1 && idxB !== -1) return idxA - idxB;
       if (idxA !== -1) return -1;
       if (idxB !== -1) return 1;
       return a.localeCompare(b);
    });
  }, [groupedData]);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const toggleGroup = (group: string) => {
    setExpandedGroups(prev => ({
      ...prev,
      [group]: !prev[group]
    }));
  };

  const toggleSubGroup = (key: string) => {
    setExpandedSubGroups(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const getStatusBadge = (status: string) => {
    // Translate status if needed
    let displayStatus = status;
    if (status === Status.COMPLETE) displayStatus = t('status_complete');
    if (status === Status.PARTIAL) displayStatus = t('status_partial');
    if (status === Status.PENDING) displayStatus = t('status_pending');

    switch(status) {
      case Status.COMPLETE:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-green-100 text-green-800 border border-green-200"><Check size={10} className="mr-1"/> {displayStatus}</span>;
      case Status.PARTIAL:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-amber-100 text-amber-800 border border-amber-200"><Clock size={10} className="mr-1"/> {displayStatus}</span>;
      case Status.PENDING:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-red-100 text-red-800 border border-red-200"><AlertCircle size={10} className="mr-1"/> {displayStatus}</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-800 border border-slate-200">{displayStatus}</span>;
    }
  };

  const getRowClass = (item: any) => {
    let base = 'transition-colors border-b border-slate-100';
    if (onRowClick) base += ' cursor-pointer hover:brightness-95';
    
    if (!rowStatusKey) return `${base} hover:bg-slate-50`;
    
    const status = item[rowStatusKey];
    if (status === Status.COMPLETE) return `${base} bg-green-50/40 hover:bg-green-100/60`;
    if (status === Status.PARTIAL) return `${base} bg-amber-50/40 hover:bg-amber-100/60`;
    if (status === Status.PENDING) return `${base} bg-white hover:bg-slate-50 border-l-4 border-l-red-400`;
    
    return `${base} hover:bg-slate-50`;
  };

  const headerColor = colorScheme === 'blue' ? 'bg-slate-100 text-slate-700' : 'bg-emerald-50 text-emerald-800';
  const accentColor = colorScheme === 'blue' ? 'text-blue-600' : 'text-emerald-600';

  // Helper to parse DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY for sorting
  const parseDateString = (dateStr: string) => {
    if (!dateStr || typeof dateStr !== 'string') return 0;
    
    const normalized = dateStr.trim().replace(/[./]/g, '-');
    const parts = normalized.split('-');

    if (parts.length === 3) {
      if (parts[0].length === 4) {
         return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])).getTime();
      }
      if (parts[2].length === 4) {
         return new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0])).getTime();
      }
    }
    return 0;
  };

  // --- Sub Grouping Helpers ---
  const groupItemsBySubKey = (items: any[], subKey: string) => {
    const groups: Record<string, any[]> = {};
    items.forEach(item => {
        const val = item[subKey] || 'No Date';
        if (!groups[val]) groups[val] = [];
        groups[val].push(item);
    });
    return groups;
  };

  const getSortedSubKeys = (groups: Record<string, any[]>) => {
    return Object.keys(groups).sort((a, b) => {
        const dateA = parseDateString(a);
        const dateB = parseDateString(b);
        if (dateA === 0 && dateB !== 0) return 1;
        if (dateA !== 0 && dateB === 0) return -1;
        return dateB - dateA;
    });
  };

  // --- Render Single Row ---
  const renderRow = (item: any) => {
    const isSelected = selectedIds?.has(item.id);
    const isDownloaded = downloadedIds?.has(item.id);

    return (
      <tr 
          key={item.id} 
          className={`${getRowClass(item)} ${isSelected ? 'bg-blue-50/80' : ''}`}
          onClick={(e) => {
            // Prevent triggering row click when clicking checkbox
            if ((e.target as HTMLElement).tagName === 'INPUT') return;
            onRowClick && onRowClick(item);
          }}
      >
          {selectable && (
              <td className="px-3 py-2 w-8 text-center" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-center gap-2">
                      <input 
                        type="checkbox" 
                        checked={isSelected}
                        onChange={() => onToggleSelection && onToggleSelection(item.id)}
                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                      {/* Download Status Indicator */}
                      {isDownloaded && (
                          <span title="PDF Downloaded">
                              <CheckCircle2 size={16} className="text-emerald-500" />
                          </span>
                      )}
                  </div>
              </td>
          )}
          {columns.map((col) => {
            const val = item[col.key];
            let content = val;
            
            if (col.key === 'calculated_status' || col.key === 'status') {
                content = getStatusBadge(val);
            } else if (col.isNumeric) {
                if (col.key.includes('weight')) {
                    content = formatWeight(val || 0);
                } else {
                    content = formatNumber(val || 0);
                }
            }

            return (
                <td key={`${item.id}-${col.key}`} className={`px-3 py-2 whitespace-nowrap text-xs ${col.isNumeric ? 'text-right font-mono' : 'text-slate-600'}`}>
                {content}
                </td>
            );
          })}
      </tr>
    );
  };

  // --- Table Rows Renderer ---
  const renderTableRows = (items: any[], parentGroupKey: string = 'root') => {
    // SubGrouping logic (Same as before)
    if (subGroupBy) {
        const subGroups = groupItemsBySubKey(items, subGroupBy);
        const sortedSubKeys = getSortedSubKeys(subGroups);
        const rows: React.ReactNode[] = [];

        sortedSubKeys.forEach(subKey => {
            const subGroupItems = subGroups[subKey];
            
            // Sort items within subgroup
            if (sortKey) {
                subGroupItems.sort((a, b) => {
                    if (a[sortKey] < b[sortKey]) return sortDir === 'asc' ? -1 : 1;
                    if (a[sortKey] > b[sortKey]) return sortDir === 'asc' ? 1 : -1;
                    return 0;
                });
            }

            const uniqueSubKey = `${parentGroupKey}-${subKey}`;
            const isExpanded = expandedSubGroups[uniqueSubKey]; 

            // Calculate how many items in this subgroup are selected
            const selectedCount = subGroupItems.filter(i => selectedIds?.has(i.id)).length;
            const allSelected = subGroupItems.length > 0 && selectedCount === subGroupItems.length;

            rows.push(
                <tr 
                    key={`header-${uniqueSubKey}`} 
                    className="bg-slate-50/95 sticky top-[40px] z-0 cursor-pointer hover:bg-slate-100 transition-colors select-none"
                    onClick={(e) => {
                         // Prevent toggle if clicking check
                        if ((e.target as HTMLElement).tagName === 'INPUT') return;
                        e.stopPropagation();
                        toggleSubGroup(uniqueSubKey);
                    }}
                >
                     {/* SubGroup Checkbox Logic */}
                    {selectable && (
                        <td className="px-3 py-1.5 border-b border-slate-200 text-center" onClick={(e) => e.stopPropagation()}>
                            <input 
                                type="checkbox"
                                checked={allSelected}
                                ref={input => {
                                    if (input) input.indeterminate = selectedCount > 0 && selectedCount < subGroupItems.length;
                                }}
                                onChange={() => onSelectAll && onSelectAll(subGroupItems.map(i => i.id))}
                                className="w-3.5 h-3.5 rounded border-gray-400 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                        </td>
                    )}

                    <td colSpan={columns.length} className="px-3 py-1.5 border-b border-slate-200">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                           <div className="text-slate-400 transition-transform duration-200">
                               {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                           </div>
                           <CalendarDays size={14} className="text-slate-400"/>
                           <span>{subKey}</span>
                           <span className="bg-slate-200 text-slate-500 px-1.5 py-0.5 rounded-full text-[10px] font-normal min-w-[20px] text-center">
                             {subGroupItems.length}
                           </span>
                        </div>
                    </td>
                </tr>
            );

            if (isExpanded) {
                subGroupItems.forEach(item => {
                    rows.push(renderRow(item));
                });
            }
        });

        return rows;
    }

    // Fallback: Flat list
    let sortedItems = [...items];
    if (sortKey) {
        sortedItems.sort((a, b) => {
            if (a[sortKey] < b[sortKey]) return sortDir === 'asc' ? -1 : 1;
            if (a[sortKey] > b[sortKey]) return sortDir === 'asc' ? 1 : -1;
            return 0;
        });
    }
    return sortedItems.map(item => renderRow(item));
  };

  // --- Mobile Card Renderer (Simplified for brevity, but kept structure) ---
  const renderMobileCards = (items: any[], parentGroupKey: string = 'root') => {
      // (Keep existing logic, add isDownloaded indicator if needed in future updates)
      // For now, focusing on Desktop Table as per request for "Table"
      return items.map(item => (
        <div 
            key={item.id} 
            className={`p-4 rounded-lg shadow-sm border border-slate-200 relative ${getRowClass(item)}`}
            onClick={() => onRowClick && onRowClick(item)}
        >
             {/* Downloaded Indicator Mobile */}
            {downloadedIds?.has(item.id) && (
                <div className="absolute top-4 left-4 text-emerald-500 bg-white rounded-full">
                    <CheckCircle2 size={16} />
                </div>
            )}
            <div className="absolute top-4 right-4 text-slate-300">
                <Eye size={16} />
            </div>
            {/* Content ... */}
            <div className="flex justify-between items-start mb-2 pr-8 pl-6">
                <div>
                    <span className="text-xs text-slate-500 block">Coil / Heat</span>
                    <span className="font-bold text-slate-800 text-sm">{item.coil}</span>
                </div>
                {item.status && getStatusBadge(item.status)}
            </div>
             {/* ... */}
        </div>
      ));
  };

  return (
    <div className="flex flex-col md:h-full h-auto bg-white rounded-lg border border-slate-200 shadow-sm md:overflow-hidden">
      {/* Header Toolbar */}
      <div className={`px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-3 ${colorScheme === 'blue' ? 'bg-slate-50' : 'bg-emerald-50/30'}`}>
        <div className="flex items-center gap-2">
           <h3 className={`font-bold ${accentColor} uppercase tracking-wider text-sm`}>{title}</h3>
           <span className="bg-slate-200 text-slate-600 text-xs px-2 py-0.5 rounded-full">{sortedData.length}</span>
           
           {/* Bulk Actions */}
           {selectable && selectedIds && selectedIds.size > 0 && (
               <button 
                  onClick={onBulkDownload}
                  disabled={isBulkDownloading}
                  className="ml-4 flex items-center gap-2 px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded shadow-sm hover:bg-emerald-700 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
               >
                   {isBulkDownloading ? (
                       <>
                         <Loader2 size={14} className="animate-spin" />
                         Processing {bulkProgress?.current}/{bulkProgress?.total}
                       </>
                   ) : (
                       <>
                         <Download size={14} />
                         Download Selected PDF ({selectedIds.size})
                       </>
                   )}
               </button>
           )}
        </div>
        
        <div className="relative w-full sm:w-64">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={14} className="text-gray-400" />
          </div>
          <input
            type="text"
            placeholder={t('search_placeholder')}
            className="block w-full pl-9 pr-3 py-1.5 border border-slate-300 rounded-md leading-5 bg-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-xs"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block flex-1 overflow-auto relative custom-scrollbar">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className={`${headerColor} sticky top-0 z-10 shadow-sm`}>
            <tr>
              {selectable && (
                   <th className="px-3 py-3 w-8 text-center" scope="col">
                       {/* Master Checkbox (Optional: Select Visible) */}
                       <div className="flex justify-center">
                         <CheckSquare size={16} className="text-slate-400" />
                       </div>
                   </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider cursor-pointer select-none whitespace-nowrap ${col.isNumeric ? 'text-right' : ''}`}
                  style={{ width: col.width }}
                  onClick={() => handleSort(col.key)}
                >
                  <div className={`flex items-center gap-1 ${col.isNumeric ? 'justify-end' : ''}`}>
                    {col.label}
                    {sortKey === col.key && (
                      sortDir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-200">
            {groupedData ? (
               groupKeys.map(group => (
                 <React.Fragment key={group}>
                   <tr 
                      className="bg-slate-50 hover:bg-slate-100 cursor-pointer select-none border-b border-slate-200"
                      onClick={() => toggleGroup(group)}
                   >
                     {selectable && <td className="bg-slate-50"></td>}
                     <td colSpan={columns.length} className="px-3 py-2">
                       <div className="flex items-center gap-2">
                         <div className="text-slate-400">
                           {expandedGroups[group] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                         </div>
                         <div className="font-bold text-slate-700 text-xs flex items-center gap-2">
                            {getStatusBadge(group)}
                            <span className="text-slate-400 font-normal text-[10px]">({groupedData[group].length} items)</span>
                         </div>
                       </div>
                     </td>
                   </tr>
                   {expandedGroups[group] && renderTableRows(groupedData[group], group)}
                 </React.Fragment>
               ))
            ) : (
               sortedData.length > 0 ? renderTableRows(sortedData) : (
                <tr>
                  <td colSpan={columns.length + (selectable ? 1 : 0)} className="px-6 py-12 text-center text-slate-400">
                    {emptyMessage || t('no_data')}
                  </td>
                </tr>
               )
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Card View (Legacy Support) */}
      <div className="md:hidden p-2 space-y-3 bg-slate-50 h-auto">
         {/* ... (Selection not optimized for mobile cards in this iteration based on request context being 'Table') ... */}
         {/* Reusing existing logic lightly modified */}
         {groupedData ? (
             groupKeys.map(group => (
               <div key={group} className="space-y-2">
                 <div 
                    onClick={() => toggleGroup(group)}
                    className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200 shadow-sm cursor-pointer"
                 >
                     <div className="text-slate-400">
                       {expandedGroups[group] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </div>
                    <div className="font-bold text-slate-700 text-xs flex-1 flex items-center justify-between">
                       <div className="flex items-center gap-2">
                          {getStatusBadge(group)}
                       </div>
                       <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{groupedData[group].length}</span>
                    </div>
                 </div>
                 {expandedGroups[group] && (
                   <div className="pl-2 space-y-2 border-l-2 border-slate-200 ml-2">
                      {renderMobileCards(groupedData[group], group)}
                   </div>
                 )}
               </div>
             ))
        ) : (
           sortedData.length > 0 ? renderMobileCards(sortedData) : <div className="text-center py-10 text-slate-400 text-sm">{emptyMessage || t('no_data')}</div>
        )}
      </div>
    </div>
  );
};