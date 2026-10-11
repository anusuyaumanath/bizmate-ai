import React, { useState, useEffect, useMemo } from 'react';
import { 
  UserCheck, 
  Plus, 
  Search, 
  Edit3, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Clock, 
  Phone, 
  Mail, 
  RefreshCw, 
  X, 
  Check
} from 'lucide-react';
import { 
  staffApi, 
  type Staff, 
  type WeeklySchedule, 
  DEFAULT_WEEKLY_SCHEDULE 
} from '../api/staff';
import type { Appointment } from '../api/appointments';

const DAYS_OF_WEEK: Array<keyof WeeklySchedule> = [
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'
];

const ROLE_PRESETS = [
  'Senior Stylist',
  'Hair Stylist',
  'Color Specialist',
  'Skin & Spa Therapist',
  'Makeup Artist',
  'Nail Artist',
  'Salon Assistant',
  'Branch Manager'
];

// Helper to format time string "09:00" -> "9:00 AM"
const formatTime12h = (time24: string): string => {
  if (!time24) return '';
  const [hStr, mStr] = time24.split(':');
  let h = parseInt(hStr, 10);
  const m = mStr || '00';
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
};

export const StaffPage: React.FC = () => {
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [selectedStaffProfile, setSelectedStaffProfile] = useState<Staff | null>(null);
  const [staffAppointments, setStaffAppointments] = useState<Appointment[]>([]);
  const [loadingProfileAppts, setLoadingProfileAppts] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [staffToDelete, setStaffToDelete] = useState<Staff | null>(null);

  // Form State
  const [formName, setFormName] = useState('');
  const [formRole, setFormRole] = useState('Hair Stylist');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formSpecialization, setFormSpecialization] = useState('');
  const [formIsActive, setFormIsActive] = useState(true);
  const [formSchedule, setFormSchedule] = useState<WeeklySchedule>(DEFAULT_WEEKLY_SCHEDULE);
  const [formSubmitting, setFormSubmitting] = useState(false);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const fetchStaff = async () => {
    try {
      setLoading(true);
      const data = await staffApi.getStaff({ status: 'all' });
      setStaffList(data);
    } catch (err: any) {
      showToast(err.message || 'Failed to load staff team', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  // Filtered staff
  const filteredStaff = useMemo(() => {
    return staffList.filter(s => {
      const matchesSearch = !searchQuery || 
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        (s.role && s.role.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (s.specialization && s.specialization.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (s.phone && s.phone.includes(searchQuery)) ||
        (s.email && s.email.toLowerCase().includes(searchQuery.toLowerCase()));

      if (!matchesSearch) return false;
      if (roleFilter !== 'all' && s.role !== roleFilter) return false;
      if (statusFilter === 'active' && !s.isActive) return false;
      if (statusFilter === 'inactive' && s.isActive) return false;

      return true;
    });
  }, [staffList, searchQuery, roleFilter, statusFilter]);

  // Statistics
  const stats = useMemo(() => {
    const total = staffList.length;
    const active = staffList.filter(s => s.isActive).length;
    const inactive = staffList.filter(s => !s.isActive).length;
    return { total, active, inactive };
  }, [staffList]);

  // Parse working schedule helper
  const parseSchedule = (scheduleData: any): WeeklySchedule => {
    if (!scheduleData) return DEFAULT_WEEKLY_SCHEDULE;
    if (typeof scheduleData === 'string') {
      try {
        return { ...DEFAULT_WEEKLY_SCHEDULE, ...JSON.parse(scheduleData) };
      } catch {
        return DEFAULT_WEEKLY_SCHEDULE;
      }
    }
    return { ...DEFAULT_WEEKLY_SCHEDULE, ...scheduleData };
  };

  // Open Add Modal
  const handleOpenAddModal = () => {
    setEditingStaff(null);
    setFormName('');
    setFormRole('Hair Stylist');
    setFormPhone('');
    setFormEmail('');
    setFormSpecialization('');
    setFormIsActive(true);
    setFormSchedule(DEFAULT_WEEKLY_SCHEDULE);
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (staff: Staff) => {
    setEditingStaff(staff);
    setFormName(staff.name);
    setFormRole(staff.role || 'Hair Stylist');
    setFormPhone(staff.phone || '');
    setFormEmail(staff.email || '');
    setFormSpecialization(staff.specialization || '');
    setFormIsActive(staff.isActive);
    setFormSchedule(parseSchedule(staff.workingHours));
    setIsProfileModalOpen(false);
    setIsModalOpen(true);
  };

  // Open Profile Modal & Fetch assigned bookings
  const handleOpenProfileModal = async (staff: Staff) => {
    setSelectedStaffProfile(staff);
    setIsProfileModalOpen(true);
    try {
      setLoadingProfileAppts(true);
      const [detailedStaff, appts] = await Promise.all([
        staffApi.getStaffById(staff._id),
        staffApi.getStaffAppointments(staff._id)
      ]);
      setSelectedStaffProfile(detailedStaff);
      setStaffAppointments(appts);
    } catch (err: any) {
      console.error('Failed to load profile details:', err);
    } finally {
      setLoadingProfileAppts(false);
    }
  };

  // Schedule day change handler
  const handleDayToggle = (day: keyof WeeklySchedule) => {
    setFormSchedule(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        isWorking: !prev[day].isWorking
      }
    }));
  };

  const handleDayTimeChange = (day: keyof WeeklySchedule, field: 'startTime' | 'endTime', value: string) => {
    setFormSchedule(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value
      }
    }));
  };

  // Form Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formRole.trim()) {
      showToast('Name and Role are required', 'error');
      return;
    }

    // Validate that for all working days, end time is after start time
    for (const day of DAYS_OF_WEEK) {
      const d = formSchedule[day];
      if (d.isWorking && d.startTime && d.endTime) {
        const [sh, sm] = d.startTime.split(':').map(Number);
        const [eh, em] = d.endTime.split(':').map(Number);
        const startMins = sh * 60 + sm;
        const endMins = eh * 60 + em;
        if (endMins <= startMins) {
          showToast(`Invalid schedule on ${day.toUpperCase()}: End time must be after start time.`, 'error');
          return;
        }
      }
    }

    try {
      setFormSubmitting(true);
      if (editingStaff) {
        const updated = await staffApi.updateStaff(editingStaff._id, {
          name: formName.trim(),
          role: formRole.trim(),
          phone: formPhone.trim(),
          email: formEmail.trim(),
          specialization: formSpecialization.trim(),
          workingHours: formSchedule,
          isActive: formIsActive
        });
        setStaffList(prev => prev.map(s => s._id === updated._id ? updated : s));
        showToast('Staff member updated successfully.', 'success');
      } else {
        const created = await staffApi.createStaff({
          name: formName.trim(),
          role: formRole.trim(),
          phone: formPhone.trim(),
          email: formEmail.trim(),
          specialization: formSpecialization.trim(),
          workingHours: formSchedule,
          isActive: formIsActive
        });
        setStaffList(prev => [...prev, created]);
        showToast('Staff member added successfully.', 'success');
      }
      setIsModalOpen(false);
    } catch (err: any) {
      showToast(err.message || 'Failed to save staff member', 'error');
    } finally {
      setFormSubmitting(false);
    }
  };

  // Toggle Status
  const handleToggleStatus = async (staff: Staff) => {
    try {
      const updated = await staffApi.updateStaff(staff._id, { isActive: !staff.isActive });
      setStaffList(prev => prev.map(s => s._id === staff._id ? updated : s));
      showToast(`Staff "${staff.name}" marked as ${updated.isActive ? 'Active' : 'Inactive'}.`, 'info');
    } catch (err: any) {
      showToast(err.message || 'Failed to toggle status', 'error');
    }
  };

  // Delete
  const handleConfirmDelete = async () => {
    if (!staffToDelete) return;
    try {
      const res = await staffApi.deleteStaff(staffToDelete._id);
      if (res.softDeleted) {
        setStaffList(prev => prev.map(s => s._id === staffToDelete._id ? { ...s, isActive: false } : s));
        showToast('Staff member has past appointments; marked inactive instead of deleting.', 'info');
      } else {
        setStaffList(prev => prev.filter(s => s._id !== staffToDelete._id));
        showToast('Staff member deleted successfully.', 'success');
      }
      setIsDeleteModalOpen(false);
      setStaffToDelete(null);
    } catch (err: any) {
      showToast(err.message || 'Failed to delete staff member', 'error');
    }
  };

  // Working days string summary
  const getWorkingDaysSummary = (scheduleData: any): string => {
    const s = parseSchedule(scheduleData);
    const workingDays = DAYS_OF_WEEK.filter(d => s[d]?.isWorking);
    if (workingDays.length === 7) return 'Mon – Sun (All 7 Days)';
    if (workingDays.length === 6 && !s.sunday?.isWorking) return 'Mon – Sat';
    if (workingDays.length === 5 && !s.saturday?.isWorking && !s.sunday?.isWorking) return 'Mon – Fri';
    if (workingDays.length === 0) return 'No active shift days';
    return workingDays.map(d => d.slice(0, 3).toUpperCase()).join(', ');
  };

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Toast Notification */}
      {notification && (
        <div className={`fixed top-6 right-6 z-50 flex items-center space-x-3 px-5 py-3 rounded-xl shadow-lg border backdrop-blur-md transition-all ${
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
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">Staff</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage your team and their availability schedule.</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => fetchStaff()}
            className="p-2.5 text-gray-500 hover:text-gray-800 hover:bg-gray-100 rounded-xl border border-gray-200 transition-colors"
            title="Refresh staff"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={handleOpenAddModal}
            className="flex items-center space-x-2 px-5 py-2.5 bg-primary text-white rounded-xl font-semibold shadow-md hover:bg-primary/90 transition-all active:scale-95"
          >
            <Plus size={20} />
            <span>Add Staff</span>
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-primary/10 rounded-xl text-primary font-bold">
            <UserCheck size={22} />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">Total Staff Team</p>
            <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600 font-bold">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">Active Members</p>
            <p className="text-2xl font-bold text-emerald-700">{stats.active}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-gray-100 rounded-xl text-gray-500 font-bold">
            <XCircle size={22} />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">Inactive / On Leave</p>
            <p className="text-2xl font-bold text-gray-700">{stats.inactive}</p>
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Search staff name, role, specialization..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          />
        </div>

        <div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-700"
          >
            <option value="all">All Roles</option>
            {ROLE_PRESETS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-700"
          >
            <option value="all">All Statuses (Active & Inactive)</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Staff List View */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 text-center text-gray-500 space-y-3">
            <RefreshCw size={28} className="animate-spin mx-auto text-primary" />
            <p className="font-medium text-sm">Loading staff members...</p>
          </div>
        ) : filteredStaff.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-primary">
              <UserCheck size={24} />
            </div>
            <p className="text-gray-900 font-semibold text-base">No staff members found</p>
            <p className="text-gray-500 text-xs max-w-sm mx-auto">
              {staffList.length === 0
                ? 'Your team roster is empty. Click "+ Add Staff" to add stylists and team members.'
                : 'No staff match your search or filter parameters.'}
            </p>
            {staffList.length === 0 && (
              <button
                onClick={handleOpenAddModal}
                className="mt-2 px-4 py-2 bg-primary text-white rounded-xl text-xs font-semibold hover:bg-primary/90 transition-colors shadow-sm"
              >
                + Add First Staff Member
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Member</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Role & Specialization</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Contact</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Working Schedule</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredStaff.map((staff) => {
                    const initials = staff.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
                    return (
                      <tr key={staff._id} className="hover:bg-gray-50/70 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary font-bold flex items-center justify-center text-sm shadow-sm">
                              {initials}
                            </div>
                            <div>
                              <p className="font-bold text-sm text-gray-900">{staff.name}</p>
                              <span className="text-xs text-gray-500">{staff.role}</span>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="space-y-1">
                            <p className="text-sm font-semibold text-gray-800">{staff.role}</p>
                            {staff.specialization ? (
                              <span className="inline-block text-[11px] font-medium bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md">
                                {staff.specialization}
                              </span>
                            ) : (
                              <span className="text-xs text-gray-400">All services</span>
                            )}
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="space-y-1 text-xs text-gray-600">
                            {staff.phone && (
                              <p className="flex items-center space-x-1.5 font-mono">
                                <Phone size={12} className="text-gray-400" />
                                <span>{staff.phone}</span>
                              </p>
                            )}
                            {staff.email && (
                              <p className="flex items-center space-x-1.5">
                                <Mail size={12} className="text-gray-400" />
                                <span>{staff.email}</span>
                              </p>
                            )}
                            {!staff.phone && !staff.email && <span className="text-gray-400">—</span>}
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-1.5 text-xs text-gray-700 font-medium">
                            <Clock size={14} className="text-gray-400 shrink-0" />
                            <span>{getWorkingDaysSummary(staff.workingHours)}</span>
                          </div>
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap">
                          <button
                            onClick={() => handleToggleStatus(staff)}
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold transition-all ${
                              staff.isActive
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-gray-100 text-gray-600 border border-gray-200 hover:bg-gray-200'
                            }`}
                            title="Click to toggle status"
                          >
                            <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${staff.isActive ? 'bg-emerald-500' : 'bg-gray-400'}`}></span>
                            {staff.isActive ? 'Active' : 'Inactive'}
                          </button>
                        </td>

                        <td className="px-6 py-4 whitespace-nowrap text-right space-x-2">
                          <button
                            onClick={() => handleOpenProfileModal(staff)}
                            className="text-primary hover:text-primary/80 font-semibold text-xs px-2.5 py-1.5 rounded-lg hover:bg-primary/5 transition-colors"
                          >
                            View
                          </button>
                          <button
                            onClick={() => handleOpenEditModal(staff)}
                            className="text-gray-600 hover:text-gray-900 font-semibold text-xs px-2.5 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => {
                              setStaffToDelete(staff);
                              setIsDeleteModalOpen(true);
                            }}
                            className="text-rose-600 hover:text-rose-800 font-semibold text-xs px-2.5 py-1.5 rounded-lg hover:bg-rose-50 transition-colors"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards View */}
            <div className="md:hidden divide-y divide-gray-100">
              {filteredStaff.map((staff) => {
                const initials = staff.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
                return (
                  <div key={staff._id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary font-bold flex items-center justify-center text-sm shadow-sm">
                          {initials}
                        </div>
                        <div>
                          <p className="font-bold text-sm text-gray-900">{staff.name}</p>
                          <p className="text-xs text-gray-500">{staff.role}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleToggleStatus(staff)}
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          staff.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {staff.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </div>

                    <div className="space-y-1 text-xs text-gray-600">
                      <p className="flex items-center space-x-1.5">
                        <Clock size={12} className="text-gray-400" />
                        <span>{getWorkingDaysSummary(staff.workingHours)}</span>
                      </p>
                      {staff.specialization && (
                        <p className="text-[11px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded w-fit">
                          Spec: {staff.specialization}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-end space-x-3 pt-2 border-t border-gray-100 text-xs">
                      <button
                        onClick={() => handleOpenProfileModal(staff)}
                        className="text-primary font-semibold px-2 py-1 hover:bg-primary/5 rounded"
                      >
                        View Profile
                      </button>
                      <button
                        onClick={() => handleOpenEditModal(staff)}
                        className="text-gray-700 font-semibold px-2 py-1 hover:bg-gray-100 rounded"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          setStaffToDelete(staff);
                          setIsDeleteModalOpen(true);
                        }}
                        className="text-rose-600 font-semibold px-2 py-1 hover:bg-rose-50 rounded"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL: ADD / EDIT STAFF */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 max-w-2xl w-full p-6 md:p-8 relative max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-6 right-6 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <X size={20} />
            </button>

            <div className="flex items-center space-x-3 mb-6">
              <div className="p-3 bg-primary/10 rounded-2xl text-primary">
                <UserCheck size={24} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {editingStaff ? 'Edit Staff Member' : 'Add New Staff Member'}
                </h2>
                <p className="text-xs text-gray-500">Configure team member profile and weekly working hours schedule.</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Name & Role */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Priya Sharma"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Role / Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    list="rolePresets"
                    placeholder="e.g. Senior Stylist"
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-800"
                  />
                  <datalist id="rolePresets">
                    {ROLE_PRESETS.map((r) => (
                      <option key={r} value={r} />
                    ))}
                  </datalist>
                </div>
              </div>

              {/* Specialization, Phone & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Specialization
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Keratin, Bridal"
                    value={formSpecialization}
                    onChange={(e) => setFormSpecialization(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Phone
                  </label>
                  <input
                    type="tel"
                    placeholder="e.g. +91 98765 43210"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-800 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. priya@salon.com"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-800"
                  />
                </div>
              </div>

              {/* Weekly Working Schedule Editor */}
              <div className="pt-3 border-t border-gray-100">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">Weekly Working Schedule</h3>
                    <p className="text-xs text-gray-500">Appointments will only be allowed during these working hours.</p>
                  </div>
                </div>

                <div className="space-y-2 bg-gray-50/80 p-4 rounded-2xl border border-gray-200">
                  {DAYS_OF_WEEK.map((day) => {
                    const dayConfig = formSchedule[day];
                    const capitalized = day.charAt(0).toUpperCase() + day.slice(1);

                    return (
                      <div key={day} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 bg-white rounded-xl border border-gray-100">
                        <div className="flex items-center space-x-3 w-36">
                          <button
                            type="button"
                            onClick={() => handleDayToggle(day)}
                            className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${
                              dayConfig.isWorking ? 'bg-primary text-white' : 'bg-gray-200 text-gray-400'
                            }`}
                          >
                            {dayConfig.isWorking && <Check size={14} />}
                          </button>
                          <span className={`text-xs font-semibold ${dayConfig.isWorking ? 'text-gray-900' : 'text-gray-400'}`}>
                            {capitalized}
                          </span>
                        </div>

                        {dayConfig.isWorking ? (
                          <div className="flex items-center space-x-2 text-xs">
                            <span className="text-gray-400 text-[11px]">From</span>
                            <input
                              type="time"
                              required
                              value={dayConfig.startTime}
                              onChange={(e) => handleDayTimeChange(day, 'startTime', e.target.value)}
                              className="px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs font-mono text-gray-800 bg-gray-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                            <span className="text-gray-400 text-[11px]">To</span>
                            <input
                              type="time"
                              required
                              value={dayConfig.endTime}
                              onChange={(e) => handleDayTimeChange(day, 'endTime', e.target.value)}
                              className="px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs font-mono text-gray-800 bg-gray-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400 font-semibold italic px-2">Scheduled Day Off</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Active Status */}
              <div className="flex items-center justify-between p-3.5 bg-gray-50 rounded-2xl border border-gray-100">
                <div>
                  <p className="text-sm font-semibold text-gray-800">Active Staff Member</p>
                  <p className="text-xs text-gray-500">Enable booking in appointment calendar.</p>
                </div>
                <input
                  type="checkbox"
                  checked={formIsActive}
                  onChange={(e) => setFormIsActive(e.target.checked)}
                  className="w-5 h-5 accent-primary rounded cursor-pointer"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-6 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl shadow-md hover:bg-primary/90 transition-all disabled:opacity-50 active:scale-95 flex items-center space-x-2"
                >
                  {formSubmitting && <RefreshCw size={16} className="animate-spin" />}
                  <span>{editingStaff ? 'Update Staff' : 'Add Staff Member'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: STAFF PROFILE & PERFORMANCE VIEW */}
      {/* ========================================================================= */}
      {isProfileModalOpen && selectedStaffProfile && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 max-w-2xl w-full p-6 md:p-8 relative max-h-[90vh] overflow-y-auto space-y-6">
            <button
              onClick={() => setIsProfileModalOpen(false)}
              className="absolute top-6 right-6 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <X size={20} />
            </button>

            {/* Profile Header */}
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-3xl bg-primary/10 text-primary font-bold text-2xl flex items-center justify-center shadow-inner">
                {selectedStaffProfile.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="text-2xl font-bold text-gray-900">{selectedStaffProfile.name}</h2>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    selectedStaffProfile.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {selectedStaffProfile.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-sm font-medium text-gray-600">{selectedStaffProfile.role}</p>
                {selectedStaffProfile.specialization && (
                  <p className="text-xs text-primary font-medium mt-0.5">Specialty: {selectedStaffProfile.specialization}</p>
                )}
              </div>
            </div>

            {/* Lifetime Performance Statistics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 text-center">
                <p className="text-[11px] font-semibold text-gray-500 uppercase">Total Bookings</p>
                <p className="text-xl font-bold text-gray-900 mt-1">
                  {selectedStaffProfile.stats?.totalAppointments || 0}
                </p>
              </div>

              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 text-center">
                <p className="text-[11px] font-semibold text-emerald-600 uppercase">Completed</p>
                <p className="text-xl font-bold text-emerald-700 mt-1">
                  {selectedStaffProfile.stats?.completedAppointments || 0}
                </p>
              </div>

              <div className="p-4 bg-rose-50 rounded-2xl border border-rose-100 text-center">
                <p className="text-[11px] font-semibold text-rose-600 uppercase">Cancelled</p>
                <p className="text-xl font-bold text-rose-700 mt-1">
                  {selectedStaffProfile.stats?.cancelledAppointments || 0}
                </p>
              </div>

              <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 text-center">
                <p className="text-[11px] font-semibold text-blue-600 uppercase">Revenue</p>
                <p className="text-xl font-bold text-blue-700 mt-1">
                  ₹{(selectedStaffProfile.stats?.revenueGenerated || 0).toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            {/* Working Schedule Summary */}
            <div className="p-4 bg-gray-50/80 rounded-2xl border border-gray-100 space-y-2">
              <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Weekly Shift Schedule</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {DAYS_OF_WEEK.map((day) => {
                  const s = parseSchedule(selectedStaffProfile.workingHours)[day];
                  const cap = day.charAt(0).toUpperCase() + day.slice(1, 3);
                  return (
                    <div key={day} className="p-2 bg-white rounded-xl border border-gray-100">
                      <p className="font-bold text-gray-700">{cap}</p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        {s?.isWorking ? `${formatTime12h(s.startTime)} - ${formatTime12h(s.endTime)}` : 'Off'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Assigned Appointments History */}
            <div>
              <h3 className="text-sm font-bold text-gray-900 mb-3">Assigned Appointments ({staffAppointments.length})</h3>
              {loadingProfileAppts ? (
                <div className="p-8 text-center text-gray-500 text-xs">Loading appointments...</div>
              ) : staffAppointments.length === 0 ? (
                <p className="text-xs text-gray-500 p-4 bg-gray-50 rounded-xl text-center">
                  No appointments scheduled for this staff member yet.
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {staffAppointments.slice(0, 10).map((appt) => {
                    const custName = typeof appt.customerId === 'object' ? appt.customerId.name : 'Customer';
                    const srvName = typeof appt.serviceId === 'object' ? appt.serviceId.name : 'Service';
                    const apptDate = new Date(appt.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                    return (
                      <div key={appt._id} className="p-3 bg-gray-50/80 rounded-xl border border-gray-100 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-gray-900">{custName}</span>
                          <span className="text-gray-400 mx-2">•</span>
                          <span className="text-gray-600">{srvName}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="font-mono text-gray-500">{apptDate} at {formatTime12h(appt.startTime)}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700">
                            {appt.status}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer Action */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
              <button
                onClick={() => handleOpenEditModal(selectedStaffProfile)}
                className="flex items-center space-x-2 px-5 py-2.5 bg-gray-900 text-white text-xs font-semibold rounded-xl hover:bg-gray-800 transition-colors shadow-sm"
              >
                <Edit3 size={14} />
                <span>Edit Profile & Schedule</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: DELETE CONFIRMATION */}
      {/* ========================================================================= */}
      {isDeleteModalOpen && staffToDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 max-w-md w-full p-6 space-y-4">
            <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl w-fit">
              <AlertCircle size={28} />
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-900">Remove "{staffToDelete.name}"?</h3>
              <p className="text-xs text-gray-500 mt-1">
                If this staff member has past or upcoming appointments, they will be safely marked Inactive to protect your calendar history.
              </p>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-gray-100">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-5 py-2 bg-rose-600 text-white text-sm font-semibold rounded-xl hover:bg-rose-700 transition-colors shadow-sm"
              >
                Confirm Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StaffPage;
