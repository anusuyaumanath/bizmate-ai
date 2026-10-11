import { fetchApi } from './apiClient';

export const customerApi = {
  getCustomers: () => fetchApi('/v1/customers'),
  createCustomer: (data: any) => fetchApi('/v1/customers', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updateCustomer: (id: string, data: any) => fetchApi(`/v1/customers/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deleteCustomer: (id: string) => fetchApi(`/v1/customers/${id}`, {
    method: 'DELETE',
  }),
};
