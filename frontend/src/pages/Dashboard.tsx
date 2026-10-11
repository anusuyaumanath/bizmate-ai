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
  X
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
    <div className="w-64 bg-white border-r border-gray-200 h-full flex flex-col shrink-0">
      <div className="p-6 border-b border-gray-200 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-primary">BizMate AI</h2>
          <p className="text-xs text-gray-500 mt-1 font-medium">{user?.name ? `${user.name}'s Salon` : 'Salon Management'}</p>
        </div>
        {onCloseMobile && (
          <button onClick={onCloseMobile} className="md:hidden p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-colors">
            <X size={18} />
          </button>
        )}
      </div>
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
          return (
            <Link
              key={item.name}
              to={item.path}
              onClick={onCloseMobile}
              className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-colors ${
                isActive ? 'bg-primary/10 text-primary font-semibold' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Icon size={20} className={isActive ? 'text-primary' : 'text-gray-400'} />
              <span className="text-sm">{item.name}</span>
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-gray-200">
        <button
          onClick={handleLogout}
          className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors text-sm font-medium"
        >
          <LogOut size={20} className="text-gray-400" />
          <span>Logout</span>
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
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs" onClick={onCloseMobile} />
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
    <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-4 sm:px-8 shrink-0">
      <div className="flex items-center space-x-3 flex-1 max-w-lg">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="md:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-xl transition-colors shrink-0"
            aria-label="Toggle navigation menu"
          >
            <Menu size={20} />
          </button>
        )}
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text" 
            placeholder="Search appointments, clients..." 
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          />
        </div>
      </div>
      <div className="flex items-center space-x-3 sm:space-x-4 ml-3">
        <button className="relative p-2 text-gray-400 hover:bg-gray-100 rounded-xl transition-colors">
          <Bell size={20} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
        </button>
        <div className="h-9 w-9 bg-primary/10 text-primary font-bold rounded-xl flex items-center justify-center text-xs">
          {initials}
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard Overview</h1>
          <p className="text-sm text-gray-500 mt-1">Real-time overview of your salon performance & today's schedule.</p>
        </div>
        <Link
          to="/dashboard/appointments"
          className="flex items-center space-x-2 px-4 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 transition-all shadow-sm"
        >
          <Plus size={16} />
          <span>Book Appointment</span>
        </Link>
      </div>

      {/* AI Retention Opportunity Banner */}
      {retentionData && retentionData.totalInactive > 0 && (
        <div className="bg-gradient-to-r from-indigo-900 via-purple-900 to-slate-900 rounded-3xl p-6 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
              <span>🤖</span>
              <span>BizMate AI Retention Insight</span>
            </div>
            <h3 className="text-lg font-bold text-white">
              {retentionData.totalInactive} client(s) haven't visited in 30+ days
            </h3>
            <p className="text-xs text-gray-300 max-w-xl">
              {insights?.stats.mostBookedService ? `Your most popular service is ${insights.stats.mostBookedService}. ` : ''}
              Re-engaging lapsed clients can recover valuable repeat salon revenue.
            </p>
          </div>
          <Link
            to="/dashboard/ai"
            className="px-5 py-2.5 bg-white text-gray-900 hover:bg-gray-100 rounded-xl text-xs font-bold transition-all shadow self-start md:self-auto shrink-0"
          >
            Launch AI Re-engagement →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Today's Appointments</p>
          <div className="mt-2 flex items-baseline space-x-2">
            <p className="text-3xl font-bold text-gray-900">{loading ? '...' : todayAppts.length}</p>
            <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">Today</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Today's Revenue</p>
          <div className="mt-2 flex items-baseline space-x-2">
            <p className="text-3xl font-bold text-gray-900">₹{loading ? '...' : todayRevenue.toLocaleString('en-IN')}</p>
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">+ Estimated</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Total Customers</p>
          <div className="mt-2 flex items-baseline space-x-2">
            <p className="text-3xl font-bold text-gray-900">{loading ? '...' : customerCount}</p>
            <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">Active</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Total Appointments</p>
          <div className="mt-2 flex items-baseline space-x-2">
            <p className="text-3xl font-bold text-gray-900">{loading ? '...' : appointments.length}</p>
            <span className="text-xs font-semibold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">All time</span>
          </div>
        </div>
      </div>
      
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Today's Appointments</h2>
            <p className="text-xs text-gray-500 mt-0.5">Live schedule for {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
          </div>
          <Link 
            to="/dashboard/appointments" 
            className="px-4 py-2 bg-primary/10 text-primary text-xs font-semibold rounded-lg hover:bg-primary/20 transition-colors"
          >
            Manage Schedule →
          </Link>
        </div>
        <div className="overflow-x-auto">
          {todayAppts.length === 0 ? (
            <div className="p-12 text-center text-gray-500 space-y-2">
              <Calendar className="mx-auto text-gray-400" size={32} />
              <p className="text-sm font-semibold text-gray-800">No appointments scheduled for today</p>
              <p className="text-xs text-gray-500">Click "Book Appointment" to add a new booking.</p>
            </div>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Time</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Customer</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Service</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Staff</th>
                  <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {todayAppts.map((appt) => {
                  const cust = typeof appt.customerId === 'object' ? appt.customerId : null;
                  const srv = typeof appt.serviceId === 'object' ? appt.serviceId : null;
                  const stf = typeof appt.staffId === 'object' ? appt.staffId : null;
                  return (
                    <tr key={appt._id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-900 font-semibold">{formatTime12h(appt.startTime)}</td>
                      <td className="px-6 py-4 text-sm text-gray-900 font-medium">{cust?.name || 'Customer'}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{srv?.name || 'Service'}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{stf?.name || 'Staff'}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                          appt.status === 'Confirmed' ? 'bg-blue-50 text-blue-700' :
                          appt.status === 'Completed' ? 'bg-green-50 text-green-700' :
                          appt.status === 'Cancelled' ? 'bg-red-50 text-red-700' :
                          'bg-yellow-50 text-yellow-700'
                        }`}>
                          {appt.status}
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
    <div className="flex h-screen bg-gray-50/50 overflow-hidden">
      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)} />
        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/appointments" element={<Appointments />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/services" element={<Services />} />
            <Route path="/staff" element={<StaffPage />} />
            <Route path="/ai" element={<AI />} />
            <Route path="/marketing" element={<Marketing />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;

