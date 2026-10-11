import React, { useState, useEffect, useMemo } from 'react';
import { 
  Scissors, 
  Plus, 
  Search, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Clock, 
  Tag, 
  RefreshCw, 
  X,
  TrendingUp
} from 'lucide-react';
import { serviceApi, type Service } from '../api/services';

const DURATION_PRESETS = [15, 30, 45, 60, 90, 120];

const CATEGORY_PRESETS = [
  'Hair Care',
  'Hair Styling',
  'Facial & Skin',
  'Spa & Massage',
  'Bridal & Makeup',
  'Nails & Manicure',
  'Grooming',
  'General'
];

export const Services: React.FC = () => {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [serviceToDelete, setServiceToDelete] = useState<Service | null>(null);

  // Form State
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('Hair Care');
  const [formCustomCategory, setFormCustomCategory] = useState('');
  const [formPrice, setFormPrice] = useState<number | ''>(500);
  const [formDuration, setFormDuration] = useState<number | ''>(45);
  const [formDescription, setFormDescription] = useState('');
  const [formIsActive, setFormIsActive] = useState(true);
  const [formSubmitting, setFormSubmitting] = useState(false);

  // Toast Helper
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const fetchServices = async () => {
    try {
      setLoading(true);
      const data = await serviceApi.getServices({ status: 'all' });
      setServices(data);
    } catch (err: any) {
      showToast(err.message || 'Failed to load services', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  // Unique Categories from actual data + presets
  const availableCategories = useMemo(() => {
    const cats = new Set<string>(CATEGORY_PRESETS);
    services.forEach(s => {
      if (s.category) cats.add(s.category);
    });
    return Array.from(cats);
  }, [services]);

  // Filtered Services
  const filteredServices = useMemo(() => {
    return services.filter(s => {
      const matchesSearch = !searchQuery || 
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        (s.description && s.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (s.category && s.category.toLowerCase().includes(searchQuery.toLowerCase()));

      if (!matchesSearch) return false;
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      if (statusFilter === 'active' && !s.isActive) return false;
      if (statusFilter === 'inactive' && s.isActive) return false;

      return true;
    });
  }, [services, searchQuery, categoryFilter, statusFilter]);

  // Statistics
  const stats = useMemo(() => {
    const total = services.length;
    const active = services.filter(s => s.isActive).length;
    const inactive = services.filter(s => !s.isActive).length;
    const avgPrice = total > 0 ? Math.round(services.reduce((acc, s) => acc + (s.price || 0), 0) / total) : 0;
    return { total, active, inactive, avgPrice };
  }, [services]);

  // Open Add Modal
  const handleOpenAddModal = () => {
    setEditingService(null);
    setFormName('');
    setFormCategory('Hair Care');
    setFormCustomCategory('');
    setFormPrice(500);
    setFormDuration(45);
    setFormDescription('');
    setFormIsActive(true);
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (service: Service) => {
    setEditingService(service);
    setFormName(service.name);
    if (CATEGORY_PRESETS.includes(service.category || '')) {
      setFormCategory(service.category || 'General');
      setFormCustomCategory('');
    } else {
      setFormCategory('custom');
      setFormCustomCategory(service.category || '');
    }
    setFormPrice(service.price);
    setFormDuration(service.duration);
    setFormDescription(service.description || '');
    setFormIsActive(service.isActive);
    setIsModalOpen(true);
  };

  // Save (Create or Update)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      showToast('Service name is required', 'error');
      return;
    }
    if (formPrice === '' || formPrice < 0) {
      showToast('Price must be greater than or equal to 0', 'error');
      return;
    }
    if (formDuration === '' || formDuration <= 0) {
      showToast('Duration must be greater than 0 minutes', 'error');
      return;
    }

    const resolvedCategory = formCategory === 'custom' ? (formCustomCategory.trim() || 'General') : formCategory;

    try {
      setFormSubmitting(true);
      if (editingService) {
        const updated = await serviceApi.updateService(editingService._id, {
          name: formName.trim(),
          category: resolvedCategory,
          price: Number(formPrice),
          duration: Number(formDuration),
          description: formDescription.trim(),
          isActive: formIsActive
        });
        setServices(prev => prev.map(s => s._id === updated._id ? updated : s));
        showToast('Service updated successfully.', 'success');
      } else {
        const created = await serviceApi.createService({
          name: formName.trim(),
          category: resolvedCategory,
          price: Number(formPrice),
          duration: Number(formDuration),
          description: formDescription.trim(),
          isActive: formIsActive
        });
        setServices(prev => [...prev, created]);
        showToast('Service created successfully.', 'success');
      }
      setIsModalOpen(false);
    } catch (err: any) {
      showToast(err.message || 'Failed to save service', 'error');
    } finally {
      setFormSubmitting(false);
    }
  };

  // Toggle Active Status
  const handleToggleStatus = async (service: Service) => {
    try {
      const updated = await serviceApi.updateService(service._id, { isActive: !service.isActive });
      setServices(prev => prev.map(s => s._id === service._id ? updated : s));
      showToast(`Service "${service.name}" marked as ${updated.isActive ? 'Active' : 'Inactive'}.`, 'info');
    } catch (err: any) {
      showToast(err.message || 'Failed to update service status', 'error');
    }
  };

  // Delete Service
  const handleConfirmDelete = async () => {
    if (!serviceToDelete) return;
    try {
      const res = await serviceApi.deleteService(serviceToDelete._id);
      if (res.softDeleted) {
        setServices(prev => prev.map(s => s._id === serviceToDelete._id ? { ...s, isActive: false } : s));
        showToast('Service has existing appointments; it was deactivated instead of deleted.', 'info');
      } else {
        setServices(prev => prev.filter(s => s._id !== serviceToDelete._id));
        showToast('Service deleted successfully.', 'success');
      }
      setIsDeleteModalOpen(false);
      setServiceToDelete(null);
    } catch (err: any) {
      showToast(err.message || 'Failed to delete service', 'error');
    }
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

      {/* Header & Main Action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight">Services</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage the services your business offers, customize pricing and durations.</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => fetchServices()}
            className="p-2.5 text-gray-500 hover:text-gray-800 hover:bg-gray-100 rounded-xl border border-gray-200 transition-colors"
            title="Refresh services"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={handleOpenAddModal}
            className="flex items-center space-x-2 px-5 py-2.5 bg-primary text-white rounded-xl font-semibold shadow-md hover:bg-primary/90 transition-all active:scale-95"
          >
            <Plus size={20} />
            <span>Add Service</span>
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-primary/10 rounded-xl text-primary font-bold">
            <Scissors size={22} />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">Total Services</p>
            <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600 font-bold">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">Active Services</p>
            <p className="text-2xl font-bold text-emerald-700">{stats.active}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-gray-100 rounded-xl text-gray-500 font-bold">
            <XCircle size={22} />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">Inactive Services</p>
            <p className="text-2xl font-bold text-gray-700">{stats.inactive}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center space-x-4">
          <div className="p-3 bg-blue-50 rounded-xl text-blue-600 font-bold">
            <TrendingUp size={22} />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">Avg Service Price</p>
            <p className="text-2xl font-bold text-blue-700">₹{stats.avgPrice}</p>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Search by service name, category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          />
        </div>

        {/* Category Filter */}
        <div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-700"
          >
            <option value="all">All Categories</option>
            {availableCategories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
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

      {/* Services List / Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 text-center text-gray-500 space-y-3">
            <RefreshCw size={28} className="animate-spin mx-auto text-primary" />
            <p className="font-medium text-sm">Loading services catalog...</p>
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-primary">
              <Scissors size={24} />
            </div>
            <p className="text-gray-900 font-semibold text-base">No services found</p>
            <p className="text-gray-500 text-xs max-w-sm mx-auto">
              {services.length === 0 
                ? 'Your service catalog is empty. Click "+ Add Service" to add your salon offerings.'
                : 'No services match your active search or filters.'}
            </p>
            {services.length === 0 && (
              <button
                onClick={handleOpenAddModal}
                className="mt-2 px-4 py-2 bg-primary text-white rounded-xl text-xs font-semibold hover:bg-primary/90 transition-colors shadow-sm"
              >
                + Add First Service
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
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Service</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Category</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Duration</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Price</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredServices.map((service) => (
                    <tr key={service._id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                            service.isActive ? 'bg-primary/10 text-primary' : 'bg-gray-100 text-gray-400'
                          }`}>
                            <Scissors size={18} />
                          </div>
                          <div>
                            <p className="font-bold text-sm text-gray-900">{service.name}</p>
                            {service.description && (
                              <p className="text-xs text-gray-500 line-clamp-1 max-w-xs">{service.description}</p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                          <Tag size={12} className="mr-1 text-gray-400" />
                          {service.category || 'General'}
                        </span>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-1.5 text-xs text-gray-600 font-medium">
                          <Clock size={14} className="text-gray-400" />
                          <span>{service.duration} mins</span>
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-bold text-sm text-gray-900">₹{service.price}</span>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => handleToggleStatus(service)}
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold transition-all ${
                            service.isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                              : 'bg-gray-100 text-gray-600 border border-gray-200 hover:bg-gray-200'
                          }`}
                          title="Click to toggle status"
                        >
                          <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${service.isActive ? 'bg-emerald-500' : 'bg-gray-400'}`}></span>
                          {service.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-right space-x-2">
                        <button
                          onClick={() => handleOpenEditModal(service)}
                          className="text-gray-600 hover:text-primary font-semibold text-xs px-2.5 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => {
                            setServiceToDelete(service);
                            setIsDeleteModalOpen(true);
                          }}
                          className="text-rose-600 hover:text-rose-800 font-semibold text-xs px-2.5 py-1.5 rounded-lg hover:bg-rose-50 transition-colors"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards View */}
            <div className="md:hidden divide-y divide-gray-100">
              {filteredServices.map((service) => (
                <div key={service._id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        service.isActive ? 'bg-primary/10 text-primary' : 'bg-gray-100 text-gray-400'
                      }`}>
                        <Scissors size={18} />
                      </div>
                      <div>
                        <p className="font-bold text-sm text-gray-900">{service.name}</p>
                        <span className="inline-block text-[11px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full mt-0.5">
                          {service.category || 'General'}
                        </span>
                      </div>
                    </div>
                    <span className="font-bold text-sm text-gray-900">₹{service.price}</span>
                  </div>

                  {service.description && (
                    <p className="text-xs text-gray-600 italic">{service.description}</p>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs text-gray-500">
                    <span className="flex items-center space-x-1">
                      <Clock size={14} className="text-gray-400" />
                      <span>{service.duration} mins</span>
                    </span>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleToggleStatus(service)}
                        className={`px-2 py-0.5 rounded-full font-medium ${
                          service.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {service.isActive ? 'Active' : 'Inactive'}
                      </button>
                      <button
                        onClick={() => handleOpenEditModal(service)}
                        className="text-primary font-semibold px-2 py-1 hover:bg-primary/5 rounded"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => {
                          setServiceToDelete(service);
                          setIsDeleteModalOpen(true);
                        }}
                        className="text-rose-600 font-semibold px-2 py-1 hover:bg-rose-50 rounded"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL: ADD / EDIT SERVICE */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 max-w-lg w-full p-6 md:p-8 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-6 right-6 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <X size={20} />
            </button>

            <div className="flex items-center space-x-3 mb-6">
              <div className="p-3 bg-primary/10 rounded-2xl text-primary">
                <Scissors size={24} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {editingService ? 'Edit Service' : 'Add New Service'}
                </h2>
                <p className="text-xs text-gray-500">Configure service details, duration, and pricing.</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Service Name */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Service Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Classic Haircut, Keratin Spa"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-800"
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Category <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-800"
                >
                  {CATEGORY_PRESETS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                  <option value="custom">+ Custom Category</option>
                </select>

                {formCategory === 'custom' && (
                  <input
                    type="text"
                    required
                    placeholder="Enter custom category name"
                    value={formCustomCategory}
                    onChange={(e) => setFormCustomCategory(e.target.value)}
                    className="w-full mt-2 px-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-800"
                  />
                )}
              </div>

              {/* Price & Duration */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Price (₹) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    placeholder="e.g. 500"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Duration (Minutes) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="5"
                    step="5"
                    placeholder="e.g. 45"
                    value={formDuration}
                    onChange={(e) => setFormDuration(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-800"
                  />
                </div>
              </div>

              {/* Duration Quick Presets */}
              <div>
                <p className="text-[11px] font-medium text-gray-500 mb-1.5">Quick Duration Presets:</p>
                <div className="flex flex-wrap gap-1.5">
                  {DURATION_PRESETS.map((d) => (
                    <button
                      type="button"
                      key={d}
                      onClick={() => setFormDuration(d)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                        formDuration === d 
                          ? 'bg-primary text-white shadow-sm' 
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {d} min
                    </button>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Description (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Describe what's included in this service..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full px-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-800"
                ></textarea>
              </div>

              {/* Active Toggle */}
              <div className="flex items-center justify-between p-3.5 bg-gray-50 rounded-2xl border border-gray-100">
                <div>
                  <p className="text-sm font-semibold text-gray-800">Active Service</p>
                  <p className="text-xs text-gray-500">Available for booking in the appointment calendar.</p>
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
                  <span>{editingService ? 'Update Service' : 'Create Service'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: DELETE CONFIRMATION */}
      {/* ========================================================================= */}
      {isDeleteModalOpen && serviceToDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 max-w-md w-full p-6 space-y-4">
            <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl w-fit">
              <AlertCircle size={28} />
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-900">Delete "{serviceToDelete.name}"?</h3>
              <p className="text-xs text-gray-500 mt-1">
                If this service is referenced by existing appointments, it will be safely deactivated to preserve your booking history.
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
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Services;
