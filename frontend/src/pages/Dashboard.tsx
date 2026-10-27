import { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  Scissors, 
  UserCheck, 
  MessageSquare, 
  Megaphone, 
  BarChart3, 
  Settings as SettingsIcon, 
  Bell, 
  Search, 
  LogOut,
  Plus,
  Menu,
  X,
  Sparkles,
  TrendingUp,
  Clock,
  ArrowUpRight,
  CalendarDays
} from 'lucide-react';
import Customers from './Customers';
import Appointments from './Appointments';
import Services from './Services';
import StaffPage from './Staff';
import AI from './AI';
import Analytics from './Analytics';
import Settings from './Settings';
import Marketing from './Marketing';
import { useAuth } from '../context/AuthContext';
import { appointmentApi, type Appointment } from '../api/appointments';
import { customerApi } from '../api/customers';
import { aiApi, type BusinessInsightsData, type RetentionData } from '../api/ai';

const Sidebar = ({ mobileOpen, onCloseMobile }: { mobileOpen?: boolean; onCloseMobile?: () => void }) => {
  const location = useLocation();
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Appointments', path: '/dashboard/appointments', icon: Calendar },
    { name: 'Customers', path: '/dashboard/customers', icon: Users },
    { name: 'Services', path: '/dashboard/services', icon: Scissors },
    { name: 'Staff', path: '/dashboard/staff', icon: UserCheck },
    { name: 'AI Assistant', path: '/dashboard/ai', icon: MessageSquare },
    { name: 'Marketing', path: '/dashboard/marketing', icon: Megaphone },
    { name: 'Analytics', path: '/dashboard/analytics', icon: BarChart3 },
    { name: 'Settings', path: '/dashboard/settings', icon: SettingsIcon },
  ];

  const sidebarContent = (
    <div className="w-68 bg-white/95 backdrop-blur-xl border-r border-slate-200/80 h-full flex flex-col shrink-0">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-pink-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <Sparkles size={20} />
          </div>
          <div>
            <h2 className="text-xl font-black tracking-tight bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 bg-clip-text text-transparent">
              BizMate AI
            </h2>
            <div className="flex items-center space-x-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <p className="text-[11px] font-semibold text-slate-500 truncate max-w-[130px]">
                {user?.name ? `${user.name}'s Salon` : 'Salon Operating System'}
              </p>
            </div>
          </div>
        </div>
        {onCloseMobile && (
          <button onClick={onCloseMobile} className="md:hidden p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors">
            <X size={18} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
          return (
            <Link
              key={item.name}
              to={item.path}
              onClick={onCloseMobile}
              className={`flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold transition-all duration-200 group ${
                isActive 
                  ? 'bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25 translate-x-1' 
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-indigo-900'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Icon size={18} className={isActive ? 'text-white' : 'text-slate-400 group-hover:text-indigo-600 transition-colors'} />
                <span>{item.name}</span>
              </div>
              {isActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-white shadow-xs"></span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-slate-100">
        <button
          onClick={handleLogout}
          className="w-full flex items-center space-x-3 px-4 py-3 rounded-2xl text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition-all text-xs font-bold group cursor-pointer"
        >
          <LogOut size={18} className="text-slate-400 group-hover:text-rose-500 transition-colors" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop static sidebar */}
      <div className="hidden md:flex shrink-0">
        {sidebarContent}
      </div>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={onCloseMobile} />
          <div className="relative z-10 h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};

const Header = ({ onToggleMobileMenu }: { onToggleMobileMenu?: () => void }) => {
  const { user } = useAuth();
  const initials = user?.name ? user.name.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase() : 'BM';

  return (
    <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/80 h-18 flex items-center justify-between px-6 sm:px-8 shrink-0 z-20">
      <div className="flex items-center space-x-3 flex-1 max-w-xl">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors shrink-0"
            aria-label="Toggle navigation menu"
          >
            <Menu size={20} />
          </button>
        )}
        <div className="flex-1 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Search appointments, clients, services..." 
            className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50/70 border border-slate-200/90 rounded-2xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all font-medium text-slate-800"
          />
        </div>
      </div>
      
      <div className="flex items-center space-x-4 ml-4">
        <button className="relative p-2.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100/80 rounded-2xl transition-colors cursor-pointer">
          <Bell size={20} />
          <span className="absolute top-2 right-2 w-2 h-2 bg-pink-500 rounded-full ring-2 ring-white animate-pulse"></span>
        </button>

        <div className="flex items-center space-x-3 pl-2 border-l border-slate-200">
          <div className="h-10 w-10 bg-gradient-to-tr from-indigo-600 to-pink-500 text-white font-black rounded-2xl flex items-center justify-center text-xs shadow-md shadow-indigo-500/20">
            {initials}
          </div>
          <div className="hidden lg:block text-left">
            <div className="text-xs font-bold text-slate-900 leading-tight">{user?.name || 'Salon Manager'}</div>
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Owner</div>
          </div>
        </div>
      </div>
    </header>
  );
};

const Overview = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [customerCount, setCustomerCount] = useState(0);
  const [retentionData, setRetentionData] = useState<RetentionData | null>(null);
  const [insights, setInsights] = useState<BusinessInsightsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOverviewData = async () => {
      try {
        setLoading(true);
        const [appts, custs, ret, ins] = await Promise.all([
          appointmentApi.getAppointments(),
          customerApi.getCustomers(),
          aiApi.getRetentionCustomers(30),
          aiApi.getBusinessInsights()
        ]);
        setAppointments(appts);
        setCustomerCount(custs.length);
        setRetentionData(ret);
        setInsights(ins);
      } catch (err) {
        console.error('Failed to load overview data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchOverviewData();
  }, []);

  const formatDateKey = (d: Date): string => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const todayStr = formatDateKey(new Date());
  const todayAppts = appointments.filter(a => formatDateKey(new Date(a.date)) === todayStr);
  const todayRevenue = todayAppts
    .filter(a => a.status === 'Completed')
    .reduce((sum, a) => sum + (a.price || 0), 0);

  const formatTime12h = (time24: string): string => {
    if (!time24) return '';
    const [hStr, mStr] = time24.split(':');
    let h = parseInt(hStr, 10);
    const m = mStr || '00';
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  };

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Dashboard Overview</h1>
          <p className="text-sm font-medium text-slate-500 mt-1">Real-time salon velocity, financial metrics, and daily bookings.</p>
        </div>
        <Link
          to="/dashboard/appointments"
          className="inline-flex items-center space-x-2 px-5 py-3 bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 text-white text-xs font-bold rounded-2xl hover:shadow-lg hover:shadow-indigo-500/30 hover:-translate-y-0.5 active:translate-y-0 transition-all self-start sm:self-auto shadow-md"
        >
          <Plus size={16} />
          <span>New Appointment</span>
        </Link>
      </div>

      {/* AI Retention Opportunity Banner */}
      {retentionData && retentionData.totalInactive > 0 && (
        <div className="relative overflow-hidden bg-gradient-to-r from-slate-950 via-indigo-950 to-purple-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-indigo-950/20 border border-indigo-500/30 flex flex-col md:flex-row md:items-center justify-between gap-6 animate-fadeIn">
          {/* Ambient Glow in Banner */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-pink-500/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="space-y-2 relative z-10">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <Sparkles size={14} className="text-amber-400 animate-spin" style={{ animationDuration: '6s' }} />
              <span>AI Retention Engine</span>
            </div>
            <h3 className="text-xl font-bold text-white tracking-tight">
              {retentionData.totalInactive} client(s) haven't visited your salon in 30+ days
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl font-medium leading-relaxed">
              {insights?.stats.mostBookedService ? `Your top-performing service is ${insights.stats.mostBookedService}. ` : ''}
              Recover lapsed clients with high-converting AI personalized re-engagement offers.
            </p>
          </div>
          <Link
            to="/dashboard/ai"
            className="px-6 py-3 bg-white text-slate-950 hover:bg-slate-100 rounded-2xl text-xs font-bold transition-all shadow-lg hover:shadow-xl self-start md:self-auto shrink-0 relative z-10 hover:-translate-y-0.5 active:translate-y-0"
          >
            Launch AI Re-engagement →
          </Link>
        </div>
      )}

      {/* Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Card 1: Today's Appointments */}
        <div className="glass-card bg-white/90 p-6 rounded-3xl border border-slate-200/80 shadow-sm hover:border-indigo-300 transition-all duration-300">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Today's Schedule</span>
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <CalendarDays size={20} />
            </div>
          </div>
          <div className="flex items-baseline space-x-3">
            <span className="text-3xl font-black text-slate-900 tracking-tight">{loading ? '...' : todayAppts.length}</span>
            <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200/50">
              Live Today
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-2 font-medium">Scheduled bookings</p>
        </div>

        {/* Card 2: Today's Revenue */}
        <div className="glass-card bg-white/90 p-6 rounded-3xl border border-slate-200/80 shadow-sm hover:border-emerald-300 transition-all duration-300">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Estimated Revenue</span>
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp size={20} />
            </div>
          </div>
          <div className="flex items-baseline space-x-3">
            <span className="text-3xl font-black text-slate-900 tracking-tight">₹{loading ? '...' : todayRevenue.toLocaleString('en-IN')}</span>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/50">
              Completed
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-2 font-medium">From fulfilled appointments</p>
        </div>

        {/* Card 3: Total Clients */}
        <div className="glass-card bg-white/90 p-6 rounded-3xl border border-slate-200/80 shadow-sm hover:border-cyan-300 transition-all duration-300">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Clients</span>
            <div className="w-10 h-10 rounded-2xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
              <Users size={20} />
            </div>
          </div>
          <div className="flex items-baseline space-x-3">
            <span className="text-3xl font-black text-slate-900 tracking-tight">{loading ? '...' : customerCount}</span>
            <span className="text-[11px] font-bold text-cyan-700 bg-cyan-50 px-2.5 py-0.5 rounded-full border border-cyan-200/50">
              Profiles
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-2 font-medium">Registered client base</p>
        </div>

        {/* Card 4: Total Bookings */}
        <div className="glass-card bg-white/90 p-6 rounded-3xl border border-slate-200/80 shadow-sm hover:border-violet-300 transition-all duration-300">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Bookings</span>
            <div className="w-10 h-10 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center">
              <Sparkles size={20} />
            </div>
          </div>
          <div className="flex items-baseline space-x-3">
            <span className="text-3xl font-black text-slate-900 tracking-tight">{loading ? '...' : appointments.length}</span>
            <span className="text-[11px] font-bold text-violet-700 bg-violet-50 px-2.5 py-0.5 rounded-full border border-violet-200/50">
              All-Time
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-2 font-medium">Historical records</p>
        </div>
      </div>
      
      {/* Today's Appointments Table Card */}
      <div className="bg-white/95 backdrop-blur-md border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Today's Schedule</h2>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              Live salon bookings for {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
            </p>
          </div>
          <Link 
            to="/dashboard/appointments" 
            className="inline-flex items-center space-x-1.5 px-4 py-2 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-xl hover:bg-indigo-100 transition-colors self-start sm:self-auto"
          >
            <span>Full Calendar</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          {todayAppts.length === 0 ? (
            <div className="p-16 text-center text-slate-500 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Calendar size={24} />
              </div>
              <p className="text-base font-bold text-slate-800">No appointments scheduled for today</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                You can book an appointment now or load sample demo data from Settings to explore analytics and charts.
              </p>
            </div>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-slate-50/70 border-b border-slate-100">
                <tr>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Time</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Customer</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Service</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Staff</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {todayAppts.map((appt) => {
                  const cust = typeof appt.customerId === 'object' ? appt.customerId : null;
                  const srv = typeof appt.serviceId === 'object' ? appt.serviceId : null;
                  const stf = typeof appt.staffId === 'object' ? appt.staffId : null;
                  return (
                    <tr key={appt._id} className="hover:bg-indigo-50/30 transition-colors">
                      <td className="px-6 py-4 text-xs font-bold text-slate-900 flex items-center space-x-2">
                        <Clock size={14} className="text-indigo-500" />
                        <span>{formatTime12h(appt.startTime)}</span>
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-slate-900">{cust?.name || 'Customer'}</td>
                      <td className="px-6 py-4 text-xs text-slate-600 font-medium">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                          {srv?.name || 'Service'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600 font-medium">{stf?.name || 'Staff'}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center space-x-1.5 px-3 py-1 text-xs font-bold rounded-full ${
                          appt.status === 'Confirmed' ? 'bg-blue-50 text-blue-700 border border-blue-200/60' :
                          appt.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60' :
                          appt.status === 'Cancelled' ? 'bg-rose-50 text-rose-700 border border-rose-200/60' :
                          'bg-amber-50 text-amber-700 border border-amber-200/60'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            appt.status === 'Confirmed' ? 'bg-blue-500' :
                            appt.status === 'Completed' ? 'bg-emerald-500' :
                            appt.status === 'Cancelled' ? 'bg-rose-500' :
                            'bg-amber-500'
                          }`}></span>
                          <span>{appt.status}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex h-screen bg-slate-50/70 overflow-hidden font-sans">
      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)} />
        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route index element={<Overview />} />
            <Route path="customers" element={<Customers />} />
            <Route path="appointments" element={<Appointments />} />
            <Route path="services" element={<Services />} />
            <Route path="staff" element={<StaffPage />} />
            <Route path="ai" element={<AI />} />
            <Route path="marketing" element={<Marketing />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
