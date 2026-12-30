import api, { unwrapResponse } from './api';

export const settlementService = {
  async getBalances(householdId) {
    const res = await api.get(`/settlements/${householdId}`);
    return unwrapResponse(res);
  },

  async getSuggestions(householdId) {
    const res = await api.get(`/settlements/${householdId}/suggestions`);
    return unwrapResponse(res);
  },

  async getHistory(householdId) {
    const res = await api.get(`/settlements/${householdId}/history`);
    return unwrapResponse(res);
  },

  async recordPayment(payload) {
    const res = await api.post('/settlements', payload);
    return unwrapResponse(res);
  },

  async updateStatus(id, status) {
    const res = await api.patch(`/settlements/${id}/status`, { status });
    return unwrapResponse(res);
  },
};
