import api, { unwrapResponse } from './api';

export const taskService = {
  async create(payload) {
    const res = await api.post('/tasks', payload);
    return unwrapResponse(res);
  },

  async getByHousehold(householdId, params = {}) {
    const res = await api.get(`/tasks/${householdId}`, { params });
    return unwrapResponse(res);
  },

  async update(id, payload) {
    const res = await api.put(`/tasks/${id}`, payload);
    return unwrapResponse(res);
  },

  async updateStatus(id, status) {
    const res = await api.patch(`/tasks/${id}/status`, { status });
    return unwrapResponse(res);
  },

  async remove(id) {
    const res = await api.delete(`/tasks/${id}`);
    return unwrapResponse(res);
  },
};
