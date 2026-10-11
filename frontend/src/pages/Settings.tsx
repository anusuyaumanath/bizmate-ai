import { useState, useEffect } from 'react';
import {
  Building2,
  Clock,
  Calendar,
  Bell,
  Sparkles,
  ShieldCheck,
  Lock,
  Save,
  CheckCircle2,
  AlertCircle,
  Check,
  Database,
  Trash2,
  RefreshCw,
  AlertTriangle,
  Play,
  Users,
  CalendarDays,
  Scissors
} from 'lucide-react';
import {
  settingsApi,
  type SettingsResponse,
  type BusinessProfile,
  type WeeklySchedule,
  type AppointmentSettings,
  type NotificationSettings,
  type AiPreferences
} from '../api/settings';
import {
  demoDataApi,
  type DemoDataCounts,
  type SeedDemoDataResponse,
  type ClearDemoDataResponse
} from '../api/demoData';

const Settings = () => {
  const [activeTab, setActiveTab] = useState<
    'profile' | 'hours' | 'appointments' | 'notifications' | 'ai' | 'subscription' | 'security' | 'demo'
  >('profile');

  const [settings, setSettings] = useState<SettingsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Demo Data states
  const [demoAction, setDemoAction] = useState<'idle' | 'seeding' | 'clearing'>('idle');
  const [demoCounts, setDemoCounts] = useState<DemoDataCounts | null>(null);
  const [seedResult, setSeedResult] = useState<SeedDemoDataResponse | null>(null);
  const [clearResult, setClearResult] = useState<ClearDemoDataResponse | null>(null);
  const [confirmModal, setConfirmModal] = useState<'none' | 'seed' | 'clear'>('none');

  // Form states
  const [profileForm, setProfileForm] = useState<BusinessProfile>({
    name: '',
    ownerName: '',
    type: 'Salon',
    phone: '',
    email: '',
    address: '',
    city: '',
    state: '',
    postalCode: '',
    website: '',
    description: '',
  });

  const [hoursForm, setHoursForm] = useState<WeeklySchedule>({
    monday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
    tuesday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
    wednesday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
    thursday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
    friday: { isWorking: true, startTime: '09:00', endTime: '18:00' },
    saturday: { isWorking: true, startTime: '09:00', endTime: '17:00' },
    sunday: { isWorking: false, startTime: '10:00', endTime: '16:00' },
  });

  const [apptForm, setApptForm] = useState<AppointmentSettings>({
    bufferTime: 15,
    bookingLeadTime: 2,
    cancellationWindow: 24,
    autoConfirm: true,
  });

  const [notifForm, setNotifForm] = useState<NotificationSettings>({
    emailNotifications: true,
    smsNotifications: true,
    appointmentReminders: true,
    inactiveCustomerAlerts: true,
  });

  const [aiForm, setAiForm] = useState<AiPreferences>({
    tone: 'Friendly',
    autoSuggestions: true,
    autoCampaigns: false,
  });

  // Security password state
  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchDemoStatus = async () => {
    try {
      const res = await demoDataApi.getStatus();
      if (res.success) {
        setDemoCounts(res.counts);
      }
    } catch (err) {
      console.error('Failed to get demo status', err);
    }
  };

  const loadSettingsData = async () => {
    try {
      setLoading(true);
      const res = await settingsApi.getSettings();
      setSettings(res);
      if (res.profile) setProfileForm(res.profile);
      if (res.workingHours) setHoursForm(res.workingHours);
      if (res.appointmentSettings) setApptForm(res.appointmentSettings);
      if (res.notificationSettings) setNotifForm(res.notificationSettings);
      if (res.aiPreferences) setAiForm(res.aiPreferences);
      await fetchDemoStatus();
    } catch (err: any) {
      console.error('Error loading settings', err);
      showToast('error', err.message || 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettingsData();
  }, []);

  const handleLoadDemo = async () => {
    setConfirmModal('none');
    try {
      setDemoAction('seeding');
      setClearResult(null);
      const res = await demoDataApi.seedDemoData();
      setSeedResult(res);
      showToast('success', res.message || 'Demo data created successfully.');
      await fetchDemoStatus();
    } catch (err: any) {
      showToast('error', err.message || 'Failed to load demo data');
    } finally {
      setDemoAction('idle');
    }
  };

  const handleClearDemo = async () => {
    setConfirmModal('none');
    try {
      setDemoAction('clearing');
      setSeedResult(null);
      const res = await demoDataApi.clearDemoData();
      setClearResult(res);
      showToast('success', res.message || 'Demo data cleared successfully.');
      await fetchDemoStatus();
    } catch (err: any) {
      showToast('error', err.message || 'Failed to clear demo data');
    } finally {
      setDemoAction('idle');
    }
  };

  // Save Profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm.name.trim()) {
      showToast('error', 'Business Name is required');
      return;
    }
    try {
      setSaving(true);
      const res = await settingsApi.updateProfile(profileForm);
      showToast('success', res.message || 'Business profile saved');
    } catch (err: any) {
      showToast('error', err.message || 'Failed to save business profile');
    } finally {
      setSaving(false);
    }
  };

  // Save Working Hours
  const handleSaveHours = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await settingsApi.updateWorkingHours(hoursForm);
      showToast('success', res.message || 'Working hours saved');
    } catch (err: any) {
      showToast('error', err.message || 'Failed to save working hours');
    } finally {
      setSaving(false);
    }
  };

  // Save Appointment Rules
  const handleSaveApptRules = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await settingsApi.updateAppointmentSettings(apptForm);
      showToast('success', res.message || 'Appointment rules saved');
    } catch (err: any) {
      showToast('error', err.message || 'Failed to save appointment rules');
    } finally {
      setSaving(false);
    }
  };

  // Save Notifications
  const handleSaveNotifications = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await settingsApi.updateNotificationSettings(notifForm);
      showToast('success', res.message || 'Notification preferences saved');
    } catch (err: any) {
      showToast('error', err.message || 'Failed to save notification preferences');
    } finally {
      setSaving(false);
    }
  };

  // Save AI Preferences
  const handleSaveAiPref = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await settingsApi.updateAiPreferences(aiForm);
      showToast('success', res.message || 'AI preferences saved');
    } catch (err: any) {
      showToast('error', err.message || 'Failed to save AI preferences');
    } finally {
      setSaving(false);
    }
  };

  // Change Password
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwdForm.currentPassword || !pwdForm.newPassword || !pwdForm.confirmPassword) {
      showToast('error', 'All password fields are required');
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      showToast('error', 'New passwords do not match');
      return;
    }
    if (pwdForm.newPassword.length < 6) {
      showToast('error', 'New password must be at least 6 characters');
      return;
    }
    try {
      setSaving(true);
      const res = await settingsApi.changePassword(pwdForm);
      showToast('success', res.message || 'Password updated successfully');
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) {
      showToast('error', err.message || 'Failed to update password');
    } finally {
      setSaving(false);
    }
  };

  const navTabs = [
    { id: 'profile', label: 'Business Profile', icon: Building2 },
    { id: 'hours', label: 'Working Hours', icon: Clock },
    { id: 'appointments', label: 'Appointment Rules', icon: Calendar },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'ai', label: 'AI Preferences', icon: Sparkles },
    { id: 'subscription', label: 'Subscription', icon: ShieldCheck },
    { id: 'security', label: 'Security & Account', icon: Lock },
    { id: 'demo', label: 'Demo Data', icon: Database },
  ] as const;

  const timeOptions = [
    '07:00', '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00',
    '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00',
    '20:00', '21:00', '22:00'
  ];

  if (loading && !settings) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-gray-500">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Toast Alert */}
      {toast && (
        <div className={`fixed top-5 right-5 z-50 p-4 rounded-2xl shadow-xl flex items-center space-x-3 text-xs font-semibold text-white animate-bounce ${
          toast.type === 'success' ? 'bg-emerald-600' : 'bg-rose-600'
        }`}>
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage your business profile, working hours, preferences, and account security.
        </p>
      </div>

      {/* Main Settings Layout: Left Navigation + Right Content */}
      <div className="flex flex-col md:flex-row gap-8">
        {/* Left Navigation Tabs */}
        <div className="w-full md:w-64 shrink-0 space-y-1">
          <div className="bg-white border border-gray-100 rounded-2xl p-2 shadow-sm space-y-1">
            {navTabs.map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-primary text-white shadow-xs'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <Icon size={18} className={isActive ? 'text-white' : 'text-gray-400'} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Content Panel */}
        <div className="flex-1 bg-white border border-gray-100 rounded-2xl p-8 shadow-sm">
          {/* TAB 1: BUSINESS PROFILE */}
          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Business Profile</h2>
                <p className="text-xs text-gray-500 mt-1">Update core details displayed on your salon invoices and booking interface.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">Business Name *</label>
                  <input
                    type="text"
                    value={profileForm.name}
                    onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="e.g. Velvet Touch Salon"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">Owner Name</label>
                  <input
                    type="text"
                    value={profileForm.ownerName}
                    onChange={e => setProfileForm({ ...profileForm, ownerName: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="e.g. Jane Doe"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">Business Category</label>
                  <select
                    value={profileForm.type}
                    onChange={e => setProfileForm({ ...profileForm, type: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white"
                  >
                    <option value="Salon">Salon</option>
                    <option value="Beauty Parlour">Beauty Parlour</option>
                    <option value="Spa">Spa</option>
                    <option value="Barber">Barber</option>
                    <option value="Wellness">Wellness</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">Business Phone</label>
                  <input
                    type="text"
                    value={profileForm.phone}
                    onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="+91 98765 43210"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">Business Email</label>
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={e => setProfileForm({ ...profileForm, email: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="contact@salon.com"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">Website URL</label>
                  <input
                    type="text"
                    value={profileForm.website}
                    onChange={e => setProfileForm({ ...profileForm, website: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="https://www.velvettouch.com"
                  />
                </div>

                <div className="md:col-span-2 space-y-1.5">
                  <label className="font-semibold text-gray-700">Address</label>
                  <input
                    type="text"
                    value={profileForm.address}
                    onChange={e => setProfileForm({ ...profileForm, address: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="Street address / Shop No."
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">City</label>
                  <input
                    type="text"
                    value={profileForm.city}
                    onChange={e => setProfileForm({ ...profileForm, city: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="City"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">State / Postal Code</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={profileForm.state}
                      onChange={e => setProfileForm({ ...profileForm, state: e.target.value })}
                      className="px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder="State"
                    />
                    <input
                      type="text"
                      value={profileForm.postalCode}
                      onChange={e => setProfileForm({ ...profileForm, postalCode: e.target.value })}
                      className="px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder="Pincode"
                    />
                  </div>
                </div>

                <div className="md:col-span-2 space-y-1.5">
                  <label className="font-semibold text-gray-700">Salon Description</label>
                  <textarea
                    rows={3}
                    value={profileForm.description}
                    onChange={e => setProfileForm({ ...profileForm, description: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="Brief description of your salon services and specialties..."
                  ></textarea>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center space-x-2 px-6 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary/90 transition-all shadow-xs disabled:opacity-50"
                >
                  <Save size={16} />
                  <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: WORKING HOURS */}
          {activeTab === 'hours' && (
            <form onSubmit={handleSaveHours} className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Working Hours</h2>
                <p className="text-xs text-gray-500 mt-1">Define your weekly salon operating schedule for appointment availability.</p>
              </div>

              <div className="space-y-3">
                {(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const).map(day => {
                  const sched = hoursForm[day] || { isWorking: true, startTime: '09:00', endTime: '18:00' };
                  return (
                    <div key={day} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-gray-50 rounded-2xl gap-3 text-xs">
                      <div className="w-32 font-bold text-gray-800 capitalize flex items-center space-x-2">
                        <span>{day}</span>
                      </div>

                      <div className="flex items-center space-x-4">
                        {/* Working / Closed Toggle */}
                        <button
                          type="button"
                          onClick={() => setHoursForm({
                            ...hoursForm,
                            [day]: { ...sched, isWorking: !sched.isWorking }
                          })}
                          className={`px-3 py-1.5 rounded-xl font-semibold transition-all ${
                            sched.isWorking ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {sched.isWorking ? 'Open' : 'Closed'}
                        </button>

                        {sched.isWorking ? (
                          <div className="flex items-center space-x-2">
                            <select
                              value={sched.startTime}
                              onChange={e => setHoursForm({
                                ...hoursForm,
                                [day]: { ...sched, startTime: e.target.value }
                              })}
                              className="px-3 py-1.5 border border-gray-200 rounded-xl bg-white focus:outline-none"
                            >
                              {timeOptions.map(t => (
                                <option key={t} value={t}>{t}</option>
                              ))}
                            </select>
                            <span className="text-gray-400">to</span>
                            <select
                              value={sched.endTime}
                              onChange={e => setHoursForm({
                                ...hoursForm,
                                [day]: { ...sched, endTime: e.target.value }
                              })}
                              className="px-3 py-1.5 border border-gray-200 rounded-xl bg-white focus:outline-none"
                            >
                              {timeOptions.map(t => (
                                <option key={t} value={t}>{t}</option>
                              ))}
                            </select>
                          </div>
                        ) : (
                          <span className="text-gray-400 italic">No bookings accepted</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center space-x-2 px-6 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary/90 transition-all shadow-xs disabled:opacity-50"
                >
                  <Save size={16} />
                  <span>{saving ? 'Saving...' : 'Save Schedule'}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: APPOINTMENT SETTINGS */}
          {activeTab === 'appointments' && (
            <form onSubmit={handleSaveApptRules} className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Appointment Rules</h2>
                <p className="text-xs text-gray-500 mt-1">Configure booking buffers, minimum notice periods, and confirmation policies.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">Buffer Time Between Appointments</label>
                  <select
                    value={apptForm.bufferTime}
                    onChange={e => setApptForm({ ...apptForm, bufferTime: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none bg-white"
                  >
                    <option value={0}>0 minutes (No buffer)</option>
                    <option value={5}>5 minutes</option>
                    <option value={10}>10 minutes</option>
                    <option value={15}>15 minutes (Recommended)</option>
                    <option value={30}>30 minutes</option>
                  </select>
                  <p className="text-[10px] text-gray-400">Rest period added after each service for cleaning/preparation.</p>
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">Minimum Booking Lead Time</label>
                  <select
                    value={apptForm.bookingLeadTime}
                    onChange={e => setApptForm({ ...apptForm, bookingLeadTime: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none bg-white"
                  >
                    <option value={1}>1 hour notice</option>
                    <option value={2}>2 hours notice</option>
                    <option value={4}>4 hours notice</option>
                    <option value={12}>12 hours notice</option>
                    <option value={24}>24 hours (1 day notice)</option>
                  </select>
                  <p className="text-[10px] text-gray-400">How far in advance clients must book appointments.</p>
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">Cancellation Policy Window</label>
                  <select
                    value={apptForm.cancellationWindow}
                    onChange={e => setApptForm({ ...apptForm, cancellationWindow: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none bg-white"
                  >
                    <option value={6}>6 hours before start</option>
                    <option value={12}>12 hours before start</option>
                    <option value={24}>24 hours before start (Standard)</option>
                    <option value={48}>48 hours before start</option>
                  </select>
                  <p className="text-[10px] text-gray-400">Notice required for clients to cancel without penalty.</p>
                </div>

                <div className="p-4 bg-gray-50 rounded-2xl flex items-center justify-between">
                  <div>
                    <p className="font-bold text-gray-800">Auto-Confirm Appointments</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">Automatically confirm new online bookings.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={apptForm.autoConfirm}
                    onChange={e => setApptForm({ ...apptForm, autoConfirm: e.target.checked })}
                    className="w-5 h-5 text-primary rounded border-gray-300 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center space-x-2 px-6 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary/90 transition-all shadow-xs disabled:opacity-50"
                >
                  <Save size={16} />
                  <span>{saving ? 'Saving...' : 'Save Appointment Rules'}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 4: NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <form onSubmit={handleSaveNotifications} className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Notification Preferences</h2>
                <p className="text-xs text-gray-500 mt-1">Control automated alerts for salon management and client communication.</p>
              </div>

              <div className="space-y-4 text-xs">
                <div className="p-4 bg-gray-50 rounded-2xl flex items-center justify-between">
                  <div>
                    <p className="font-bold text-gray-800">Email Notifications</p>
                    <p className="text-[10px] text-gray-500 mt-0.5">Receive daily appointment summaries and system updates via email.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifForm.emailNotifications}
                    onChange={e => setNotifForm({ ...notifForm, emailNotifications: e.target.checked })}
                    className="w-5 h-5 text-primary rounded border-gray-300 focus:ring-primary"
                  />
                </div>

                <div className="p-4 bg-gray-50 rounded-2xl flex items-center justify-between">
                  <div>
                    <p className="font-bold text-gray-800">SMS / WhatsApp Notifications</p>
                    <p className="text-[10px] text-gray-500 mt-0.5">Send instant SMS & WhatsApp confirmations to salon clients.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifForm.smsNotifications}
                    onChange={e => setNotifForm({ ...notifForm, smsNotifications: e.target.checked })}
                    className="w-5 h-5 text-primary rounded border-gray-300 focus:ring-primary"
                  />
                </div>

                <div className="p-4 bg-gray-50 rounded-2xl flex items-center justify-between">
                  <div>
                    <p className="font-bold text-gray-800">Automated Appointment Reminders</p>
                    <p className="text-[10px] text-gray-500 mt-0.5">Automatically remind clients 24 hours prior to scheduled appointment.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifForm.appointmentReminders}
                    onChange={e => setNotifForm({ ...notifForm, appointmentReminders: e.target.checked })}
                    className="w-5 h-5 text-primary rounded border-gray-300 focus:ring-primary"
                  />
                </div>

                <div className="p-4 bg-gray-50 rounded-2xl flex items-center justify-between">
                  <div>
                    <p className="font-bold text-gray-800">Inactive Customer Retention Alerts</p>
                    <p className="text-[10px] text-gray-500 mt-0.5">Receive notifications when regular clients have not visited in 30+ days.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifForm.inactiveCustomerAlerts}
                    onChange={e => setNotifForm({ ...notifForm, inactiveCustomerAlerts: e.target.checked })}
                    className="w-5 h-5 text-primary rounded border-gray-300 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center space-x-2 px-6 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary/90 transition-all shadow-xs disabled:opacity-50"
                >
                  <Save size={16} />
                  <span>{saving ? 'Saving...' : 'Save Notification Preferences'}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 5: AI PREFERENCES */}
          {activeTab === 'ai' && (
            <form onSubmit={handleSaveAiPref} className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-gray-900">BizMate AI Preferences</h2>
                <p className="text-xs text-gray-500 mt-1">Customize your AI assistant tone and automated campaign recommendations.</p>
              </div>

              <div className="space-y-6 text-xs">
                <div className="space-y-2">
                  <label className="font-semibold text-gray-700">AI Assistant Tone & Persona</label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {(['Friendly', 'Professional', 'Premium', 'Conversational'] as const).map(t => (
                      <button
                        type="button"
                        key={t}
                        onClick={() => setAiForm({ ...aiForm, tone: t })}
                        className={`p-3.5 rounded-2xl border text-center font-bold transition-all ${
                          aiForm.tone === t
                            ? 'bg-primary/10 border-primary text-primary shadow-xs'
                            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 bg-gray-50 rounded-2xl flex items-center justify-between">
                  <div>
                    <p className="font-bold text-gray-800">Auto AI Retention Suggestions</p>
                    <p className="text-[10px] text-gray-500 mt-0.5">Let BizMate AI suggest client re-engagement campaigns automatically on dashboard.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={aiForm.autoSuggestions}
                    onChange={e => setAiForm({ ...aiForm, autoSuggestions: e.target.checked })}
                    className="w-5 h-5 text-primary rounded border-gray-300 focus:ring-primary"
                  />
                </div>

                <div className="p-4 bg-gray-50 rounded-2xl flex items-center justify-between">
                  <div>
                    <p className="font-bold text-gray-800">Auto Draft Re-engagement Campaigns</p>
                    <p className="text-[10px] text-gray-500 mt-0.5">Generate ready-to-send SMS/WhatsApp campaign drafts for 60+ day inactive clients.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={aiForm.autoCampaigns}
                    onChange={e => setAiForm({ ...aiForm, autoCampaigns: e.target.checked })}
                    className="w-5 h-5 text-primary rounded border-gray-300 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center space-x-2 px-6 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary/90 transition-all shadow-xs disabled:opacity-50"
                >
                  <Save size={16} />
                  <span>{saving ? 'Saving...' : 'Save AI Preferences'}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 6: SUBSCRIPTION */}
          {activeTab === 'subscription' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Subscription & Plan</h2>
                <p className="text-xs text-gray-500 mt-1">Review your BizMate AI product edition and available features.</p>
              </div>

              <div className="p-6 bg-gradient-to-r from-indigo-900 via-purple-900 to-slate-900 rounded-3xl text-white shadow-lg space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 bg-amber-400 text-gray-900 text-xs font-extrabold uppercase rounded-full tracking-wider">
                    Current Plan: {settings?.subscription.plan || 'Free / Demo'}
                  </span>
                  <span className="text-xs text-emerald-300 font-semibold flex items-center space-x-1">
                    <Check size={14} />
                    <span>{settings?.subscription.status || 'Demo Mode'}</span>
                  </span>
                </div>

                <div>
                  <h3 className="text-2xl font-bold">Pro Edition — Demo</h3>
                  <p className="text-xs text-gray-300 mt-1">Full access to intelligent salon management, CRM, analytics, and retention engine in Demo Preview Mode.</p>
                </div>

                <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-gray-300 gap-2">
                  <span>Billing Status: Demo Preview (No payment or payment gateway required)</span>
                  <span className="px-3 py-1.5 bg-white/10 border border-white/20 rounded-xl font-medium text-xs text-gray-200">
                    Payment Gateway: Demo Mode
                  </span>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <h4 className="font-bold text-gray-900">Included Features in Demo Mode:</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    'Unlimited Salon Appointments & Scheduling',
                    'Customer CRM & Visit History Tracking',
                    'Multi-staff Weekly Availability Manager',
                    'BizMate AI Chat Assistant & Business Insights',
                    'Automated 30/60/90 Day Retention Radar',
                    'AI Marketing Campaign Generator',
                    'Full Business Analytics & CSV Reports',
                  ].map((feat, idx) => (
                    <div key={idx} className="flex items-center space-x-2 text-gray-700 font-medium">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: SECURITY & ACCOUNT */}
          {activeTab === 'security' && (
            <div className="space-y-8">
              {/* Account Info */}
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Account Details</h2>
                  <p className="text-xs text-gray-500 mt-1">Logged-in account credentials.</p>
                </div>

                <div className="p-4 bg-gray-50 rounded-2xl grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-gray-400 font-medium">Account Name</span>
                    <p className="font-bold text-gray-900 mt-0.5">{settings?.account.name || 'Owner'}</p>
                  </div>
                  <div>
                    <span className="text-gray-400 font-medium">Email Address</span>
                    <p className="font-bold text-gray-900 mt-0.5">{settings?.account.email || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-gray-400 font-medium">Role</span>
                    <p className="font-bold text-indigo-600 capitalize mt-0.5">{settings?.account.role || 'owner'}</p>
                  </div>
                </div>
              </div>

              {/* Password Change Form */}
              <form onSubmit={handleChangePassword} className="space-y-6 pt-6 border-t border-gray-100">
                <div>
                  <h3 className="text-base font-bold text-gray-900">Change Account Password</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Ensure your account uses a strong password.</p>
                </div>

                <div className="space-y-4 text-xs max-w-md">
                  <div className="space-y-1.5">
                    <label className="font-semibold text-gray-700">Current Password *</label>
                    <input
                      type="password"
                      value={pwdForm.currentPassword}
                      onChange={e => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-semibold text-gray-700">New Password *</label>
                    <input
                      type="password"
                      value={pwdForm.newPassword}
                      onChange={e => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder="Minimum 6 characters"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-semibold text-gray-700">Confirm New Password *</label>
                    <input
                      type="password"
                      value={pwdForm.confirmPassword}
                      onChange={e => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
                      required
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 flex justify-start">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center space-x-2 px-6 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary/90 transition-all shadow-xs disabled:opacity-50"
                  >
                    <Lock size={16} />
                    <span>{saving ? 'Updating...' : 'Update Password'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Demo Data Management Tab */}
          {activeTab === 'demo' && (
            <div className="bg-white border border-gray-100 rounded-3xl p-6 sm:p-8 shadow-xs space-y-8 animate-fadeIn">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-100 pb-6">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Database size={24} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">Demo Data</h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Populate your business with realistic sample data for testing and demonstrations.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={fetchDemoStatus}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 border border-gray-200 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-50 transition-all self-start sm:self-auto"
                >
                  <RefreshCw size={14} className={demoAction !== 'idle' ? 'animate-spin' : ''} />
                  <span>Refresh Status</span>
                </button>
              </div>

              {/* Status Overview Banner */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-gray-50/70 border border-gray-100 rounded-2xl p-4 flex flex-col">
                  <div className="flex items-center space-x-2 text-gray-400 mb-2">
                    <Scissors size={16} />
                    <span className="text-xs font-medium uppercase tracking-wider text-gray-500">Services</span>
                  </div>
                  <span className="text-2xl font-bold text-gray-900">
                    {demoCounts?.services ?? 0}
                  </span>
                  <span className="text-[11px] text-gray-400 mt-0.5">Demo services active</span>
                </div>

                <div className="bg-gray-50/70 border border-gray-100 rounded-2xl p-4 flex flex-col">
                  <div className="flex items-center space-x-2 text-gray-400 mb-2">
                    <Users size={16} />
                    <span className="text-xs font-medium uppercase tracking-wider text-gray-500">Staff</span>
                  </div>
                  <span className="text-2xl font-bold text-gray-900">
                    {demoCounts?.staff ?? 0}
                  </span>
                  <span className="text-[11px] text-gray-400 mt-0.5">Demo staff active</span>
                </div>

                <div className="bg-gray-50/70 border border-gray-100 rounded-2xl p-4 flex flex-col">
                  <div className="flex items-center space-x-2 text-gray-400 mb-2">
                    <Users size={16} />
                    <span className="text-xs font-medium uppercase tracking-wider text-gray-500">Customers</span>
                  </div>
                  <span className="text-2xl font-bold text-gray-900">
                    {demoCounts?.customers ?? 0}
                  </span>
                  <span className="text-[11px] text-gray-400 mt-0.5">Demo clients created</span>
                </div>

                <div className="bg-gray-50/70 border border-gray-100 rounded-2xl p-4 flex flex-col">
                  <div className="flex items-center space-x-2 text-gray-400 mb-2">
                    <CalendarDays size={16} />
                    <span className="text-xs font-medium uppercase tracking-wider text-gray-500">Appointments</span>
                  </div>
                  <span className="text-2xl font-bold text-gray-900">
                    {demoCounts?.appointments ?? 0}
                  </span>
                  <span className="text-[11px] text-gray-400 mt-0.5">Historical & upcoming</span>
                </div>
              </div>

              {/* Success Result Banners */}
              {seedResult && (
                <div className="p-5 bg-emerald-50/80 border border-emerald-200/60 rounded-2xl space-y-3">
                  <div className="flex items-center space-x-2 text-emerald-800 font-bold text-sm">
                    <CheckCircle2 size={18} className="text-emerald-600" />
                    <span>Demo data created successfully.</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-medium text-emerald-900 pt-1 border-t border-emerald-100">
                    <div>Services created: <span className="font-bold">{seedResult.servicesCreated}</span></div>
                    <div>Staff created: <span className="font-bold">{seedResult.staffCreated}</span></div>
                    <div>Customers created: <span className="font-bold">{seedResult.customersCreated}</span></div>
                    <div>Appointments created: <span className="font-bold">{seedResult.appointmentsCreated}</span></div>
                  </div>
                </div>
              )}

              {clearResult && (
                <div className="p-5 bg-blue-50/80 border border-blue-200/60 rounded-2xl space-y-2">
                  <div className="flex items-center space-x-2 text-blue-800 font-bold text-sm">
                    <CheckCircle2 size={18} className="text-blue-600" />
                    <span>Demo data cleared successfully.</span>
                  </div>
                  <p className="text-xs text-blue-700">
                    All demo appointments, staff, services, customers, and campaigns were safely removed. Manually created business data is untouched.
                  </p>
                </div>
              )}

              {/* Action Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Seed Card */}
                <div className="border border-gray-200/70 rounded-2xl p-6 flex flex-col justify-between space-y-4 hover:border-primary/40 transition-colors">
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2 text-primary font-bold text-sm">
                      <Play size={18} />
                      <span>Load Sample Dataset</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      Generates 8 realistic services, 5 staff members, 50 customers with varied retention segments, and 100+ appointments across the last 90 days. Ideal for experiencing dashboards, analytics charts, and AI retention insights.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setConfirmModal('seed')}
                    disabled={demoAction !== 'idle' || ((demoCounts?.appointments ?? 0) > 0)}
                    className="w-full flex items-center justify-center space-x-2 px-5 py-3 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary/90 transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {demoAction === 'seeding' ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        <span>Loading demo data...</span>
                      </>
                    ) : (
                      <>
                        <Database size={16} />
                        <span>{(demoCounts?.appointments ?? 0) > 0 ? 'Demo Data Loaded' : 'Load Demo Data'}</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Clear Card */}
                <div className="border border-gray-200/70 rounded-2xl p-6 flex flex-col justify-between space-y-4 hover:border-rose-300 transition-colors">
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2 text-rose-600 font-bold text-sm">
                      <Trash2 size={18} />
                      <span>Clear Sample Dataset</span>
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      Safely deletes only records marked as demo data for your current business. Any real clients, services, or bookings that you created manually will remain strictly untouched.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setConfirmModal('clear')}
                    disabled={demoAction !== 'idle' || ((demoCounts?.appointments ?? 0) === 0 && (demoCounts?.customers ?? 0) === 0)}
                    className="w-full flex items-center justify-center space-x-2 px-5 py-3 bg-rose-50 border border-rose-200 text-rose-600 text-xs font-bold rounded-xl hover:bg-rose-100 transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {demoAction === 'clearing' ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        <span>Clearing demo data...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 size={16} />
                        <span>Clear Demo Data</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Safety & Multi-Tenant Notice */}
              <div className="p-4 bg-amber-50/60 border border-amber-200/60 rounded-2xl flex items-start space-x-3 text-xs text-amber-900">
                <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">Safe Multi-Tenant Isolation</p>
                  <p className="text-amber-800">
                    All generated demo data is strictly tied to your authenticated business profile. No real notifications (SMS, WhatsApp, or emails) are transmitted, and clear operations never affect real business data.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Confirmation Modals */}
          {confirmModal === 'seed' && (
            <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-6 animate-scaleUp">
                <div className="flex items-center space-x-3 text-primary">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Database size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-base">Load Demo Data</h3>
                    <p className="text-xs text-gray-500">Testing & Demonstration Tool</p>
                  </div>
                </div>

                <p className="text-xs text-gray-600 leading-relaxed">
                  This will add sample data to your current business for testing and demonstration.
                </p>

                <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setConfirmModal('none')}
                    className="px-4 py-2 border border-gray-200 text-gray-700 text-xs font-semibold rounded-xl hover:bg-gray-50 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadDemo}
                    className="px-5 py-2 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary/90 transition-all shadow-xs"
                  >
                    Yes, Load Demo Data
                  </button>
                </div>
              </div>
            </div>
          )}

          {confirmModal === 'clear' && (
            <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-6 animate-scaleUp">
                <div className="flex items-center space-x-3 text-rose-600">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
                    <Trash2 size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-base">Clear Demo Data</h3>
                    <p className="text-xs text-gray-500">Safe Deletion</p>
                  </div>
                </div>

                <p className="text-xs text-gray-600 leading-relaxed">
                  This will remove only demo records. Real business data will not be deleted.
                </p>

                <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setConfirmModal('none')}
                    className="px-4 py-2 border border-gray-200 text-gray-700 text-xs font-semibold rounded-xl hover:bg-gray-50 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleClearDemo}
                    className="px-5 py-2 bg-rose-600 text-white text-xs font-bold rounded-xl hover:bg-rose-700 transition-all shadow-xs"
                  >
                    Yes, Clear Demo Data
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;
