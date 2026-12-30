import api, { unwrapResponse } from './api';

export const authService = {
  async register(payload) {
    const res = await api.post('/auth/register', payload);
    return unwrapResponse(res);
  },

  async login(payload) {
    const res = await api.post('/auth/login', payload);
    return unwrapResponse(res);
  },

  async me() {
    const res = await api.get('/auth/me');
    return unwrapResponse(res);
  },

  async logout() {
    const res = await api.post('/auth/logout');
    return unwrapResponse(res);
  },
};
