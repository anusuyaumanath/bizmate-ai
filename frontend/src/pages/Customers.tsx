import React, { useState, useEffect } from 'react';
import { customerApi } from '../api/customers';

interface Customer {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  totalVisits: number;
  lastVisit?: string;
}

const Customers = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({ name: '', phone: '', email: '' });
  const [formLoading, setFormLoading] = useState(false);
  
  // Notification state
  const [notification, setNotification] = useState('');

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const data = await customerApi.getCustomers();
      setCustomers(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 3000);
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormData({ name: '', phone: '', email: '' });
    setIsModalOpen(true);
  };

  const openEditModal = (customer: Customer) => {
    setEditingId(customer._id);
    setFormData({ name: customer.name, phone: customer.phone, email: customer.email || '' });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone) return;
    
    setFormLoading(true);
    try {
      if (editingId) {
        const updated = await customerApi.updateCustomer(editingId, formData);
        setCustomers(customers.map(c => c._id === editingId ? updated : c));
        showNotification('Customer updated successfully!');
      } else {
        const added = await customerApi.createCustomer(formData);
        setCustomers([added, ...customers]);
        showNotification('Customer added successfully!');
      }
      closeModal();
    } catch (err: any) {
      alert(err.message || 'Action failed');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete ${name}?`)) return;
    
    try {
      await customerApi.deleteCustomer(id);
      setCustomers(customers.filter(c => c._id !== id));
      showNotification('Customer deleted successfully!');
    } catch (err: any) {
      alert(err.message || 'Failed to delete customer');
    }
  };

  return (
    <div className="p-8 relative">
      {notification && (
        <div className="absolute top-4 right-8 bg-green-100 text-green-800 px-4 py-2 rounded-lg shadow-sm border border-green-200 z-50">
          {notification}
        </div>
      )}

      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
        <button 
          onClick={openAddModal}
          className="px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors shadow-sm"
        >
          + Add Customer
        </button>
      </div>

      {isModalOpen && (
        <div className="mb-8 p-6 bg-white border border-gray-100 rounded-2xl shadow-sm">
          <h2 className="text-lg font-bold mb-4">{editingId ? 'Edit Customer' : 'New Customer'}</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-primary focus:border-primary outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input required type="tel" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-primary focus:border-primary outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email (Optional)</label>
              <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-primary focus:border-primary outline-none" />
            </div>
            <div className="md:col-span-3 flex justify-end space-x-3 mt-2">
              <button type="button" onClick={closeModal} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors">Cancel</button>
              <button type="submit" disabled={formLoading} className="px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 transition-colors disabled:opacity-70">
                {formLoading ? 'Saving...' : 'Save Customer'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500">Loading customers...</div>
        ) : error ? (
          <div className="p-12 text-center text-red-500">{error}</div>
        ) : customers.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            No customers yet. Add your first customer to start building your database.
          </div>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-6 py-4 text-sm font-medium text-gray-500">Name</th>
                <th className="px-6 py-4 text-sm font-medium text-gray-500">Phone</th>
                <th className="px-6 py-4 text-sm font-medium text-gray-500">Total Visits</th>
                <th className="px-6 py-4 text-sm font-medium text-gray-500 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {customers.map((c) => (
                <tr key={c._id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{c.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{c.phone}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    <span className="px-2.5 py-0.5 bg-blue-50 text-blue-700 rounded-full">{c.totalVisits || 0}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-right space-x-3">
                    <button onClick={() => openEditModal(c)} className="text-primary hover:text-primary/80 font-medium">Edit</button>
                    <button onClick={() => handleDelete(c._id, c.name)} className="text-red-600 hover:text-red-800 font-medium">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default Customers;
