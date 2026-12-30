import { useCallback, useMemo, useState } from 'react';
import { readGuestGoals, writeGuestGoals } from '../lib/guestStore';
import { readGoals, type LearningGoals } from '../lib/learningGoals';
import { supabase } from '../lib/supabase';
import { useAccount } from './useAccount';

/** Goals follow the account when there is one, and the browser otherwise. */
export function useGoals() {
  const { user } = useAccount();
  const [guest, setGuest] = useState(() => readGuestGoals());
  const saved = user ? user.user_metadata.learningGoals : guest;
  const goals = useMemo(() => readGoals(saved), [saved]);
  const saveGoals = useCallback(async (next: LearningGoals) => {
    const clean = readGoals(next);
    if (!user) { setGuest(clean); if (!writeGuestGoals(clean)) throw new Error('Storage is unavailable'); return; }
    if (!supabase) throw new Error('No account service');
    const { error } = await supabase.auth.updateUser({ data: { learningGoals: clean } });
    if (error) throw error;
  }, [user]);
  return { goals, saveGoals };
}
