import React, { useState, useEffect } from 'react';
import { X, Save, Settings, Plus, Trash2, UserPlus, Upload, Image, Lock, ShieldCheck, KeyRound, AlertCircle } from 'lucide-react';
import { AppSettings, Inspector } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { v4 as uuidv4 } from 'uuid';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSave: (newSettings: AppSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onSave }) => {
  const { t } = useLanguage();
  const [formData, setFormData] = useState<AppSettings>(settings);
  const [newGrade, setNewGrade] = useState('');
  const [newTis, setNewTis] = useState('');
  
  // Inspector State
  const [newInspectorName, setNewInspectorName] = useState('');
  const [newInspectorPassword, setNewInspectorPassword] = useState('');
  const [newSignatureImage, setNewSignatureImage] = useState<string>('');

  // Lock Screen State
  const [isLocked, setIsLocked] = useState(true);
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [lockError, setLockError] = useState('');

  // Sync state when settings prop changes (or modal opens)
  useEffect(() => {
    setFormData(settings);
    // Whenever modal opens, lock it again
    if (isOpen) {
        setIsLocked(true);
        setAdminPasswordInput('');
        setLockError('');
    }
  }, [settings, isOpen]);

  if (!isOpen) return null;

  // --- Auth Handler ---
  const handleUnlock = (e: React.FormEvent) => {
      e.preventDefault();
      // Default password is 'admin' if undefined
      const currentAdminPass = settings.adminPassword || 'admin';
      
      if (adminPasswordInput === currentAdminPass) {
          setIsLocked(false);
          setLockError('');
      } else {
          setLockError(t('admin_wrong_password'));
      }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  // --- TIS Mappings Handlers ---
  const handleAddTis = () => {
    if (newGrade.trim() && newTis.trim()) {
      setFormData(prev => ({
        ...prev,
        tisMappings: {
          ...prev.tisMappings,
          [newGrade.trim()]: newTis.trim()
        }
      }));
      setNewGrade('');
      setNewTis('');
    }
  };

  const handleRemoveTis = (grade: string) => {
    setFormData(prev => {
      const next = { ...prev.tisMappings };
      delete next[grade];
      return { ...prev, tisMappings: next };
    });
  };

  // --- Inspector Handlers ---
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewSignatureImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // --- Header Image Handler ---
  const handleHeaderImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, headerLogoImage: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddInspector = () => {
    if (newInspectorName.trim() && newSignatureImage) {
      const newInspector: Inspector = {
        id: uuidv4(),
        name: newInspectorName.trim(),
        signatureImage: newSignatureImage,
        password: newInspectorPassword.trim() || undefined
      };
      
      setFormData(prev => ({
        ...prev,
        inspectors: [...(prev.inspectors || []), newInspector]
      }));

      // Reset fields
      setNewInspectorName('');
      setNewInspectorPassword('');
      setNewSignatureImage('');
    }
  };

  const handleRemoveInspector = (id: string) => {
    setFormData(prev => ({
      ...prev,
      inspectors: prev.inspectors?.filter(i => i.id !== id) || []
    }));
  };

  // --- LOCK SCREEN RENDER ---
  if (isLocked) {
      return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden p-8 text-center">
                <div className="mx-auto w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                    <ShieldCheck size={32} className="text-slate-400" />
                </div>
                <h2 className="text-xl font-bold text-slate-800 mb-2">{t('admin_lock_title')}</h2>
                <p className="text-sm text-slate-500 mb-6">{t('admin_lock_desc')}</p>
                
                <form onSubmit={handleUnlock} className="space-y-4">
                    <div className="relative">
                        <input 
                            type="password"
                            value={adminPasswordInput}
                            onChange={(e) => setAdminPasswordInput(e.target.value)}
                            className="w-full border border-slate-300 rounded-lg px-4 py-3 pl-10 focus:ring-2 focus:ring-blue-500 outline-none text-center tracking-widest"
                            placeholder="••••••"
                            autoFocus
                        />
                         <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                            <Lock size={18} />
                        </div>
                    </div>
                    
                    {lockError && (
                        <div className="flex items-center justify-center gap-1.5 text-xs text-red-600 font-medium animate-in slide-in-from-top-1">
                            <AlertCircle size={14} />
                            {lockError}
                        </div>
                    )}

                    <div className="flex gap-3">
                        <button 
                            type="button" 
                            onClick={onClose}
                            className="flex-1 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-lg transition-colors"
                        >
                            Cancel
                        </button>
                        <button 
                            type="submit"
                            className="flex-1 py-2.5 bg-slate-900 text-white font-bold rounded-lg hover:bg-slate-800 transition-colors shadow-lg"
                        >
                            {t('admin_unlock')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
      );
  }

  // --- MAIN SETTINGS RENDER ---
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl flex flex-col overflow-hidden max-h-[85vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50 flex-shrink-0">
          <div className="flex items-center gap-2 text-slate-800">
             <div className="bg-slate-200 p-1.5 rounded-lg">
                <Settings size={20} className="text-slate-600" />
             </div>
             <div>
                <h2 className="text-lg font-bold">Report Settings</h2>
                <p className="text-xs text-slate-500">Configure global report parameters</p>
             </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400 hover:text-slate-700"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-6 space-y-8 flex-1 custom-scrollbar">
           
           {/* General Settings */}
           <div className="space-y-4">
               <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider border-b border-slate-100 pb-2">General Info</h3>
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                      <label className="block text-sm font-semibold text-slate-700">ISO Document No.</label>
                      <input 
                        type="text" 
                        value={formData.isoDocumentNumber}
                        onChange={(e) => setFormData({...formData, isoDocumentNumber: e.target.value})}
                        className="w-full bg-white text-slate-900 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none placeholder-slate-400"
                        placeholder="e.g. W-FM-QA-33 R07"
                      />
                  </div>

                  <div className="space-y-1">
                      <label className="block text-sm font-semibold text-slate-700">Inspection Method ID</label>
                      <input 
                        type="text" 
                        value={formData.inspectionMethod}
                        onChange={(e) => setFormData({...formData, inspectionMethod: e.target.value})}
                        className="w-full bg-white text-slate-900 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none placeholder-slate-400"
                        placeholder="e.g. W-WI-QA-01"
                      />
                  </div>
               </div>
               
               <div className="space-y-1">
                  <label className="block text-sm font-semibold text-slate-700">Effective Date / Footer Text</label>
                  <input 
                    type="text" 
                    value={formData.effectiveDateText || ''}
                    onChange={(e) => setFormData({...formData, effectiveDateText: e.target.value})}
                    className="w-full bg-white text-slate-900 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none placeholder-slate-400"
                    placeholder="e.g. ประกาศใช้ ณ วันที่ 20/01/2026"
                  />
               </div>
               
               {/* Header Image Upload */}
               <div className="space-y-1">
                  <label className="block text-sm font-semibold text-slate-700">Header Image (Logo & Company Name)</label>
                  <div className="flex items-center gap-4">
                      {formData.headerLogoImage && (
                          <div className="p-1 border border-slate-200 rounded bg-slate-50">
                              <img src={formData.headerLogoImage} alt="Header Preview" className="h-12 object-contain" />
                          </div>
                      )}
                      <label className="cursor-pointer flex items-center gap-2 px-3 py-2 border border-slate-300 bg-white rounded text-sm text-slate-600 hover:bg-slate-50 transition-colors">
                          <Image size={16} />
                          <span>{formData.headerLogoImage ? 'Change Image' : 'Upload Image'}</span>
                          <input type="file" accept="image/*" onChange={handleHeaderImageUpload} className="hidden" />
                      </label>
                      {formData.headerLogoImage && (
                          <button 
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, headerLogoImage: '' }))}
                            className="text-red-500 hover:text-red-700 p-2"
                            title="Remove Image"
                          >
                             <Trash2 size={16} />
                          </button>
                      )}
                  </div>
                  <p className="text-[10px] text-slate-400">Replaces the default text header on the report with your uploaded image.</p>
               </div>

               {/* Admin Password Change */}
               <div className="space-y-1 border-t border-dashed border-slate-200 pt-3 mt-2">
                   <label className="block text-sm font-semibold text-slate-700 flex items-center gap-2">
                       <KeyRound size={16} className="text-amber-500" />
                       {t('admin_change_password')}
                   </label>
                   <input 
                     type="text" 
                     value={formData.adminPassword || ''}
                     onChange={(e) => setFormData({...formData, adminPassword: e.target.value})}
                     className="w-full bg-slate-50 text-slate-900 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 outline-none placeholder-slate-400 font-mono tracking-wide"
                     placeholder={t('admin_new_password')}
                   />
                   <p className="text-[10px] text-slate-500">Note: Default password is 'admin' if cleared.</p>
               </div>
           </div>

            {/* Inspector Management */}
            <div className="space-y-4">
               <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider border-b border-slate-100 pb-2 flex items-center gap-2">
                 Inspector Management (ผู้ตรวจสอบ)
               </h3>
               <p className="text-xs text-slate-500">Manage inspectors and their digital signatures for reports.</p>

               <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                      <div className="sm:col-span-4">
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Inspector Name</label>
                          <input 
                             type="text"
                             value={newInspectorName}
                             onChange={(e) => setNewInspectorName(e.target.value)}
                             placeholder="e.g. John Doe"
                             className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                      </div>
                      <div className="sm:col-span-3">
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Password (Optional)</label>
                          <div className="relative">
                            <input 
                                type="password"
                                value={newInspectorPassword}
                                onChange={(e) => setNewInspectorPassword(e.target.value)}
                                placeholder="******"
                                className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none pl-8"
                            />
                            <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400">
                                <Lock size={14} />
                            </div>
                          </div>
                      </div>
                      <div className="sm:col-span-3">
                           <label className="block text-xs font-semibold text-slate-600 mb-1">Signature Image</label>
                           <div className="flex items-center gap-2">
                              <label className="cursor-pointer flex items-center gap-2 px-3 py-2 border border-slate-300 bg-white rounded text-sm text-slate-600 hover:bg-slate-50 transition-colors w-full overflow-hidden">
                                  <Upload size={16} className="flex-shrink-0" />
                                  <span className="truncate text-xs">{newSignatureImage ? 'Selected' : 'Upload'}</span>
                                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                              </label>
                           </div>
                      </div>
                      <div className="sm:col-span-2">
                        <button 
                            type="button"
                            onClick={handleAddInspector}
                            disabled={!newInspectorName || !newSignatureImage}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2 font-medium w-full justify-center"
                        >
                            <UserPlus size={18} /> Add
                        </button>
                      </div>
                  </div>
                  
                  {/* Image Preview */}
                  {newSignatureImage && (
                    <div className="mt-3 p-2 border border-slate-200 rounded bg-white inline-block">
                        <p className="text-[10px] text-slate-400 mb-1">Signature Preview:</p>
                        <img src={newSignatureImage} alt="Signature Preview" className="h-10 object-contain" />
                    </div>
                  )}
               </div>

               {/* Inspector List */}
               <div className="border border-slate-200 rounded-lg overflow-hidden">
                   <table className="w-full text-sm text-left">
                       <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                           <tr>
                               <th className="px-4 py-2">Name</th>
                               <th className="px-4 py-2">Password</th>
                               <th className="px-4 py-2">Signature</th>
                               <th className="px-4 py-2 w-10"></th>
                           </tr>
                       </thead>
                       <tbody className="divide-y divide-slate-100">
                           {formData.inspectors && formData.inspectors.length > 0 ? (
                               formData.inspectors.map((inspector) => (
                                   <tr key={inspector.id} className="group hover:bg-slate-50">
                                       <td className="px-4 py-2 font-medium text-slate-700">{inspector.name}</td>
                                       <td className="px-4 py-2 font-mono text-slate-400 text-xs">
                                           {inspector.password ? '••••••' : <span className="text-slate-300 italic">No Password</span>}
                                       </td>
                                       <td className="px-4 py-2">
                                           <img src={inspector.signatureImage} alt={inspector.name} className="h-8 object-contain" />
                                       </td>
                                       <td className="px-4 py-2 text-right">
                                           <button 
                                             type="button" 
                                             onClick={() => handleRemoveInspector(inspector.id)}
                                             className="text-slate-400 hover:text-red-500 transition-colors"
                                           >
                                               <Trash2 size={16} />
                                           </button>
                                       </td>
                                   </tr>
                               ))
                           ) : (
                               <tr>
                                   <td colSpan={4} className="px-4 py-6 text-center text-xs text-slate-400 italic">No inspectors added yet</td>
                               </tr>
                           )}
                       </tbody>
                   </table>
               </div>
            </div>

           {/* TIS Mappings Section */}
           <div className="space-y-4 pt-2">
               <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider border-b border-slate-100 pb-2">TIS Standard Mappings (มอก.)</h3>
               
               {/* Add New */}
               <div className="flex gap-2 items-end">
                   <div className="flex-1">
                       <label className="block text-xs font-semibold text-slate-600 mb-1">Grade</label>
                       <input 
                         type="text"
                         value={newGrade}
                         onChange={(e) => setNewGrade(e.target.value)} 
                         placeholder="e.g. SS400"
                         className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm"
                       />
                   </div>
                   <div className="flex-1">
                       <label className="block text-xs font-semibold text-slate-600 mb-1">TIS No. (มอก.)</label>
                       <input 
                         type="text"
                         value={newTis}
                         onChange={(e) => setNewTis(e.target.value)} 
                         placeholder="e.g. 1479-2558"
                         className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm"
                       />
                   </div>
                   <button 
                     type="button"
                     onClick={handleAddTis}
                     disabled={!newGrade || !newTis}
                     className="px-3 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 h-[34px]"
                   >
                     <Plus size={16} />
                   </button>
               </div>

               {/* List */}
               <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                   <table className="w-full text-sm text-left">
                       <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                           <tr>
                               <th className="px-3 py-2">Grade</th>
                               <th className="px-3 py-2">TIS No. (มอก.)</th>
                               <th className="px-3 py-2 w-10"></th>
                           </tr>
                       </thead>
                       <tbody className="divide-y divide-slate-100">
                           {formData.tisMappings && Object.entries(formData.tisMappings).length > 0 ? (
                               Object.entries(formData.tisMappings).map(([grade, tis]) => (
                                   <tr key={grade} className="group hover:bg-white">
                                       <td className="px-3 py-2 font-medium text-slate-700">{grade}</td>
                                       <td className="px-3 py-2 font-mono text-slate-600">{tis}</td>
                                       <td className="px-3 py-2 text-right">
                                           <button 
                                             type="button" 
                                             onClick={() => handleRemoveTis(grade)}
                                             className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                           >
                                               <Trash2 size={16} />
                                           </button>
                                       </td>
                                   </tr>
                               ))
                           ) : (
                               <tr>
                                   <td colSpan={3} className="px-3 py-4 text-center text-xs text-slate-400 italic">No mappings defined</td>
                               </tr>
                           )}
                       </tbody>
                   </table>
               </div>
           </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex gap-3 flex-shrink-0">
          <button 
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 border border-slate-200 text-slate-600 font-medium rounded-lg hover:bg-slate-100 transition-colors"
          >
            Cancel
          </button>
          <button 
            type="button"
            onClick={handleSubmit}
            className="flex-1 py-2.5 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors shadow-sm flex items-center justify-center gap-2"
          >
            <Save size={18} />
            Save Changes
          </button>
       </div>

      </div>
    </div>
  );
};