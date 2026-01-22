import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from 'recharts';
import { DashboardMetrics, OutstandingItem } from '../types';
import { formatWeight } from '../utils';
import { Scale, TrendingDown, CheckCircle, AlertTriangle, XCircle, ArrowRight } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { OutstandingBreakdown } from './OutstandingBreakdown';

interface DashboardProps {
  metrics: DashboardMetrics;
  items: OutstandingItem[];
}

// Updated Colors: Green (#10b981) and Red (#ef4444) only. Yellow removed.
const COLORS = ['#10b981', '#ef4444']; 

const MetricCard: React.FC<{ title: string; value: string; subValue?: React.ReactNode; icon: React.ReactNode; colorClass: string }> = ({ 
  title, value, subValue, icon, colorClass 
}) => (
  <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex items-start space-x-4 hover:shadow-md transition-shadow">
    <div className={`p-3 rounded-lg ${colorClass} bg-opacity-10`}>
      {icon}
    </div>
    <div>
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <h3 className="text-2xl font-bold text-slate-800">{value} <span className="text-xs font-normal text-slate-400">Ton</span></h3>
      {subValue && <div className="mt-1">{subValue}</div>}
    </div>
  </div>
);

export const Dashboard: React.FC<DashboardProps> = ({ metrics, items }) => {
  const { t } = useLanguage();
  
  // Logic Update: 
  // 1. "Green" = Received (Complete + Partial) -> Label: รับเข้าระบบแล้ว(C)
  // 2. "Red"   = Pending -> Label: รอรับเข้าระบบ(N)
  // 3. "Yellow" is removed completely as requested.
  
  const receivedCount = metrics.countComplete + metrics.countPartial;
  const pendingCount = metrics.countPending;

  const pieData = [
    { name: 'รับเข้าระบบแล้ว(C)', value: receivedCount },
    { name: 'รอรับเข้าระบบ(N)', value: pendingCount },
  ];

  const totalCoils = metrics.countComplete + metrics.countPartial + metrics.countPending;
  const incompleteCoils = metrics.countPending + metrics.countPartial;
  const receivedCoils = metrics.countComplete + metrics.countPartial;

  // Calculate Percentages
  const totalWeight = metrics.totalGR > 0 ? metrics.totalGR : 1;
  const receivedWeightPct = (metrics.totalActual / totalWeight) * 100;
  const remainingWeightPct = (metrics.weightRemaining / totalWeight) * 100;

  return (
    <div className="flex flex-col gap-6 mb-6">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Metrics Row */}
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-4">
          <MetricCard 
            title={t('total_outstanding')} 
            value={formatWeight(metrics.totalGR)} 
            subValue={
              <div>
                <div className="flex items-baseline gap-1 text-sm text-slate-500">
                  <span className="text-xl font-bold text-blue-600">{totalCoils}</span> {t('coils_total')}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                    100% {t('percent_total')}
                </div>
              </div>
            }
            icon={<Scale className="text-blue-600" size={24} />}
            colorClass="bg-blue-600"
          />
          <MetricCard 
            title={t('total_received')} 
            value={formatWeight(metrics.totalActual)} 
            subValue={
              <div>
                <div className="flex items-baseline gap-1 text-sm text-slate-500">
                    <span className="text-xl font-bold text-emerald-600">{receivedCoils}</span> {t('coils_received')}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                    {receivedWeightPct.toFixed(1)}% {t('fulfilled')}
                </div>
              </div>
            }
            icon={<ArrowRight className="text-emerald-600" size={24} />}
            colorClass="bg-emerald-600"
          />
          <MetricCard 
            title={t('weight_remaining')} 
            value={formatWeight(metrics.weightRemaining)} 
            subValue={
              <div>
                <div className="flex items-baseline gap-1 text-sm text-slate-500">
                  <span className="text-xl font-bold text-rose-600">{incompleteCoils}</span> {t('coils_incomplete')}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                    {remainingWeightPct.toFixed(1)}% {t('percent_remaining')}
                </div>
              </div>
            }
            icon={<TrendingDown className="text-rose-600" size={24} />}
            colorClass="bg-rose-600"
          />
        </div>

        {/* Mini Chart */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-between hidden lg:flex">
          <h4 className="text-sm font-semibold text-slate-700 mb-2">{t('status_distribution')}</h4>
          <div className="h-32 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={30}
                  outerRadius={50}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          
          {/* Updated Legend */}
          <div className="flex flex-col space-y-2 text-xs text-slate-600 mt-2 px-1">
              <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                      <span>รับเข้าระบบแล้ว(C)</span>
                  </div>
                  <span className="font-bold text-emerald-600">{receivedCount}</span>
              </div>
              <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-rose-500"></div>
                      <span>รอรับเข้าระบบ(N)</span>
                  </div>
                  <span className="font-bold text-rose-600">{pendingCount}</span>
              </div>
          </div>
        </div>
      </div>

      {/* New Breakdown Widget */}
      <OutstandingBreakdown items={items} />

    </div>
  );
};