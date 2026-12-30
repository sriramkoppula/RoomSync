import api, { unwrapResponse } from './api';

export const expenseService = {
  async create(payload) {
    const res = await api.post('/expenses', payload);
    return unwrapResponse(res);
  },

  async getByHousehold(householdId, params = {}) {
    const res = await api.get(`/expenses/${householdId}`, { params });
    return unwrapResponse(res);
  },

  async getSummary(householdId) {
    const res = await api.get(`/expenses/${householdId}/summary`);
    return unwrapResponse(res);
  },

  async getSingle(id) {
    const res = await api.get(`/expenses/single/${id}`);
    return unwrapResponse(res);
  },

  async update(id, payload) {
    const res = await api.put(`/expenses/${id}`, payload);
    return unwrapResponse(res);
  },

  async remove(id) {
    const res = await api.delete(`/expenses/${id}`);
    return unwrapResponse(res);
  },
};
