import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { householdService } from '../services/householdService';
import { ACTIVE_HOUSEHOLD_KEY } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { getEntityId, toArray } from '../utils/formatters';

export const HouseholdContext = createContext(null);

export function HouseholdProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [households, setHouseholds] = useState([]);
  const [activeHouseholdId, setActiveHouseholdId] = useState(
    () => localStorage.getItem(ACTIVE_HOUSEHOLD_KEY) || ''
  );
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [membersLoading, setMembersLoading] = useState(false);
  const [error, setError] = useState('');

  const selectHousehold = useCallback((id) => {
    const cleanId = id || '';
    setActiveHouseholdId(cleanId);
    if (cleanId) {
      localStorage.setItem(ACTIVE_HOUSEHOLD_KEY, cleanId);
    } else {
      localStorage.removeItem(ACTIVE_HOUSEHOLD_KEY);
    }
  }, []);

  const fetchHouseholds = useCallback(async () => {
    if (!isAuthenticated) {
      setHouseholds([]);
      setMembers([]);
      setError('');
      return [];
    }

    setLoading(true);
    setError('');
    try {
      const data = await householdService.getAll();
      const list = toArray(data, 'households');
      setHouseholds(list);

      const stored = localStorage.getItem(ACTIVE_HOUSEHOLD_KEY);
      const exists = list.some((h) => getEntityId(h) === stored);

      if (exists) {
        setActiveHouseholdId(stored);
      } else if (list.length > 0) {
        selectHousehold(getEntityId(list[0]));
      } else {
        selectHousehold('');
      }
      return list;
    } catch (err) {
      setError(err.formattedMessage || 'Failed to load households.');
      setHouseholds([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, selectHousehold]);

  const fetchMembers = useCallback(async (householdId) => {
    if (!isAuthenticated || !householdId) {
      setMembers([]);
      return [];
    }

    setMembersLoading(true);
    try {
      const data = await householdService.getMembers(householdId);
      const list = toArray(data, 'members');
      setMembers(list);
      return list;
    } catch {
      setMembers([]);
      return [];
    } finally {
      setMembersLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchHouseholds();
    } else {
      setHouseholds([]);
      setMembers([]);
      setActiveHouseholdId('');
    }
  }, [isAuthenticated, fetchHouseholds]);

  useEffect(() => {
    if (isAuthenticated && activeHouseholdId) {
      fetchMembers(activeHouseholdId);
    } else {
      setMembers([]);
    }
  }, [isAuthenticated, activeHouseholdId, fetchMembers]);

  const activeHousehold = useMemo(
    () => households.find((h) => getEntityId(h) === activeHouseholdId) || null,
    [households, activeHouseholdId]
  );

  const value = useMemo(
    () => ({
      households,
      activeHousehold,
      activeHouseholdId,
      members,
      loading,
      membersLoading,
      error,
      selectHousehold,
      refreshHouseholds: fetchHouseholds,
      refreshMembers: () => fetchMembers(activeHouseholdId),
    }),
    [
      households,
      activeHousehold,
      activeHouseholdId,
      members,
      loading,
      membersLoading,
      error,
      selectHousehold,
      fetchHouseholds,
      fetchMembers,
    ]
  );

  return <HouseholdContext.Provider value={value}>{children}</HouseholdContext.Provider>;
}
