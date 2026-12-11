import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  supabase,
  fetchProfile,
  upsertProfile,
  fetchMyAppointments,
  type AppointmentRow,
  type ProfileRow,
} from '../lib/supabase';
import { toast } from './AppContext';

/**
 * Patient account layer (Part 16).
 *
 * Google OAuth → public.profiles → appointment booking → profile cabinet.
 * The provider keeps auth + profile state and opens the four Liquid Glass
 * modals (auth, onboarding, booking, profile) through App.tsx.
 */

interface AccountContextValue {
  /** Supabase auth user (null when the visitor is logged out). */
  user: User | null;
  /** public.profiles row of the signed-in patient. */
  profile: ProfileRow | null;
  /** True while the first session/profile read runs. */
  loading: boolean;
  /** True when the patient must complete the onboarding modal. */
  needsOnboarding: boolean;
  /** Appointments of this patient (profile cabinet). */
  appointments: AppointmentRow[];
  appointmentsLoading: boolean;
  refreshAppointments: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  saveProfile: (
    patch: Partial<ProfileRow>,
  ) => Promise<{ ok: boolean; error: string | null; profile: ProfileRow | null }>;
  authOpen: boolean;
  openAuth: () => void;
  closeAuth: () => void;
  bookingOpen: boolean;
  bookingDoctorId: string | null;
  openBooking: (doctorId?: string) => void;
  closeBooking: () => void;
  profileOpen: boolean;
  openProfile: () => void;
  closeProfile: () => void;
  /** Full name of the patient, or the Gmail prefix when not filled yet. */
  displayName: string;
  initials: string;
}

const AccountContext = createContext<AccountContextValue | null>(null);

/** Gmail prefix as a fallback name (“ali.valiyev@…” → “Ali Valiyev”). */
function nameFromEmail(email: string | null | undefined): string {
  if (!email) return 'Mehmon';
  return email
    .split('@')[0]
    .split(/[._-]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [onboardingDone, setOnboardingDone] = useState(false);
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);

  const [authOpen, setAuthOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingDoctorId, setBookingDoctorId] = useState<string | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);

  /** A booking click made before sign-in — resumed after onboarding. */
  const pendingBookingRef = useRef<string | null | undefined>(undefined);
  const userIdRef = useRef<string | null>(null);

  const loadProfile = useCallback(async (nextUser: User | null) => {
    if (!nextUser) {
      setProfile(null);
      setAppointments([]);
      return null;
    }
    try {
      const row = await fetchProfile(nextUser.id);
      setProfile(row);
      return row;
    } catch {
      setProfile(null);
      return null;
    }
  }, []);

  const refreshAppointments = useCallback(async () => {
    const current = userIdRef.current;
    if (!current) {
      setAppointments([]);
      return;
    }
    setAppointmentsLoading(true);
    try {
      const rows = await fetchMyAppointments(current, user?.email ?? null);
      setAppointments(rows);
    } catch {
      setAppointments([]);
    } finally {
      setAppointmentsLoading(false);
    }
  }, [user?.email]);

  /** Initial session read + live auth changes (OAuth redirect, sign out). */
  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      const sessionUser = data.session?.user ?? null;
      userIdRef.current = sessionUser?.id ?? null;
      setUser(sessionUser);
      if (sessionUser) await loadProfile(sessionUser);
      if (!cancelled) setLoading(false);
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      const sessionUser = session?.user ?? null;
      userIdRef.current = sessionUser?.id ?? null;
      setUser(sessionUser);
      setOnboardingDone(false);
      void loadProfile(sessionUser).then(() => {
        setLoading(false);
      });
      if (event === 'SIGNED_OUT') {
        setProfileOpen(false);
        setBookingOpen(false);
        setAppointments([]);
      }
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  /** Booking requested before login: resume as soon as onboarding is done. */
  useEffect(() => {
    if (!user) return;
    if (pendingBookingRef.current === undefined) return;
    if (!profile || !profile.profile_completed) return;
    const doctorId = pendingBookingRef.current;
    pendingBookingRef.current = undefined;
    setAuthOpen(false);
    setBookingDoctorId(doctorId ?? null);
    setBookingOpen(true);
  }, [user, profile]);

  /** Own appointments: live list + a light poll while a patient is signed in. */
  useEffect(() => {
    if (!user) return;
    void refreshAppointments();
    const channel = supabase
      .channel(`medikon-appointments-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'appointments', filter: `user_id=eq.${user.id}` },
        () => {
          void refreshAppointments();
        },
      )
      .subscribe();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refreshAppointments();
    }, 20000);
    return () => {
      window.clearInterval(timer);
      void supabase.removeChannel(channel);
    };
  }, [user, refreshAppointments]);

  const signInWithGoogle = useCallback(async () => {
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error) {
      toast(`Google orqali kirishda xatolik: ${error.message}`);
      throw new Error(error.message);
    }
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setAppointments([]);
    setProfileOpen(false);
    toast('Hisobdan chiqdingiz.');
  }, []);

  const saveProfile = useCallback(
    async (patch: Partial<ProfileRow>) => {
      const current = user;
      if (!current) return { ok: false, error: 'Avval Google orqali kiring.', profile: null };
      const merged = {
        id: current.id,
        email: current.email ?? profile?.email ?? null,
        first_name: patch.first_name ?? profile?.first_name ?? '',
        last_name: patch.last_name ?? profile?.last_name ?? '',
        phone: patch.phone ?? profile?.phone ?? '',
        address: patch.address ?? profile?.address ?? '',
        profile_completed: patch.profile_completed ?? profile?.profile_completed ?? true,
      };
      const result = await upsertProfile(merged);
      if (result.ok && result.profile) {
        setProfile(result.profile);
        setOnboardingDone(true);
      }
      return result;
    },
    [user, profile],
  );

  const openAuth = useCallback(() => {
    setAuthOpen(true);
  }, []);

  const closeAuth = useCallback(() => {
    setAuthOpen(false);
    pendingBookingRef.current = undefined;
  }, []);

  const openBooking = useCallback(
    (doctorId?: string) => {
      if (!user) {
        pendingBookingRef.current = doctorId ?? null;
        setAuthOpen(true);
        return;
      }
      setBookingDoctorId(doctorId ?? null);
      setBookingOpen(true);
    },
    [user],
  );

  const closeBooking = useCallback(() => setBookingOpen(false), []);
  const openProfile = useCallback(() => {
    setProfileOpen(true);
    void refreshAppointments();
  }, [refreshAppointments]);
  const closeProfile = useCallback(() => setProfileOpen(false), []);

  const needsOnboarding = Boolean(user) && !loading && (!profile || !profile.profile_completed);

  const displayName = useMemo(() => {
    const full = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ').trim();
    if (full) return full;
    return nameFromEmail(profile?.email ?? user?.email);
  }, [profile, user]);

  const initials = useMemo(() => {
    const parts = displayName.split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'M';
    return `${parts[0][0] ?? ''}${parts.length > 1 ? parts[parts.length - 1][0] : ''}`.toUpperCase();
  }, [displayName]);

  /** Marks onboarding as done once the patient saves the completion form. */
  useEffect(() => {
    if (profile?.profile_completed) setOnboardingDone(true);
  }, [profile]);

  const value = useMemo<AccountContextValue>(
    () => ({
      user,
      profile,
      loading,
      needsOnboarding: needsOnboarding && !onboardingDone,
      appointments,
      appointmentsLoading,
      refreshAppointments,
      signInWithGoogle,
      signOut,
      saveProfile,
      authOpen,
      openAuth,
      closeAuth,
      bookingOpen,
      bookingDoctorId,
      openBooking,
      closeBooking,
      profileOpen,
      openProfile,
      closeProfile,
      displayName,
      initials,
    }),
    [
      user,
      profile,
      loading,
      needsOnboarding,
      onboardingDone,
      appointments,
      appointmentsLoading,
      refreshAppointments,
      signInWithGoogle,
      signOut,
      saveProfile,
      authOpen,
      openAuth,
      closeAuth,
      bookingOpen,
      bookingDoctorId,
      openBooking,
      closeBooking,
      profileOpen,
      openProfile,
      closeProfile,
      displayName,
      initials,
    ],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error('useAccount must be used inside AccountProvider');
  return ctx;
}
