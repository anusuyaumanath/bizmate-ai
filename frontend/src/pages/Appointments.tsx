import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  Scissors, 
  UserCheck, 
  Plus, 
  ChevronLeft, 
  ChevronRight, 
  Search, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Edit3, 
  Trash2, 
  Phone, 
  CalendarDays, 
  ListFilter, 
  Check, 
  X, 
  RefreshCw 
} from 'lucide-react';
import { 
  appointmentApi, 
  type Appointment, 
  type AppointmentStatus, 
  type AppointmentCustomer, 
  type AppointmentService, 
  type AppointmentStaff 
} from '../api/appointments';
import { customerApi } from '../api/customers';
import { serviceApi, type Service } from '../api/services';
import { staffApi, type Staff } from '../api/staff';

type CalendarViewMode = 'day' | 'week' | 'month' | 'list';

const STATUS_COLORS: Record<AppointmentStatus, { bg: string; text: string; border: string; dot: string }> = {
  Pending: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500' },
  Confirmed: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-500' },
  Completed: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' },
  Cancelled: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', dot: 'bg-rose-500' },
  'No-show': { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', dot: 'bg-purple-500' },
};

// Helper: Format date as YYYY-MM-DD in local time
const formatDateKey = (d: Date): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Helper: Parse time HH:mm to 12-hour format e.g. "14:30" -> "2:30 PM"
const formatTime12h = (time24: string): string => {
  if (!time24) return '';
  const [hStr, mStr] = time24.split(':');
  let h = parseInt(hStr, 10);
  const m = mStr || '00';
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
};

// Helper: calculate end time string given start time and duration
const calculateEndTime = (startTime: string, duration: number): string => {
  if (!startTime) return '';
  const [hStr, mStr] = startTime.split(':');
  let totalMins = parseInt(hStr, 10) * 60 + parseInt(mStr || '0', 10) + Number(duration || 0);
  const endH = Math.floor(totalMins / 60) % 24;
  const endM = totalMins % 60;
  return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
};

const TIME_SLOTS = [
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
  '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
  '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00'
];

export const Appointments: React.FC = () => {
  // Main Data States
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // View & Filter States
  const [viewMode, setViewMode] = useState<CalendarViewMode>('day');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [staffFilter, setStaffFilter] = useState<string>('all');
  const [serviceFilter, setServiceFilter] = useState<string>('all');

  // Modal States
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // Booking Form State
  const [formCustomerId, setFormCustomerId] = useState('');
  const [formServiceId, setFormServiceId] = useState('');
  const [formStaffId, setFormStaffId] = useState('');
  const [formDate, setFormDate] = useState(formatDateKey(new Date()));
  const [formStartTime, setFormStartTime] = useState('10:00');
  const [formDuration, setFormDuration] = useState<number>(45);
  const [formPrice, setFormPrice] = useState<number>(500);
  const [formNotes, setFormNotes] = useState('');
  const [formStatus, setFormStatus] = useState<AppointmentStatus>('Pending');
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [availabilityWarning, setAvailabilityWarning] = useState<string | null>(null);
  const [checkingAvailability, setCheckingAvailability] = useState(false);

  // Toast Helper
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // Initial Data Fetching
  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [fetchedAppointments, fetchedCustomers, fetchedServices, fetchedStaff] = await Promise.all([
        appointmentApi.getAppointments(),
        customerApi.getCustomers(),
        serviceApi.getServices({ activeOnly: true }),
        staffApi.getStaff({ activeOnly: true })
      ]);
      setAppointments(fetchedAppointments);
      setCustomers(fetchedCustomers);
      setServices(fetchedServices.filter(s => s.isActive !== false));
      setStaffList(fetchedStaff.filter(s => s.isActive !== false));
    } catch (err: any) {
      showToast(err.message || 'Failed to load scheduling data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Real-time Availability Conflict Check when booking form changes
  useEffect(() => {
    if (!isBookingModalOpen || !formStaffId || !formDate || !formStartTime || !formDuration) {
      setAvailabilityWarning(null);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setCheckingAvailability(true);
        const res = await appointmentApi.checkAvailability({
          staffId: formStaffId,
          date: formDate,
          startTime: formStartTime,
          duration: formDuration,
          excludeId: isEditing && selectedAppointment ? selectedAppointment._id : undefined
        });

        if (!res.available) {
          setAvailabilityWarning(res.reason || '⚠️ This staff member is already booked during this time.');
        } else {
          setAvailabilityWarning(null);
        }
      } catch (err: any) {
        console.error('Availability check failed:', err);
      } finally {
        setCheckingAvailability(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [formStaffId, formDate, formStartTime, formDuration, isBookingModalOpen, isEditing, selectedAppointment]);

  // When Service selection changes in booking form, auto-fill duration & price
  const handleServiceChange = (serviceId: string) => {
    setFormServiceId(serviceId);
    const selected = services.find(s => s._id === serviceId);
    if (selected) {
      setFormDuration(selected.duration);
      setFormPrice(selected.price);
    }
  };

  // Open New Appointment Modal
  const handleOpenNewModal = (defaultTime?: string, defaultStaffId?: string) => {
    setIsEditing(false);
    setSelectedAppointment(null);
    setFormCustomerId(customers.length > 0 ? customers[0]._id : '');
    
    const defaultService = services[0];
    if (defaultService) {
      setFormServiceId(defaultService._id);
      setFormDuration(defaultService.duration);
      setFormPrice(defaultService.price);
    } else {
      setFormServiceId('');
      setFormDuration(30);
      setFormPrice(0);
    }

    const assignedStaff = defaultStaffId || (staffList.length > 0 ? staffList[0]._id : '');
    setFormStaffId(assignedStaff);
    setFormDate(formatDateKey(selectedDate));
    setFormStartTime(defaultTime || '10:00');
    setFormNotes('');
    setFormStatus('Pending');
    setAvailabilityWarning(null);
    setIsBookingModalOpen(true);
  };

  // Open Edit Appointment Modal
  const handleOpenEditModal = (appointment: Appointment) => {
    setIsEditing(true);
    setSelectedAppointment(appointment);
    
    const custId = typeof appointment.customerId === 'object' ? appointment.customerId._id : appointment.customerId;
    const servId = typeof appointment.serviceId === 'object' ? appointment.serviceId._id : appointment.serviceId;
    const stfId = typeof appointment.staffId === 'object' ? appointment.staffId._id : appointment.staffId;

    setFormCustomerId(custId);
    setFormServiceId(servId);
    setFormStaffId(stfId);
    setFormDate(formatDateKey(new Date(appointment.date)));
    setFormStartTime(appointment.startTime);
    setFormDuration(appointment.duration);
    setFormPrice(appointment.price);
    setFormNotes(appointment.notes || '');
    setFormStatus(appointment.status);
    setAvailabilityWarning(null);

    setIsDetailsModalOpen(false);
    setIsBookingModalOpen(true);
  };

  // Save / Update Appointment
  const handleSaveAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCustomerId || !formServiceId || !formStaffId || !formDate || !formStartTime) {
      showToast('Please fill in all required fields', 'error');
      return;
    }

    if (availabilityWarning) {
      showToast('Cannot proceed: Staff scheduling conflict detected', 'error');
      return;
    }

    try {
      setFormSubmitting(true);
      if (isEditing && selectedAppointment) {
        const updated = await appointmentApi.updateAppointment(selectedAppointment._id, {
          customerId: formCustomerId,
          serviceId: formServiceId,
          staffId: formStaffId,
          date: formDate,
          startTime: formStartTime,
          duration: Number(formDuration),
          price: Number(formPrice),
          status: formStatus,
          notes: formNotes
        });
        setAppointments(prev => prev.map(a => a._id === updated._id ? updated : a));
        showToast('Appointment updated successfully.', 'success');
      } else {
        const created = await appointmentApi.createAppointment({
          customerId: formCustomerId,
          serviceId: formServiceId,
          staffId: formStaffId,
          date: formDate,
          startTime: formStartTime,
          duration: Number(formDuration),
          price: Number(formPrice),
          status: formStatus,
          notes: formNotes
        });
        setAppointments(prev => [...prev, created]);
        showToast('Appointment booked successfully.', 'success');
      }
      setIsBookingModalOpen(false);
    } catch (err: any) {
      showToast(err.message || 'Failed to save appointment', 'error');
    } finally {
      setFormSubmitting(false);
    }
  };

  // Quick Status Update
  const handleStatusChange = async (appointmentId: string, newStatus: AppointmentStatus) => {
    try {
      const updated = await appointmentApi.updateAppointment(appointmentId, { status: newStatus });
      setAppointments(prev => prev.map(a => a._id === appointmentId ? updated : a));
      if (selectedAppointment && selectedAppointment._id === appointmentId) {
        setSelectedAppointment(updated);
      }
      showToast(`Appointment status updated to ${newStatus}.`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update status', 'error');
    }
  };

  // Delete Appointment
  const handleDeleteAppointment = async (appointmentId: string) => {
    if (!window.confirm('Are you sure you want to delete this appointment? This action cannot be undone.')) {
      return;
    }

    try {
      await appointmentApi.deleteAppointment(appointmentId);
      setAppointments(prev => prev.filter(a => a._id !== appointmentId));
      setIsDetailsModalOpen(false);
      setSelectedAppointment(null);
      showToast('Appointment deleted successfully.', 'info');
    } catch (err: any) {
      showToast(err.message || 'Failed to delete appointment', 'error');
    }
  };

  // Date Navigation Handlers
  const handlePrevDate = () => {
    const next = new Date(selectedDate);
    if (viewMode === 'day') next.setDate(next.getDate() - 1);
    else if (viewMode === 'week') next.setDate(next.getDate() - 7);
    else if (viewMode === 'month') next.setMonth(next.getMonth() - 1);
    setSelectedDate(next);
  };

  const handleNextDate = () => {
    const next = new Date(selectedDate);
    if (viewMode === 'day') next.setDate(next.getDate() + 1);
    else if (viewMode === 'week') next.setDate(next.getDate() + 7);
    else if (viewMode === 'month') next.setMonth(next.getMonth() + 1);
    setSelectedDate(next);
  };

  const handleTodayJump = () => {
    setSelectedDate(new Date());
  };

  // Filtered Appointments
  const filteredAppointments = useMemo(() => {
    return appointments.filter(appt => {
      // Customer search query
      const custObj = typeof appt.customerId === 'object' ? appt.customerId as AppointmentCustomer : null;
      const custName = custObj?.name || '';
      const custPhone = custObj?.phone || '';
      const matchesSearch = !searchQuery || 
        custName.toLowerCase().includes(searchQuery.toLowerCase()) || 
        custPhone.includes(searchQuery);

      if (!matchesSearch) return false;

      // Status filter
      if (statusFilter !== 'all' && appt.status !== statusFilter) return false;

      // Staff filter
      const staffId = typeof appt.staffId === 'object' ? (appt.staffId as AppointmentStaff)._id : appt.staffId;
      if (staffFilter !== 'all' && staffId !== staffFilter) return false;

      // Service filter
      const srvId = typeof appt.serviceId === 'object' ? (appt.serviceId as AppointmentService)._id : appt.serviceId;
      if (serviceFilter !== 'all' && srvId !== serviceFilter) return false;

      return true;
    });
  }, [appointments, searchQuery, statusFilter, staffFilter, serviceFilter]);

  // Today's summary counts
  const todayKey = formatDateKey(new Date());
  const todayAppointments = useMemo(() => {
    return appointments.filter(a => formatDateKey(new Date(a.date)) === todayKey);
  }, [appointments, todayKey]);

  const summaryStats = useMemo(() => {
    const total = todayAppointments.length;
    const confirmed = todayAppointments.filter(a => a.status === 'Confirmed').length;
    const pending = todayAppointments.filter(a => a.status === 'Pending').length;
    const completed = todayAppointments.filter(a => a.status === 'Completed').length;
    const cancelled = todayAppointments.filter(a => a.status === 'Cancelled').length;
    return { total, confirmed, pending, completed, cancelled };
  }, [todayAppointments]);

  // Day View Appointments for Selected Date
  const selectedDateKey = formatDateKey(selectedDate);
  const selectedDayAppointments = useMemo(() => {
    return filteredAppointments.filter(a => formatDateKey(new Date(a.date)) === selectedDateKey);
  }, [filteredAppointments, selectedDateKey]);

  // Formatted Date Title for Navigation
  const navigationTitle = useMemo(() => {
    if (viewMode === 'day') {
      return selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });
    }
    if (viewMode === 'week') {
      const startOfWeek = new Date(selectedDate);
      const day = startOfWeek.getDay();
      const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1); // start on Monday
      startOfWeek.setDate(diff);
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      return `${startOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${endOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
    }
    if (viewMode === 'month') {
      return selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
    return 'All Appointments';
  }, [selectedDate, viewMode]);

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Notification Toast */}
      {notification && (
        <div className={`fixed top-6 right-6 z-50 flex items-center space-x-3 px-5 py-3 rounded-xl shadow-lg border backdrop-blur-md transition-all animate-bounce-short ${
          notification.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' :
          notification.type === 'info' ? 'bg-blue-50 border-blue-200 text-blue-800' :
          'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          {notification.type === 'error' ? <AlertCircle size={20} className="text-rose-600" /> :
           notification.type === 'info' ? <AlertCircle size={20} className="text-blue-600" /> :
           <CheckCircle2 size={20} className="text-emerald-600" />}
          <span className="font-medium text-sm">{notification.message}</span>
          <button onClick={() => setNotification(null)} className="p-1 hover:opacity-75">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Header & Main Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">Appointments</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage salon schedule, view calendar bookings, and assign staff.</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => loadInitialData()}
            className="p-2.5 text-gray-500 hover:text-gray-800 hover:bg-gray-100 rounded-xl border border-gray-200 transition-colors"
            title="Refresh schedule"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={() => handleOpenNewModal()}
            className="flex items-center space-x-2 px-5 py-2.5 bg-primary text-white rounded-xl font-semibold shadow-md hover:bg-primary/90 transition-all active:scale-95"
          >
            <Plus size={20} />
            <span>New Appointment</span>
          </button>
        </div>
      </div>

      {/* Today's Schedule Overview Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center space-x-3.5">
          <div className="p-3 bg-primary/10 rounded-xl text-primary font-bold">
            <CalendarIcon size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">Today's Total</p>
            <p className="text-xl font-bold text-gray-900">{summaryStats.total}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center space-x-3.5">
          <div className="p-3 bg-blue-50 rounded-xl text-blue-600 font-bold">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">Confirmed</p>
            <p className="text-xl font-bold text-blue-700">{summaryStats.confirmed}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center space-x-3.5">
          <div className="p-3 bg-amber-50 rounded-xl text-amber-600 font-bold">
            <Clock size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">Pending</p>
            <p className="text-xl font-bold text-amber-700">{summaryStats.pending}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center space-x-3.5">
          <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600 font-bold">
            <Check size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">Completed</p>
            <p className="text-xl font-bold text-emerald-700">{summaryStats.completed}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center space-x-3.5 col-span-2 sm:col-span-1">
          <div className="p-3 bg-rose-50 rounded-xl text-rose-600 font-bold">
            <XCircle size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">Cancelled</p>
            <p className="text-xl font-bold text-rose-700">{summaryStats.cancelled}</p>
          </div>
        </div>
      </div>

      {/* Control Bar: Date Navigator + View Mode Tabs + Filter Controls */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Date Navigator */}
          <div className="flex items-center space-x-2">
            <button
              onClick={handleTodayJump}
              className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Today
            </button>
            <div className="flex items-center bg-gray-50 rounded-lg border border-gray-200">
              <button
                onClick={handlePrevDate}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-l-lg transition-colors"
                title="Previous"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="px-4 py-1.5 text-sm font-bold text-gray-800 select-none min-w-[190px] text-center">
                {navigationTitle}
              </span>
              <button
                onClick={handleNextDate}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-r-lg transition-colors"
                title="Next"
              >
                <ChevronRight size={18} />
              </button>
            </div>
            <input
              type="date"
              value={formatDateKey(selectedDate)}
              onChange={(e) => {
                if (e.target.value) {
                  const [y, m, d] = e.target.value.split('-').map(Number);
                  setSelectedDate(new Date(y, m - 1, d));
                }
              }}
              className="hidden sm:block text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 text-gray-600 bg-gray-50 focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* View Mode Switcher */}
          <div className="flex items-center bg-gray-100 p-1 rounded-xl self-start sm:self-auto">
            {(['day', 'week', 'month', 'list'] as CalendarViewMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                  viewMode === mode
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* Filters Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-gray-100">
          {/* Search Box */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Search customer name or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-700"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
              <option value="No-show">No-show</option>
            </select>
          </div>

          {/* Staff Filter */}
          <div>
            <select
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-700"
            >
              <option value="all">All Staff Members</option>
              {staffList.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.role})
                </option>
              ))}
            </select>
          </div>

          {/* Service Filter */}
          <div>
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-700"
            >
              <option value="all">All Services</option>
              {services.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} (₹{s.price})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Calendar View Container */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 text-center text-gray-500 space-y-3">
            <RefreshCw size={28} className="animate-spin mx-auto text-primary" />
            <p className="font-medium text-sm">Loading appointment schedule...</p>
          </div>
        ) : (
          <>
            {/* 1. DAY VIEW */}
            {viewMode === 'day' && (
              <div className="divide-y divide-gray-100">
                <div className="p-4 bg-gray-50/80 border-b border-gray-200 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <CalendarDays size={18} className="text-primary" />
                    <span className="font-semibold text-gray-800 text-sm">
                      {selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                    </span>
                    <span className="text-xs bg-gray-200 text-gray-700 font-medium px-2 py-0.5 rounded-full">
                      {selectedDayAppointments.length} Bookings
                    </span>
                  </div>
                  <button
                    onClick={() => handleOpenNewModal('10:00')}
                    className="text-xs font-semibold text-primary hover:text-primary/80 flex items-center space-x-1"
                  >
                    <Plus size={14} />
                    <span>Quick Add</span>
                  </button>
                </div>

                {selectedDayAppointments.length === 0 ? (
                  <div className="p-16 text-center space-y-3">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-primary">
                      <CalendarIcon size={24} />
                    </div>
                    <p className="text-gray-900 font-semibold text-base">No appointments for this day</p>
                    <p className="text-gray-500 text-xs max-w-sm mx-auto">
                      There are no bookings scheduled on this date. Click below to schedule a new client.
                    </p>
                    <button
                      onClick={() => handleOpenNewModal('10:00')}
                      className="mt-2 px-4 py-2 bg-primary text-white rounded-xl text-xs font-semibold hover:bg-primary/90 transition-colors shadow-sm"
                    >
                      + Book Appointment
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {TIME_SLOTS.map((slot) => {
                      const slotAppts = selectedDayAppointments.filter(a => a.startTime === slot);
                      return (
                        <div key={slot} className="flex min-h-[64px] hover:bg-gray-50/50 transition-colors group">
                          {/* Time Column */}
                          <div className="w-24 p-3 text-right text-xs font-medium text-gray-500 border-r border-gray-100 bg-gray-50/30 select-none">
                            {formatTime12h(slot)}
                          </div>

                          {/* Appointments Slot Content */}
                          <div className="flex-1 p-2 flex flex-wrap gap-2 items-center">
                            {slotAppts.length > 0 ? (
                              slotAppts.map((appt) => {
                                const cust = typeof appt.customerId === 'object' ? (appt.customerId as AppointmentCustomer) : null;
                                const srv = typeof appt.serviceId === 'object' ? (appt.serviceId as AppointmentService) : null;
                                const stf = typeof appt.staffId === 'object' ? (appt.staffId as AppointmentStaff) : null;
                                const statusStyle = STATUS_COLORS[appt.status] || STATUS_COLORS.Pending;

                                return (
                                  <div
                                    key={appt._id}
                                    onClick={() => {
                                      setSelectedAppointment(appt);
                                      setIsDetailsModalOpen(true);
                                    }}
                                    className={`flex-1 min-w-[260px] p-3 rounded-xl border ${statusStyle.border} ${statusStyle.bg} hover:shadow-md cursor-pointer transition-all flex items-start justify-between gap-2`}
                                  >
                                    <div className="space-y-1">
                                      <div className="flex items-center space-x-2">
                                        <span className={`w-2 h-2 rounded-full ${statusStyle.dot}`}></span>
                                        <p className="font-bold text-sm text-gray-900">{cust?.name || 'Customer'}</p>
                                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${statusStyle.bg} ${statusStyle.text} border ${statusStyle.border}`}>
                                          {appt.status}
                                        </span>
                                      </div>
                                      <div className="flex items-center space-x-3 text-xs text-gray-600">
                                        <span className="flex items-center space-x-1 font-medium text-gray-800">
                                          <Scissors size={12} className="text-primary" />
                                          <span>{srv?.name || 'Service'}</span>
                                        </span>
                                        <span className="text-gray-300">•</span>
                                        <span className="flex items-center space-x-1">
                                          <UserCheck size={12} className="text-gray-400" />
                                          <span>{stf?.name || 'Staff'}</span>
                                        </span>
                                        <span className="text-gray-300">•</span>
                                        <span className="font-semibold text-gray-700">₹{appt.price}</span>
                                      </div>
                                    </div>
                                    <div className="text-right text-xs text-gray-500 font-mono">
                                      {formatTime12h(appt.startTime)} - {formatTime12h(calculateEndTime(appt.startTime, appt.duration))}
                                    </div>
                                  </div>
                                );
                              })
                            ) : (
                              <button
                                onClick={() => handleOpenNewModal(slot)}
                                className="opacity-0 group-hover:opacity-100 text-xs text-gray-400 hover:text-primary font-medium px-3 py-1.5 rounded-lg hover:bg-primary/5 transition-all flex items-center space-x-1"
                              >
                                <Plus size={12} />
                                <span>Add at {formatTime12h(slot)}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 2. WEEK VIEW */}
            {viewMode === 'week' && (
              <div className="overflow-x-auto">
                <div className="min-w-[800px]">
                  {/* Days Header */}
                  <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50/80">
                    {Array.from({ length: 7 }).map((_, i) => {
                      const startOfWeek = new Date(selectedDate);
                      const day = startOfWeek.getDay();
                      const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1) + i;
                      const dateObj = new Date(startOfWeek.setDate(diff));
                      const isToday = formatDateKey(dateObj) === todayKey;
                      const isSelected = formatDateKey(dateObj) === selectedDateKey;

                      return (
                        <div
                          key={i}
                          onClick={() => setSelectedDate(dateObj)}
                          className={`p-3 text-center border-r border-gray-100 cursor-pointer transition-colors ${
                            isSelected ? 'bg-primary/10' : 'hover:bg-gray-100/50'
                          }`}
                        >
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            {dateObj.toLocaleDateString('en-US', { weekday: 'short' })}
                          </p>
                          <p className={`text-lg font-bold mt-0.5 inline-block w-8 h-8 rounded-full leading-8 ${
                            isToday ? 'bg-primary text-white' : 'text-gray-900'
                          }`}>
                            {dateObj.getDate()}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Week Day Columns Content */}
                  <div className="grid grid-cols-7 divide-x divide-gray-100 min-h-[420px]">
                    {Array.from({ length: 7 }).map((_, i) => {
                      const startOfWeek = new Date(selectedDate);
                      const day = startOfWeek.getDay();
                      const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1) + i;
                      const dateObj = new Date(startOfWeek.setDate(diff));
                      const dKey = formatDateKey(dateObj);
                      const dayAppts = filteredAppointments.filter(a => formatDateKey(new Date(a.date)) === dKey);

                      return (
                        <div key={i} className="p-2 space-y-2 bg-white flex flex-col justify-between">
                          <div className="space-y-2">
                            {dayAppts.map((appt) => {
                              const cust = typeof appt.customerId === 'object' ? (appt.customerId as AppointmentCustomer) : null;
                              const srv = typeof appt.serviceId === 'object' ? (appt.serviceId as AppointmentService) : null;
                              const stf = typeof appt.staffId === 'object' ? (appt.staffId as AppointmentStaff) : null;
                              const statusStyle = STATUS_COLORS[appt.status] || STATUS_COLORS.Pending;

                              return (
                                <div
                                  key={appt._id}
                                  onClick={() => {
                                    setSelectedAppointment(appt);
                                    setIsDetailsModalOpen(true);
                                  }}
                                  className={`p-2.5 rounded-xl border ${statusStyle.border} ${statusStyle.bg} hover:shadow-md cursor-pointer transition-all text-left space-y-1`}
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="font-mono text-[10px] font-semibold text-gray-600">
                                      {formatTime12h(appt.startTime)}
                                    </span>
                                    <span className={`w-2 h-2 rounded-full ${statusStyle.dot}`}></span>
                                  </div>
                                  <p className="font-bold text-xs text-gray-900 truncate">{cust?.name || 'Customer'}</p>
                                  <p className="text-[11px] text-gray-600 truncate">{srv?.name}</p>
                                  <div className="text-[10px] text-gray-500 flex items-center justify-between pt-1 border-t border-gray-200/50">
                                    <span>{stf?.name?.split(' ')[0]}</span>
                                    <span className="font-semibold text-gray-700">₹{appt.price}</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          <button
                            onClick={() => {
                              setSelectedDate(dateObj);
                              handleOpenNewModal('10:00');
                            }}
                            className="w-full py-1.5 text-center text-xs text-gray-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors flex items-center justify-center space-x-1"
                          >
                            <Plus size={12} />
                            <span>Add</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 3. MONTH VIEW */}
            {viewMode === 'month' && (
              <div className="p-4">
                {/* Month Day Names */}
                <div className="grid grid-cols-7 gap-2 mb-2 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <div key={d} className="py-1">{d}</div>
                  ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 gap-2">
                  {(() => {
                    const year = selectedDate.getFullYear();
                    const month = selectedDate.getMonth();
                    const firstDayOfMonth = new Date(year, month, 1).getDay();
                    const daysInMonth = new Date(year, month + 1, 0).getDate();
                    const cells = [];

                    // Blank leading days
                    for (let b = 0; b < firstDayOfMonth; b++) {
                      cells.push(<div key={`blank-${b}`} className="min-h-[90px] bg-gray-50/50 rounded-xl border border-transparent"></div>);
                    }

                    // Month days
                    for (let day = 1; day <= daysInMonth; day++) {
                      const curDate = new Date(year, month, day);
                      const curKey = formatDateKey(curDate);
                      const isToday = curKey === todayKey;
                      const isSelected = curKey === selectedDateKey;
                      const dayAppts = filteredAppointments.filter(a => formatDateKey(new Date(a.date)) === curKey);

                      cells.push(
                        <div
                          key={day}
                          onClick={() => {
                            setSelectedDate(curDate);
                            setViewMode('day');
                          }}
                          className={`min-h-[100px] p-2 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                            isSelected ? 'border-primary bg-primary/5' :
                            isToday ? 'border-blue-300 bg-blue-50/30' :
                            'border-gray-100 bg-white hover:border-gray-300 hover:shadow-sm'
                          }`}
                        >
                          <div className="flex justify-between items-center">
                            <span className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                              isToday ? 'bg-primary text-white' : 'text-gray-700'
                            }`}>
                              {day}
                            </span>
                            {dayAppts.length > 0 && (
                              <span className="text-[10px] font-semibold bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded-full">
                                {dayAppts.length}
                              </span>
                            )}
                          </div>
                          <div className="space-y-1 my-1 overflow-hidden">
                            {dayAppts.slice(0, 2).map((a) => {
                              const sStyle = STATUS_COLORS[a.status] || STATUS_COLORS.Pending;
                              const cName = typeof a.customerId === 'object' ? (a.customerId as AppointmentCustomer).name : 'Client';
                              return (
                                <div key={a._id} className={`text-[10px] px-1.5 py-0.5 rounded truncate font-medium ${sStyle.bg} ${sStyle.text}`}>
                                  {formatTime12h(a.startTime)} {cName}
                                </div>
                              );
                            })}
                            {dayAppts.length > 2 && (
                              <div className="text-[10px] text-gray-500 font-medium px-1">
                                +{dayAppts.length - 2} more
                              </div>
                            )}
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] text-gray-400 hover:text-primary font-medium">+ Add</span>
                          </div>
                        </div>
                      );
                    }

                    return cells;
                  })()}
                </div>
              </div>
            )}

            {/* 4. LIST VIEW */}
            {viewMode === 'list' && (
              <div className="overflow-x-auto">
                {filteredAppointments.length === 0 ? (
                  <div className="p-16 text-center text-gray-500 space-y-2">
                    <ListFilter size={32} className="mx-auto text-gray-400" />
                    <p className="font-semibold text-base text-gray-800">No appointments found</p>
                    <p className="text-xs">No records matched your active filters or search parameters.</p>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Date & Time</th>
                        <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Customer</th>
                        <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Service</th>
                        <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Staff</th>
                        <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Price</th>
                        <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredAppointments.map((appt) => {
                        const cust = typeof appt.customerId === 'object' ? (appt.customerId as AppointmentCustomer) : null;
                        const srv = typeof appt.serviceId === 'object' ? (appt.serviceId as AppointmentService) : null;
                        const stf = typeof appt.staffId === 'object' ? (appt.staffId as AppointmentStaff) : null;
                        const statusStyle = STATUS_COLORS[appt.status] || STATUS_COLORS.Pending;
                        const apptDate = new Date(appt.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

                        return (
                          <tr key={appt._id} className="hover:bg-gray-50/70 transition-colors">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <p className="text-sm font-bold text-gray-900">{formatTime12h(appt.startTime)}</p>
                              <p className="text-xs text-gray-500">{apptDate} ({appt.duration}m)</p>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <p className="text-sm font-semibold text-gray-900">{cust?.name || '—'}</p>
                              <p className="text-xs text-gray-500 font-mono">{cust?.phone || ''}</p>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="text-sm font-medium text-gray-800">{srv?.name || '—'}</span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="text-sm text-gray-700">{stf?.name || '—'}</span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap font-semibold text-sm text-gray-900">
                              ₹{appt.price}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}>
                                <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${statusStyle.dot}`}></span>
                                {appt.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm space-x-2">
                              <button
                                onClick={() => {
                                  setSelectedAppointment(appt);
                                  setIsDetailsModalOpen(true);
                                }}
                                className="text-primary hover:text-primary/80 font-semibold text-xs px-2.5 py-1.5 rounded-lg hover:bg-primary/5 transition-colors"
                              >
                                View
                              </button>
                              <button
                                onClick={() => handleOpenEditModal(appt)}
                                className="text-gray-600 hover:text-gray-900 font-semibold text-xs px-2.5 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                              >
                                Edit
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL: BOOK / EDIT APPOINTMENT */}
      {/* ========================================================================= */}
      {isBookingModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 max-w-xl w-full p-6 md:p-8 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsBookingModalOpen(false)}
              className="absolute top-6 right-6 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <X size={20} />
            </button>

            <div className="flex items-center space-x-3 mb-6">
              <div className="p-3 bg-primary/10 rounded-2xl text-primary">
                <CalendarIcon size={24} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {isEditing ? 'Edit Appointment' : 'Book New Appointment'}
                </h2>
                <p className="text-xs text-gray-500">Select customer, service, staff, and time slot.</p>
              </div>
            </div>

            {/* Conflict / Availability Alert Banner */}
            {checkingAvailability ? (
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center space-x-2 text-xs text-blue-700">
                <RefreshCw size={14} className="animate-spin text-blue-600" />
                <span>Checking staff availability...</span>
              </div>
            ) : availabilityWarning ? (
              <div className="mb-4 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start space-x-2 text-xs text-rose-800">
                <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">{availabilityWarning}</p>
                  <p className="text-[11px] text-rose-600 mt-0.5">Please choose a different time slot or another staff member.</p>
                </div>
              </div>
            ) : null}

            <form onSubmit={handleSaveAppointment} className="space-y-4">
              {/* Customer Selector */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Customer <span className="text-rose-500">*</span>
                </label>
                {customers.length === 0 ? (
                  <p className="text-xs text-amber-600 p-2 bg-amber-50 rounded-lg">
                    No customers found. Please add a customer from the Customers tab first.
                  </p>
                ) : (
                  <select
                    required
                    value={formCustomerId}
                    onChange={(e) => setFormCustomerId(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-800"
                  >
                    <option value="">Select a Customer</option>
                    {customers.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name} ({c.phone})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Service & Staff Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Service Selector */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Service <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={formServiceId}
                    onChange={(e) => handleServiceChange(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-800"
                  >
                    <option value="">Select a Service</option>
                    {services.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name} — ₹{s.price} ({s.duration}m)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Staff Selector */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Staff Member <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={formStaffId}
                    onChange={(e) => setFormStaffId(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-800"
                  >
                    <option value="">Select Staff</option>
                    {staffList.map((stf) => (
                      <option key={stf._id} value={stf._id}>
                        {stf.name} ({stf.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Date & Start Time Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Start Time <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={formStartTime}
                    onChange={(e) => setFormStartTime(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-800"
                  >
                    {TIME_SLOTS.map((t) => (
                      <option key={t} value={t}>
                        {formatTime12h(t)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Duration, Price, & Status */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Duration (min)
                  </label>
                  <input
                    type="number"
                    min="5"
                    step="5"
                    value={formDuration}
                    onChange={(e) => setFormDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-gray-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formPrice}
                    onChange={(e) => setFormPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-gray-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as AppointmentStatus)}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-gray-800"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                    <option value="No-show">No-show</option>
                  </select>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Notes / Special Requests (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Client requested organic shampoo, VIP client"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-800"
                ></textarea>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsBookingModalOpen(false)}
                  className="px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting || !!availabilityWarning}
                  className="px-6 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl shadow-md hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 flex items-center space-x-2"
                >
                  {formSubmitting && <RefreshCw size={16} className="animate-spin" />}
                  <span>{isEditing ? 'Update Appointment' : 'Book Appointment'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: APPOINTMENT DETAILS & STATUS LIFECYCLE */}
      {/* ========================================================================= */}
      {isDetailsModalOpen && selectedAppointment && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 max-w-lg w-full p-6 md:p-8 relative">
            <button
              onClick={() => setIsDetailsModalOpen(false)}
              className="absolute top-6 right-6 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <X size={20} />
            </button>

            {(() => {
              const cust = typeof selectedAppointment.customerId === 'object' ? (selectedAppointment.customerId as AppointmentCustomer) : null;
              const srv = typeof selectedAppointment.serviceId === 'object' ? (selectedAppointment.serviceId as AppointmentService) : null;
              const stf = typeof selectedAppointment.staffId === 'object' ? (selectedAppointment.staffId as AppointmentStaff) : null;
              const statusStyle = STATUS_COLORS[selectedAppointment.status] || STATUS_COLORS.Pending;
              const dateFormatted = new Date(selectedAppointment.date).toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric'
              });

              return (
                <div className="space-y-6">
                  {/* Top Badge & Header */}
                  <div>
                    <div className="flex items-center space-x-2 mb-2">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}>
                        <span className={`w-2 h-2 rounded-full mr-2 ${statusStyle.dot}`}></span>
                        {selectedAppointment.status}
                      </span>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900">{srv?.name || 'Service Booking'}</h2>
                    <p className="text-sm text-gray-500">{dateFormatted}</p>
                  </div>

                  {/* Details Card */}
                  <div className="bg-gray-50/80 rounded-2xl p-5 border border-gray-100 space-y-4">
                    {/* Customer */}
                    <div className="flex items-center justify-between pb-3 border-b border-gray-200/60">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center">
                          {cust?.name ? cust.name[0] : 'C'}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-900">{cust?.name || 'Customer'}</p>
                          <p className="text-xs text-gray-500">{cust?.phone}</p>
                        </div>
                      </div>
                      {cust?.phone && (
                        <a
                          href={`tel:${cust.phone}`}
                          className="p-2 bg-white rounded-xl border border-gray-200 text-primary hover:bg-primary/5 transition-colors"
                          title="Call customer"
                        >
                          <Phone size={16} />
                        </a>
                      )}
                    </div>

                    {/* Schedule Time & Staff */}
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <p className="text-gray-400 font-medium uppercase tracking-wider text-[10px]">Time Slot</p>
                        <p className="text-sm font-bold text-gray-800 mt-0.5">
                          {formatTime12h(selectedAppointment.startTime)} – {formatTime12h(calculateEndTime(selectedAppointment.startTime, selectedAppointment.duration))}
                        </p>
                        <p className="text-gray-500 text-[11px]">{selectedAppointment.duration} minutes</p>
                      </div>

                      <div>
                        <p className="text-gray-400 font-medium uppercase tracking-wider text-[10px]">Staff Assigned</p>
                        <p className="text-sm font-bold text-gray-800 mt-0.5">{stf?.name || 'Staff'}</p>
                        <p className="text-gray-500 text-[11px]">{stf?.role || 'Stylist'}</p>
                      </div>
                    </div>

                    {/* Price & Category */}
                    <div className="grid grid-cols-2 gap-4 text-xs pt-3 border-t border-gray-200/60">
                      <div>
                        <p className="text-gray-400 font-medium uppercase tracking-wider text-[10px]">Total Price</p>
                        <p className="text-lg font-bold text-gray-900 mt-0.5">₹{selectedAppointment.price}</p>
                      </div>
                      <div>
                        <p className="text-gray-400 font-medium uppercase tracking-wider text-[10px]">Category</p>
                        <p className="text-sm font-semibold text-gray-700 mt-0.5">{srv?.category || 'General'}</p>
                      </div>
                    </div>

                    {/* Notes */}
                    {selectedAppointment.notes && (
                      <div className="pt-3 border-t border-gray-200/60 text-xs">
                        <p className="text-gray-400 font-medium uppercase tracking-wider text-[10px]">Notes</p>
                        <p className="text-gray-700 mt-0.5 italic">"{selectedAppointment.notes}"</p>
                      </div>
                    )}
                  </div>

                  {/* Status Actions */}
                  <div>
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Change Status</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button
                        onClick={() => handleStatusChange(selectedAppointment._id, 'Confirmed')}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                          selectedAppointment.status === 'Confirmed'
                            ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                            : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                        }`}
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => handleStatusChange(selectedAppointment._id, 'Completed')}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                          selectedAppointment.status === 'Completed'
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        Complete
                      </button>
                      <button
                        onClick={() => handleStatusChange(selectedAppointment._id, 'Cancelled')}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                          selectedAppointment.status === 'Cancelled'
                            ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                            : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                        }`}
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleStatusChange(selectedAppointment._id, 'No-show')}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                          selectedAppointment.status === 'No-show'
                            ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                            : 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
                        }`}
                      >
                        No-show
                      </button>
                    </div>
                  </div>

                  {/* Footer Actions: Edit & Delete */}
                  <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                    <button
                      onClick={() => handleDeleteAppointment(selectedAppointment._id)}
                      className="flex items-center space-x-1.5 text-xs font-semibold text-rose-600 hover:text-rose-800 p-2 hover:bg-rose-50 rounded-xl transition-colors"
                    >
                      <Trash2 size={16} />
                      <span>Delete</span>
                    </button>

                    <button
                      onClick={() => handleOpenEditModal(selectedAppointment)}
                      className="flex items-center space-x-1.5 px-5 py-2.5 bg-gray-900 text-white text-xs font-semibold rounded-xl hover:bg-gray-800 transition-colors shadow-sm"
                    >
                      <Edit3 size={16} />
                      <span>Edit Appointment</span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};

export default Appointments;
