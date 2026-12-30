import api, { unwrapResponse } from './api';

export const dashboardService = {
  async getOverview(householdId) {
    const res = await api.get(`/dashboard/${householdId}`);
    return unwrapResponse(res);
  },
};
