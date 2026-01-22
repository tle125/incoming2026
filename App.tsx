import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Download, Plus, Trash2, Database, Menu, AlertTriangle, Eraser, FileText, Users, ChevronDown, ChevronUp, Languages, Loader2, Settings, CloudOff, RefreshCw } from 'lucide-react';
import { OUTSTANDING_COLUMNS, RECEIVED_COLUMNS } from './constants';
import { OutstandingItem, ReceivedItem, Status, AppSettings, Inspector } from './types';
import { parseTSV, reconcileData, formatNumber, formatWeight } from './utils';
import { DataGrid } from './components/DataGrid';
import { Dashboard } from './components/Dashboard';
import { DetailModal } from './components/DetailModal';
import { Sidebar } from './components/Sidebar';
import { ShiftAnalysis } from './components/ShiftAnalysis';
import { InspectionReport } from './components/InspectionReport';
import { SettingsModal } from './components/SettingsModal';
import { LoginScreen } from './components/LoginScreen';
import { useLanguage } from './contexts/LanguageContext';
import { supabase, isSupabaseConfigured } from './supabaseClient';

const App: React.FC = () => {
  const { t, language, setLanguage } = useLanguage();

  // --- Auth State ---
  const [currentUser, setCurrentUser] = useState<Inspector | null>(null);

  // --- State ---
  const [outstandingData, setOutstandingData] = useState<OutstandingItem[]>([]);
  const [receivedData, setReceivedData] = useState<ReceivedItem[]>([]);
  const [activeTab, setActiveTab] = useState<'outstanding' | 'received'>('outstanding');
  const [currentView, setCurrentView] = useState<'dashboard' | 'shift-analysis' | 'data-tables'>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false); // Global Loading State
  
  // App Settings State (New)
  const [appSettings, setAppSettings] = useState<AppSettings>({
    isoDocumentNumber: 'W-FM-QA-33 R07',
    inspectionMethod: 'W-WI-QA-01',
    effectiveDateText: 'วันที่มีผลบังคับใช้ 20/01/2026',
    headerLogoImage: '', 
    adminPassword: 'admin',
    tisMappings: {
      "SS400": "1479-2558",
      "SM490YA": "1499-2563",
      "HR1": "528-2560",
      "HR1/SPHC": "528-2560",
      "SG295": "2060-2560",
      "A283C": "107-2561",
      "A36": "107-2561",
      "SPFH590": "1884-2564",
      "S20C": "1501-2564",
      "SGCC": "50-2561",
      "SGMCC": "2981-2562"
    },
    inspectors: [] 
  });
  
  // Modal States
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [pasteContent, setPasteContent] = useState('');
  const [selectedItem, setSelectedItem] = useState<any | null>(null);

  // Download & Selection States
  const [downloadedIds, setDownloadedIds] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkDownloading, setIsBulkDownloading] = useState(false);
  const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0 });
  const [tempReportItem, setTempReportItem] = useState<ReceivedItem | null>(null); 
  
  // UI States
  const [isVendorSummaryOpen, setIsVendorSummaryOpen] = useState(true);

  // --- Persistence: LOAD FROM SUPABASE ---
  const fetchData = useCallback(async () => {
      setIsLoading(true);
      try {
          if (isSupabaseConfigured()) {
              // 1. Load Outstanding
              const { data: outData, error: outError } = await supabase.from('outstanding_items').select('*');
              if (outError) console.error('Error fetching outstanding:', outError);
              else setOutstandingData(outData || []);

              // 2. Load Received
              const { data: recData, error: recError } = await supabase.from('received_items').select('*');
              if (recError) console.error('Error fetching received:', recError);
              else setReceivedData(recData || []);

              // 3. Load Settings
              const { data: setData, error: setError } = await supabase.from('app_settings').select('*').eq('id', 1).single();
              if (!setError && setData) {
                  setAppSettings({
                      isoDocumentNumber: setData.iso_document_number,
                      inspectionMethod: setData.inspection_method,
                      effectiveDateText: setData.effective_date_text,
                      headerLogoImage: setData.header_logo_image,
                      adminPassword: setData.admin_password,
                      tisMappings: setData.tis_mappings,
                      inspectors: setData.inspectors
                  });
              } else if (!setData) {
                  // Initialize Default Settings if not exists
                  await supabase.from('app_settings').insert({
                       id: 1,
                       iso_document_number: appSettings.isoDocumentNumber,
                       inspection_method: appSettings.inspectionMethod,
                       effective_date_text: appSettings.effectiveDateText,
                       admin_password: appSettings.adminPassword,
                       tis_mappings: appSettings.tisMappings,
                       inspectors: appSettings.inspectors
                  });
              }
          } else {
              console.warn('Using LocalStorage Fallback (Supabase not configured)');
              // Fallback to LocalStorage
              const loadedOut = localStorage.getItem('outstandingData');
              const loadedRec = localStorage.getItem('receivedData');
              const loadedSettings = localStorage.getItem('appSettings');
              if (loadedOut) setOutstandingData(JSON.parse(loadedOut));
              if (loadedRec) setReceivedData(JSON.parse(loadedRec));
              if (loadedSettings) setAppSettings(JSON.parse(loadedSettings));
          }
      } catch (err) {
          console.error('Failed to load data:', err);
      } finally {
          setIsLoading(false);
      }
  }, []);

  useEffect(() => {
    fetchData();

    // LocalStorage for non-critical session UI data
    const loadedDownloads = localStorage.getItem('downloadedIds');
    const loadedUser = localStorage.getItem('currentUser');
    if (loadedDownloads) setDownloadedIds(new Set(JSON.parse(loadedDownloads)));
    if (loadedUser) setCurrentUser(JSON.parse(loadedUser));

  }, [fetchData]);

  // --- Persistence: SAVE Session/UI State to LocalStorage ---
  useEffect(() => {
    localStorage.setItem('downloadedIds', JSON.stringify(Array.from(downloadedIds)));
  }, [downloadedIds]);

  useEffect(() => {
    if (currentUser) {
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
    } else {
        localStorage.removeItem('currentUser');
    }
  }, [currentUser]);

  // --- Auth Handlers ---
  const handleLogin = (user: Inspector) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    setCurrentUser(null);
  };

  // --- Logic ---
  const { reconciledItems, metrics } = useMemo(() => {
    return reconcileData(outstandingData, receivedData);
  }, [outstandingData, receivedData]);

  const handleUpdateItem = async (id: string, updates: Partial<ReceivedItem>) => {
    // 1. Optimistic UI Update
    setReceivedData(prev => prev.map(item => 
      item.id === id ? { ...item, ...updates } : item
    ));
    
    // Also update selectedItem if it's the one currently open
    setSelectedItem((prev: any) => {
      if (prev && prev.id === id) {
        return { ...prev, ...updates };
      }
      return prev;
    });

    // 2. Persist to DB
    if (isSupabaseConfigured()) {
        const dbUpdates: any = { ...updates };
        // Map complex types to DB Columns if necessary (JSON fields are auto-handled by JS client mostly, but being explicit helps)
        if (updates.inspection_checklist) dbUpdates.inspection_checklist = updates.inspection_checklist;

        const { error } = await supabase.from('received_items').update(dbUpdates).eq('id', id);
        if (error) console.error('Failed to update item in DB:', error);
    } else {
        // Fallback LocalStorage
        const newData = receivedData.map(item => item.id === id ? { ...item, ...updates } : item);
        localStorage.setItem('receivedData', JSON.stringify(newData));
    }
  };

  const handleSaveSettings = async (newSettings: AppSettings) => {
      setAppSettings(newSettings);
      
      if (isSupabaseConfigured()) {
          const { error } = await supabase.from('app_settings').upsert({
              id: 1,
              iso_document_number: newSettings.isoDocumentNumber,
              inspection_method: newSettings.inspectionMethod,
              effective_date_text: newSettings.effectiveDateText,
              header_logo_image: newSettings.headerLogoImage,
              admin_password: newSettings.adminPassword,
              tis_mappings: newSettings.tisMappings,
              inspectors: newSettings.inspectors
          });
          if (error) {
              alert('Failed to save settings to database.');
              console.error(error);
          }
      } else {
          localStorage.setItem('appSettings', JSON.stringify(newSettings));
      }
  };

  // --- Vendor Summary Calculation ---
  const vendorSummary = useMemo(() => {
    const summary: Record<string, {
      planCoils: number; planWeight: number;
      recvCoils: number; recvWeight: number;
      remCoils: number; remWeight: number;
    }> = {};

    reconciledItems.forEach(item => {
      const vendor = item.vendor_account || 'Unknown Vendor';

      if (!summary[vendor]) {
        summary[vendor] = {
          planCoils: 0, planWeight: 0,
          recvCoils: 0, recvWeight: 0,
          remCoils: 0, remWeight: 0
        };
      }

      // 1. Plan
      summary[vendor].planCoils += 1;
      summary[vendor].planWeight += item.gr_weight;

      // 2. Received
      const rec = item.calculated_received_weight || 0;
      if (rec > 0) {
        summary[vendor].recvCoils += 1;
        summary[vendor].recvWeight += rec;
      }

      // 3. Outstanding
      const rem = Math.max(0, item.gr_weight - rec);
      if (rem > 0.001) { // Floating point safety
        summary[vendor].remCoils += 1;
        summary[vendor].remWeight += rem;
      }
    });

    // Convert to array and sort by remaining weight descending
    return Object.entries(summary)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.remWeight - a.remWeight);
  }, [reconciledItems]);

  const handlePaste = async () => {
    if (!pasteContent) return;
    setIsLoading(true);

    try {
        if (activeTab === 'outstanding') {
            const newItems = parseTSV<OutstandingItem>(pasteContent, OUTSTANDING_COLUMNS);
            if (newItems.length > 0) {
                // Prevent Duplicates based on COIL
                const existingCoils = new Set(outstandingData.map(item => item.coil));
                const uniqueNewItems = newItems.filter(item => {
                    if (!item.coil) return true; 
                    return !existingCoils.has(item.coil);
                });

                if (uniqueNewItems.length > 0) {
                    if (isSupabaseConfigured()) {
                         const { error } = await supabase.from('outstanding_items').insert(uniqueNewItems);
                         if (error) throw error;
                    } else {
                         localStorage.setItem('outstandingData', JSON.stringify([...outstandingData, ...uniqueNewItems]));
                    }
                    setOutstandingData(prev => [...prev, ...uniqueNewItems]);
                }
            }
        } else {
            const newItems = parseTSV<ReceivedItem>(pasteContent, RECEIVED_COLUMNS);
            if (newItems.length > 0) {
                const existingCoils = new Set(receivedData.map(item => item.coil));
                const uniqueNewItems = newItems.filter(item => {
                    if (!item.coil) return true;
                    return !existingCoils.has(item.coil);
                });

                if (uniqueNewItems.length > 0) {
                    if (isSupabaseConfigured()) {
                        const { error } = await supabase.from('received_items').insert(uniqueNewItems);
                        if (error) throw error;
                    } else {
                        localStorage.setItem('receivedData', JSON.stringify([...receivedData, ...uniqueNewItems]));
                    }
                    setReceivedData(prev => [...prev, ...uniqueNewItems]);
                }
            }
        }
    } catch (err) {
        alert('Error saving data to database.');
        console.error(err);
    } finally {
        setIsLoading(false);
        setPasteContent('');
        setIsPasteModalOpen(false);
    }
  };

  const handleClearData = () => {
    setIsClearModalOpen(true);
  };

  const executeClearData = async (target: 'outstanding' | 'received' | 'all') => {
    setIsLoading(true);
    try {
        if (target === 'outstanding' || target === 'all') {
            if (isSupabaseConfigured()) {
                await supabase.from('outstanding_items').delete().neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all
            } else {
                localStorage.removeItem('outstandingData');
            }
            setOutstandingData([]);
            setDownloadedIds(new Set()); 
        }
        
        if (target === 'received' || target === 'all') {
            if (isSupabaseConfigured()) {
                await supabase.from('received_items').delete().neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all
            } else {
                localStorage.removeItem('receivedData');
            }
            setReceivedData([]);
            setDownloadedIds(new Set());
        }
    } catch (err) {
        alert('Error clearing data.');
        console.error(err);
    } finally {
        setIsLoading(false);
        setIsClearModalOpen(false);
    }
  };

  const toggleLanguage = () => {
    setLanguage(language === 'th' ? 'en' : 'th');
  };

  // --- Bulk Download Logic ---
  const handleBulkDownload = async () => {
    if (selectedIds.size === 0) return;

    setIsBulkDownloading(true);
    setBulkProgress({ current: 0, total: selectedIds.size });

    // Filter received data to find the selected items
    const itemsToDownload = receivedData.filter(item => selectedIds.has(item.id));
    
    for (let i = 0; i < itemsToDownload.length; i++) {
        const item = itemsToDownload[i];
        setBulkProgress({ current: i + 1, total: itemsToDownload.length });
        
        // Auto-inject signature: If item has no inspector, use the current logged-in user
        const reportItem = {
           ...item,
           inspector_id: item.inspector_id || currentUser?.id
        };

        // 1. Set the item to be rendered in the hidden container
        setTempReportItem(reportItem);

        // 2. Wait for React render cycle (essential for html2pdf to see the content)
        await new Promise(resolve => setTimeout(resolve, 300));

        // 3. Generate PDF
        const element = document.getElementById('hidden-print-area');
        if (element && (window as any).html2pdf) {
            const incoming = item.incoming_document || 'Unknown';
            const batch = item.batch || 'Unknown';
            const fileName = `${incoming}_${batch}.pdf`;

            const opt = {
                margin:       5, 
                filename:     fileName,
                image:        { type: 'jpeg', quality: 0.98 },
                html2canvas:  { scale: 2, useCORS: true, logging: false },
                jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
            };

            try {
                await (window as any).html2pdf().set(opt).from(element).save();
                
                // 4. Mark as downloaded
                setDownloadedIds(prev => new Set(prev).add(item.id));
                
            } catch (err) {
                console.error(`Failed to download ${fileName}`, err);
            }
        }
        
        // Slight delay between files to prevent browser choking
        await new Promise(resolve => setTimeout(resolve, 500));
    }

    setTempReportItem(null);
    setIsBulkDownloading(false);
    setSelectedIds(new Set()); // Optional: clear selection after download
  };

  const toggleSelection = (id: string) => {
    setSelectedIds(prev => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
    });
  };

  const handleSelectAll = (ids: string[]) => {
      // If all currently visible are selected, deselect all. Otherwise, select all.
      const allSelected = ids.every(id => selectedIds.has(id));
      if (allSelected) {
          setSelectedIds(prev => {
              const next = new Set(prev);
              ids.forEach(id => next.delete(id));
              return next;
          });
      } else {
          setSelectedIds(prev => {
              const next = new Set(prev);
              ids.forEach(id => next.add(id));
              return next;
          });
      }
  };


  // --- Column Configs (Memoized for Translation) ---
  const outstandingGridColumns = useMemo(() => [
    { key: 'calculated_status', label: t('col_status'), width: '100px' },
    { key: 'vendor_account', label: t('col_vendor_account'), width: '130px' },
    { key: 'short_text', label: t('col_short_text'), width: '200px' },
    { key: 'coil', label: t('col_coil'), width: '120px' },
    { key: 'heat', label: t('col_heat'), width: '100px' },
    { key: 'gr_weight', label: t('col_gr_weight'), isNumeric: true, width: '100px' },
    { key: 'create_date', label: t('col_create_date'), width: '100px' },
  ], [language, t]);

  const receivedGridColumns = useMemo(() => [
    { key: 'status', label: t('col_status'), width: '80px' },
    { key: 'register', label: t('col_register'), width: '100px' },
    { key: 'vendor_account', label: t('col_vendor_account'), width: '130px' },
    { key: 'coil', label: t('col_coil'), width: '120px' },
    { key: 'batch', label: t('col_batch'), width: '100px' },
    { key: 'heat', label: t('col_heat'), width: '100px' },
    { key: 'gr_weight', label: t('col_gr_weight'), isNumeric: true, width: '100px' },
    { key: 'actual_weight', label: t('col_actual_weight'), isNumeric: true, width: '110px' },
    { key: 'short_text', label: t('col_short_text'), width: '200px' },
    { key: 'weight_date', label: t('col_weight_date'), width: '100px' },
  ], [language, t]);

  // --- Views ---

  // 1. Dashboard View
  const renderDashboard = () => (
    <div className="flex flex-col h-full overflow-y-auto custom-scrollbar">
      <Dashboard metrics={metrics} items={reconciledItems} />
      
      {/* Vendor Summary Section */}
      {vendorSummary.length > 0 && (
        <div className="mb-6 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex-shrink-0">
          <button 
            onClick={() => setIsVendorSummaryOpen(!isVendorSummaryOpen)}
            className="w-full px-4 py-3 bg-slate-50 border-b border-slate-200 flex justify-between items-center text-left hover:bg-slate-100 transition-colors"
          >
            <div className="flex items-center gap-2 font-bold text-slate-700 text-sm">
               <Users size={18} className="text-blue-600" />
               {t('vendor_outstanding_summary')}
               <span className="ml-2 bg-blue-100 text-blue-700 px-2.5 py-0.5 rounded-full text-xs font-bold">
                 {vendorSummary.length}
               </span>
            </div>
            {isVendorSummaryOpen ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
          </button>
          
          {isVendorSummaryOpen && (
            <div className="overflow-x-auto max-h-[400px] custom-scrollbar">
              <table className="min-w-full divide-y divide-slate-100">
                <thead className="bg-white sticky top-0 shadow-sm z-10">
                  <tr>
                    <th rowSpan={2} className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider border-r border-slate-100">
                      {t('col_vendor_account')}
                    </th>
                    <th colSpan={2} className="px-4 py-2 text-center text-xs font-bold text-blue-700 bg-blue-50 border-b border-blue-100 border-r border-slate-100">
                      {t('th_total_plan')}
                    </th>
                    <th colSpan={2} className="px-4 py-2 text-center text-xs font-bold text-emerald-700 bg-emerald-50 border-b border-emerald-100 border-r border-slate-100">
                      {t('th_received_total')}
                    </th>
                    <th colSpan={2} className="px-4 py-2 text-center text-xs font-bold text-rose-700 bg-rose-50 border-b border-rose-100">
                      {t('th_outstanding_total')}
                    </th>
                  </tr>
                  <tr>
                    {/* Plan Subheaders */}
                    <th className="px-2 py-1 text-center text-[10px] font-semibold text-blue-600 bg-blue-50/50">{t('col_coil')}</th>
                    <th className="px-2 py-1 text-center text-[10px] font-semibold text-blue-600 bg-blue-50/50 border-r border-slate-100">Ton</th>

                    {/* Received Subheaders */}
                    <th className="px-2 py-1 text-center text-[10px] font-semibold text-emerald-600 bg-emerald-50/50">{t('col_coil')}</th>
                    <th className="px-2 py-1 text-center text-[10px] font-semibold text-emerald-600 bg-emerald-50/50 border-r border-slate-100">Ton</th>

                    {/* Outstanding Subheaders */}
                    <th className="px-2 py-1 text-center text-[10px] font-semibold text-rose-600 bg-rose-50/50">{t('col_coil')}</th>
                    <th className="px-2 py-1 text-center text-[10px] font-semibold text-rose-600 bg-rose-50/50">Ton</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 bg-white">
                  {vendorSummary.map((v) => (
                    <tr key={v.name} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-2.5 text-sm font-medium text-slate-700 border-r border-slate-100">{v.name}</td>
                      
                      {/* Plan Data */}
                      <td className="px-2 py-2.5 text-xs text-center text-blue-700 font-medium bg-blue-50/10">{v.planCoils}</td>
                      <td className="px-2 py-2.5 text-xs text-center font-mono text-blue-700 font-bold bg-blue-50/10 border-r border-slate-100">{formatWeight(v.planWeight)}</td>
                      
                      {/* Received Data */}
                      <td className="px-2 py-2.5 text-xs text-center text-emerald-700 font-medium bg-emerald-50/10">{v.recvCoils}</td>
                      <td className="px-2 py-2.5 text-xs text-center font-mono text-emerald-700 font-bold bg-emerald-50/10 border-r border-slate-100">{formatWeight(v.recvWeight)}</td>

                      {/* Outstanding Data */}
                      <td className="px-2 py-2.5 text-xs text-center text-rose-700 font-medium bg-rose-50/10">{v.remCoils}</td>
                      <td className="px-2 py-2.5 text-xs text-center font-mono text-rose-700 font-bold bg-rose-50/10">{formatWeight(v.remWeight)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Placeholder Link to Tables */}
      <div className="flex-1 min-h-[150px] flex items-center justify-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50 p-8 text-center mt-2">
         <div>
            <div className="mx-auto w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-3">
                <Database className="text-slate-300" size={24} />
            </div>
            <h3 className="text-md font-medium text-slate-700">{t('menu_datatables')}</h3>
            <p className="text-slate-500 max-w-sm mx-auto mt-1 text-xs">
                To view and edit the full Outstanding and Received datasets, go to 
                <button onClick={() => setCurrentView('data-tables')} className="text-blue-600 font-bold hover:underline ml-1">{t('menu_datatables')}</button>.
            </p>
         </div>
      </div>
    </div>
  );

  // 2. Data Tables View
  const renderDataTables = () => (
    <>
      {/* Tab Switcher (Mobile Only) */}
      <div className="md:hidden flex space-x-2 mb-4">
        <button 
          onClick={() => setActiveTab('outstanding')}
          className={`flex-1 py-2 text-sm font-medium rounded-lg ${activeTab === 'outstanding' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
        >
          Outstanding
        </button>
        <button 
            onClick={() => setActiveTab('received')}
            className={`flex-1 py-2 text-sm font-medium rounded-lg ${activeTab === 'received' ? 'bg-emerald-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
        >
          Received
        </button>
      </div>

      {/* Split View (Desktop) / Tab View (Mobile) */}
      <div className="flex-1 flex flex-col md:flex-row gap-6 md:overflow-hidden min-h-0 h-auto md:h-full">
        
        {/* Left Panel: Outstanding */}
        <div className={`w-full flex-1 flex flex-col md:min-h-0 min-w-0 ${activeTab === 'outstanding' ? 'flex' : 'hidden md:flex'}`}>
          <DataGrid 
            title={t('total_outstanding')}
            data={reconciledItems}
            columns={outstandingGridColumns}
            rowStatusKey="calculated_status"
            colorScheme="blue"
            emptyMessage="No outstanding items. Paste data to begin."
            onRowClick={setSelectedItem}
            groupBy="calculated_status"
            subGroupBy="create_date"
          />
        </div>

        {/* Right Panel: Received */}
        <div className={`w-full flex-1 flex flex-col md:min-h-0 min-w-0 ${activeTab === 'received' ? 'flex' : 'hidden md:flex'}`}>
          <DataGrid 
            title={t('total_received')}
            data={receivedData}
            columns={receivedGridColumns}
            colorScheme="green"
            emptyMessage="No received items found."
            onRowClick={setSelectedItem}
            groupBy="status"
            subGroupBy="weight_date"
            
            // New Props for Bulk Selection & Download
            selectable={true}
            selectedIds={selectedIds}
            onToggleSelection={toggleSelection}
            onSelectAll={handleSelectAll}
            onBulkDownload={handleBulkDownload}
            downloadedIds={downloadedIds}
            isBulkDownloading={isBulkDownloading}
            bulkProgress={bulkProgress}
          />
        </div>
      </div>
    </>
  );

  const getPageTitle = () => {
    switch (currentView) {
      case 'dashboard': return t('menu_reconciliation');
      case 'data-tables': return t('menu_datatables');
      case 'shift-analysis': return t('menu_shiftanalysis');
      default: return 'incoming Coil -WH1';
    }
  };

  // --- Render Auth View if not logged in ---
  if (!currentUser) {
    return (
        <>
            <LoginScreen 
               inspectors={appSettings.inspectors || []} 
               onLogin={handleLogin}
               onOpenSettings={() => setIsSettingsModalOpen(true)}
            />
            
            {/* Allow accessing settings even when logged out (to add initial user) */}
            <SettingsModal 
                isOpen={isSettingsModalOpen}
                onClose={() => setIsSettingsModalOpen(false)}
                settings={appSettings}
                onSave={handleSaveSettings}
            />
        </>
    );
  }

  // --- Main App Render ---
  return (
    <div className="flex flex-col md:flex-row min-h-screen md:h-screen bg-slate-100 md:overflow-hidden relative">
      
      {/* Loading Overlay */}
      {isLoading && (
        <div className="fixed inset-0 bg-white/50 backdrop-blur-[2px] z-[60] flex items-center justify-center">
            <div className="bg-white p-4 rounded-xl shadow-lg border border-slate-100 flex items-center gap-3">
                <Loader2 size={24} className="text-blue-600 animate-spin" />
                <span className="text-slate-700 font-medium">Syncing Data...</span>
            </div>
        </div>
      )}

      {/* Hidden Container for Bulk PDF Generation */}
      {tempReportItem && (
        <div className="fixed top-0 left-[-9999px] z-[-1]" style={{ width: '210mm' }}>
             <div id="hidden-print-area">
                <InspectionReport data={tempReportItem} settings={appSettings} />
             </div>
        </div>
      )}

      {/* Sidebar */}
      <Sidebar 
        currentView={currentView} 
        onChangeView={setCurrentView} 
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Bar */}
        <header className="bg-white border-b border-slate-200 shadow-sm z-20 flex-shrink-0">
          <div className="max-w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <button 
                onClick={() => setIsSidebarOpen(true)}
                className="md:hidden p-2 -ml-2 text-slate-500 hover:text-slate-700"
              >
                <Menu size={24} />
              </button>
              <div className="bg-blue-600 p-1.5 rounded text-white hidden md:block">
                <Database size={20} />
              </div>
              <h1 className="text-xl font-bold text-slate-800 tracking-tight hidden sm:block">
                {getPageTitle()}
              </h1>
              {/* Mobile Title - Optimized: Remove text in parens and reduce size */}
              <h1 className="text-base font-bold text-slate-800 tracking-tight sm:hidden truncate max-w-[140px]" title={getPageTitle()}>
                {getPageTitle().split('(')[0].trim()}
              </h1>
              {!isSupabaseConfigured() && (
                  <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 bg-amber-50 text-amber-700 text-xs rounded border border-amber-200" title="Data is saved locally only. Configure Supabase for cloud sync.">
                      <CloudOff size={12} />
                      <span>Local Mode</span>
                  </div>
              )}
            </div>
            
            <div className="flex items-center space-x-2">
              <button 
                onClick={toggleLanguage}
                className="flex items-center space-x-1 p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors font-bold text-xs uppercase"
                title="Switch Language"
              >
                <Languages size={18} className="text-slate-400" />
                <span className="hidden sm:inline">{language}</span>
              </button>

              <button 
                onClick={() => fetchData()}
                className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                title="Refresh Data"
              >
                <RefreshCw size={18} />
              </button>

              <button 
                onClick={handleClearData}
                className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                title={t('clear_data')}
              >
                <Trash2 size={18} />
              </button>
              
              {/* Settings Button */}
              <button 
                onClick={() => setIsSettingsModalOpen(true)}
                className="p-2 text-slate-400 hover:text-slate-700 transition-colors"
                title="Settings"
              >
                <Settings size={18} />
              </button>

              <button 
                onClick={() => setIsPasteModalOpen(true)}
                className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg shadow-sm transition-all text-sm font-medium"
              >
                <Plus size={16} />
                <span className="hidden sm:inline">{t('paste_data')}</span>
                <span className="sm:inline">Add</span>
              </button>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 md:overflow-hidden flex flex-col p-4 sm:p-6 lg:p-8 max-w-[1920px] mx-auto w-full h-auto md:h-full">
          {currentView === 'dashboard' && renderDashboard()}
          {currentView === 'data-tables' && renderDataTables()}
          {currentView === 'shift-analysis' && <ShiftAnalysis data={receivedData} reconciledItems={reconciledItems} />}
        </main>
      </div>

      {/* --- Detail Modal --- */}
      {selectedItem && (
        <DetailModal 
          data={selectedItem} 
          title="Item Details" 
          onClose={() => setSelectedItem(null)} 
          settings={appSettings}
          onUpdateItem={handleUpdateItem}
          currentUser={currentUser}
        />
      )}
      
      {/* --- Settings Modal --- */}
      <SettingsModal 
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        settings={appSettings}
        onSave={handleSaveSettings}
      />

      {/* ... Paste Modal ... (No changes here) */}
      {isPasteModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100">
              <h2 className="text-xl font-bold text-slate-800">{t('paste_data')}</h2>
              <p className="text-sm text-slate-500 mt-1">
                Select the target table and paste your rows. The system will append to existing data.
              </p>
            </div>
            
            <div className="p-6 flex-1 flex flex-col gap-4">
              <div className="flex gap-4">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input 
                    type="radio" 
                    name="target" 
                    checked={activeTab === 'outstanding'} 
                    onChange={() => setActiveTab('outstanding')}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <span className="font-medium text-slate-700">{t('total_outstanding')}</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input 
                    type="radio" 
                    name="target" 
                    checked={activeTab === 'received'} 
                    onChange={() => setActiveTab('received')}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="font-medium text-slate-700">{t('total_received')}</span>
                </label>
              </div>

              <textarea 
                className="w-full flex-1 min-h-[300px] border border-slate-300 rounded-lg p-4 font-mono text-xs text-slate-900 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all shadow-inner placeholder-slate-400"
                placeholder={`Paste rows here...\nExample:\nStatus\tVendor\tAccount...`}
                value={pasteContent}
                onChange={(e) => setPasteContent(e.target.value)}
                autoFocus
                spellCheck={false}
              />
              
              <div className="text-xs text-amber-600 bg-amber-50 p-2 rounded border border-amber-200">
                ⚠️ Ensure columns match the schema exactly. First row is treated as data if it matches format.
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end gap-3 bg-slate-50 rounded-b-xl">
              <button 
                onClick={() => setIsPasteModalOpen(false)}
                className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handlePaste}
                disabled={!pasteContent}
                className="px-6 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-all"
              >
                {isLoading ? <Loader2 size={16} className="animate-spin"/> : 'Import Data'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- Clear Data Confirmation Modal --- */}
      {isClearModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden transform transition-all scale-100 animate-in zoom-in-95 duration-200">
            
            <div className="p-6 pb-2">
              <div className="flex items-center gap-3 mb-2 text-slate-700">
                <div className="bg-slate-100 p-2 rounded-full">
                  <Eraser size={24} />
                </div>
                <h3 className="text-lg font-bold">{t('clear_data')}</h3>
              </div>
              <p className="text-slate-500 text-sm mb-4">
                Select which dataset you would like to clear. This action cannot be undone.
              </p>
              
              <div className="space-y-3">
                 <button 
                    onClick={() => executeClearData('outstanding')}
                    className="w-full flex items-center justify-between p-3 rounded-lg border border-blue-100 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors"
                 >
                    <div className="flex items-center gap-2 font-medium text-sm">
                       <FileText size={16} /> Clear Outstanding Only
                    </div>
                    <span className="text-xs bg-white/50 px-2 py-0.5 rounded-full font-bold">{outstandingData.length}</span>
                 </button>

                 <button 
                    onClick={() => executeClearData('received')}
                    className="w-full flex items-center justify-between p-3 rounded-lg border border-emerald-100 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                 >
                    <div className="flex items-center gap-2 font-medium text-sm">
                       <FileText size={16} /> Clear Received Only
                    </div>
                    <span className="text-xs bg-white/50 px-2 py-0.5 rounded-full font-bold">{receivedData.length}</span>
                 </button>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
              <button 
                onClick={() => setIsClearModalOpen(false)}
                className="text-slate-500 font-medium hover:text-slate-700 text-sm"
              >
                Cancel
              </button>
              <button 
                onClick={() => executeClearData('all')}
                className="px-4 py-2 bg-rose-600 text-white font-medium rounded-lg hover:bg-rose-700 transition-colors text-sm shadow-sm flex items-center gap-2"
              >
                <Trash2 size={14} /> Clear All Data
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default App;