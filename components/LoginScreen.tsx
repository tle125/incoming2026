import React, { useState } from 'react';
import { Inspector } from '../types';
import { UserCircle, Settings, LogIn, ChevronDown, Lock, AlertCircle } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface LoginScreenProps {
  inspectors: Inspector[];
  onLogin: (inspector: Inspector) => void;
  onOpenSettings: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ inspectors, onLogin, onOpenSettings }) => {
  const { t } = useLanguage();
  const [selectedId, setSelectedId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const user = inspectors.find(i => i.id === selectedId);
    
    if (user) {
        // Password Check logic
        // If user has a password set, check it.
        // If user has NO password set in data (legacy), allow login (or handle as needed).
        if (user.password && user.password !== password) {
            setError(t('login_error_password'));
            return;
        }
        
        onLogin(user);
    }
  };

  const handleUserChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      setSelectedId(e.target.value);
      setPassword(''); // Reset password when switching user
      setError('');
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden border border-slate-200">
        <div className="bg-slate-900 p-8 text-center">
          <div className="w-20 h-20 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm border border-white/20">
             <UserCircle size={48} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">{t('login_welcome')}</h1>
          <p className="text-slate-400 text-sm mt-1">Coil receives incoming WH1</p>
        </div>
        
        <div className="p-8">
          <form onSubmit={handleLogin} className="space-y-6">
            
            {/* User Select */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">{t('login_select_user')}</label>
              <div className="relative">
                <select 
                  value={selectedId}
                  onChange={handleUserChange}
                  className="w-full border border-slate-300 rounded-lg p-3 pr-10 appearance-none focus:ring-2 focus:ring-blue-500 outline-none bg-white text-slate-700 font-medium"
                >
                  <option value="">-- Choose Account --</option>
                  {inspectors.map(i => (
                    <option key={i.id} value={i.id}>{i.name}</option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400">
                  <ChevronDown size={16} />
                </div>
              </div>
            </div>

            {/* Password Input */}
            <div>
               <label className="block text-sm font-bold text-slate-700 mb-2">{t('login_password')}</label>
               <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                     <Lock size={18} />
                  </div>
                  <input 
                    type="password"
                    value={password}
                    onChange={(e) => {
                        setPassword(e.target.value);
                        setError('');
                    }}
                    placeholder="••••••"
                    className={`w-full border rounded-lg p-3 pl-10 focus:ring-2 outline-none transition-colors ${error ? 'border-red-300 focus:ring-red-200 bg-red-50' : 'border-slate-300 focus:ring-blue-500 bg-white'}`}
                  />
               </div>
               {error && (
                   <div className="flex items-center gap-1.5 mt-2 text-xs text-red-600 font-medium animate-in slide-in-from-top-1">
                       <AlertCircle size={14} />
                       {error}
                   </div>
               )}
            </div>

            <button 
              type="submit" 
              disabled={!selectedId}
              className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-md mt-2"
            >
              <LogIn size={20} /> {t('login_btn')}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
             <p className="text-xs text-slate-400 mb-2">First time here or need to add a user?</p>
             <button 
               onClick={onOpenSettings}
               className="text-slate-500 hover:text-blue-600 text-sm font-medium flex items-center justify-center gap-2 mx-auto transition-colors"
             >
               <Settings size={16} /> {t('login_configure')}
             </button>
          </div>
        </div>
      </div>
    </div>
  );
};