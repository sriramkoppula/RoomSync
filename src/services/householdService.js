import api, { unwrapResponse } from './api';

export const householdService = {
  async create(payload) {
    const res = await api.post('/households', payload);
    return unwrapResponse(res);
  },

  async getAll() {
    const res = await api.get('/households');
    return unwrapResponse(res);
  },

  async join(payload) {
    const res = await api.post('/households/join', payload);
    return unwrapResponse(res);
  },

  async getById(id) {
    const res = await api.get(`/households/${id}`);
    return unwrapResponse(res);
  },

  async getMembers(id) {
    const res = await api.get(`/households/${id}/members`);
    return unwrapResponse(res);
  },

  async removeMember(householdId, userId) {
    const res = await api.delete(`/households/${householdId}/members/${userId}`);
    return unwrapResponse(res);
  },
};
