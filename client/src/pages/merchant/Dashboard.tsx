import { Sidebar } from "@/components/Sidebar";
import { BottomNav } from "@/components/BottomNav";
import { StatCard } from "@/components/StatCard";
import { useAuth } from "@/hooks/use-auth";
import { useLanguage } from "@/contexts/LanguageContext";
import { DollarSign, ShoppingBag, CreditCard, TrendingUp } from "lucide-react";
import { useSales } from "@/hooks/use-sales";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const data = [
  { name: 'Mon', sales: 4000 },
  { name: 'Tue', sales: 3000 },
  { name: 'Wed', sales: 2000 },
  { name: 'Thu', sales: 2780 },
  { name: 'Fri', sales: 1890 },
  { name: 'Sat', sales: 2390 },
  { name: 'Sun', sales: 3490 },
];

export default function MerchantDashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { data: sales, isLoading } = useSales();

  const totalSales = sales?.length || 0;
  const totalRevenue = sales?.reduce((acc: number, curr: any) => acc + Number(curr.total), 0) || 0;
  
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar role="merchant" />
      
      <main className="flex-1 md:ml-64 p-4 md:p-8 pb-20 md:pb-8 overflow-y-auto">
        <header className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">{t("dashboard")}</h1>
            <p className="text-muted-foreground">{t("welcome_back")}, {user?.firstName || 'Merchant'}</p>
          </div>
          <div className="flex gap-4">
            <span className="px-4 py-2 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded-lg text-sm font-medium flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-600 animate-pulse"></div>
              {t("system_online")}
            </span>
          </div>
        </header>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard 
            title={t("total_revenue")} 
            value={`ETB ${totalRevenue.toLocaleString()}`} 
            trend="+12.5%" 
            trendUp={true}
            icon={<DollarSign className="w-6 h-6" />}
          />
          <StatCard 
            title={t("total_transactions")} 
            value={totalSales.toString()} 
            trend="+8.2%" 
            trendUp={true}
            icon={<ShoppingBag className="w-6 h-6" />}
          />
          <StatCard 
            title={t("subtotal")} 
            value={`ETB ${totalSales ? Math.round(totalRevenue / totalSales).toLocaleString() : 0}`} 
            trend="-2.4%" 
            trendUp={false}
            icon={<CreditCard className="w-6 h-6" />}
          />
          <StatCard 
            title={t("vat")} 
            value={`ETB ${(totalRevenue * 0.15).toLocaleString()}`} 
            trend="+12.5%" 
            trendUp={true}
            icon={<TrendingUp className="w-6 h-6" />}
          />
        </div>

        {/* Charts & Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Chart */}
          <div className="lg:col-span-2 bg-card rounded-2xl border border-border p-6 shadow-sm">
            <h3 className="text-lg font-bold font-display mb-6">{t("weekly_sales_overview")}</h3>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: 'var(--muted-foreground)'}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: 'var(--muted-foreground)'}} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="sales" 
                    stroke="var(--primary)" 
                    strokeWidth={3} 
                    dot={{ fill: 'var(--primary)', strokeWidth: 2 }}
                    activeDot={{ r: 8 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Transactions List */}
          <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
            <h3 className="text-lg font-bold font-display mb-6">{t("recent_transactions")}</h3>
            <div className="space-y-4">
              {isLoading ? (
                <div className="flex justify-center p-4">
                  <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full"></div>
                </div>
              ) : sales?.slice(0, 5).map((sale: any, i: number) => (
                <div key={i} className="flex items-center justify-between p-3 hover:bg-secondary/50 rounded-xl transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium font-display">{sale.receiptNo || `RCP-${i}`}</p>
                      <p className="text-xs text-muted-foreground">Today, 2:30 PM</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">ETB {Number(sale.total).toLocaleString()}</p>
                    <p className="text-xs text-green-600 font-medium">{sale.status}</p>
                  </div>
                </div>
              ))}
              
              {(!sales || sales.length === 0) && (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  {t("no_transactions")}
                </div>
              )}
            </div>
            
            <button className="w-full mt-6 py-2 text-sm font-medium text-primary hover:bg-primary/5 rounded-lg transition-colors">
              {t("view_all_transactions")}
            </button>
          </div>
        </div>
      </main>
      
      <BottomNav role="merchant" />
    </div>
  );
}
