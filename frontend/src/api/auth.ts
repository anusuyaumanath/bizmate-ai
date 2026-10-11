import { fetchApi } from './apiClient';

export const authApi = {
  login: (data: any) => fetchApi('/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  register: (data: any) => fetchApi('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  onboarding: (data: any) => fetchApi('/v1/onboarding', {
    method: 'POST',
    body: JSON.stringify(data),
  })
};
