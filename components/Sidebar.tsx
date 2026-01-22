import React from 'react';
import { LayoutDashboard, Clock, Menu, X, TableProperties, LogOut, User } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { Inspector } from '../types';

interface SidebarProps {
  currentView: 'dashboard' | 'shift-analysis' | 'data-tables';
  onChangeView: (view: 'dashboard' | 'shift-analysis' | 'data-tables') => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  currentUser?: Inspector | null;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView, isOpen, setIsOpen, currentUser, onLogout }) => {
  const { t } = useLanguage();

  const menuItems = [
    { id: 'dashboard', label: t('menu_reconciliation'), icon: <LayoutDashboard size={20} /> },
    { id: 'data-tables', label: t('menu_datatables'), icon: <TableProperties size={20} /> },
    { id: 'shift-analysis', label: t('menu_shiftanalysis'), icon: <Clock size={20} /> },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <div className={`
        fixed md:static inset-y-0 left-0 z-40
        w-64 bg-slate-900 text-slate-300 flex flex-col
        transform transition-transform duration-200 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        {/* Logo Area */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-slate-800">
          <span className="text-white font-bold text-lg tracking-wide">incoming Coil -WH1</span>
          <button onClick={() => setIsOpen(false)} className="md:hidden text-slate-400">
            <X size={24} />
          </button>
        </div>

        {/* Menu Items */}
        <div className="flex-1 py-6 px-3 space-y-1">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                onChangeView(item.id as any);
                setIsOpen(false);
              }}
              className={`
                w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors
                ${currentView === item.id 
                  ? 'bg-blue-600 text-white shadow-md' 
                  : 'hover:bg-slate-800 hover:text-white'}
              `}
            >
              {item.icon}
              <span className="font-medium">{item.label}</span>
            </button>
          ))}
        </div>
        
        {/* User Info & Logout */}
        {currentUser && (
            <div className="p-4 border-t border-slate-800 bg-slate-900/50">
                <div className="flex items-center gap-3 mb-3">
                    <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-slate-300">
                        <User size={16} />
                    </div>
                    <div className="flex-1 overflow-hidden">
                        <p className="text-sm font-medium text-white truncate">{currentUser.name}</p>
                        <p className="text-[10px] text-slate-500">Inspector</p>
                    </div>
                </div>
                <button 
                  onClick={onLogout}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-slate-800 rounded-lg transition-colors"
                >
                    <LogOut size={14} />
                    Sign Out
                </button>
            </div>
        )}

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 text-xs text-slate-500 text-center">
          v1.1.0 Desktop-First by Warehouse1
        </div>
      </div>
    </>
  );
};