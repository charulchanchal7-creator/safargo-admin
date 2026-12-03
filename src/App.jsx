import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BadgeCheck,
  Car,
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  History,
  KeyRound,
  LifeBuoy,
  Lock,
  LogOut,
  MapPin,
  Phone,
  RefreshCw,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserX,
  Users,
  Wallet,
  XCircle,
  Repeat,
} from 'lucide-react';
import { createSupabaseClient, getStoredSupabaseConfig } from './supabaseClient';
import { SearchBar } from './components/SearchBar';
import { OwnerVault } from './components/OwnerVault';

function formatOfflineDuration(iso) {
  if (!iso) return 'Unknown';
  const diffMs = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diffMs / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (days >= 1) return `${days}d ${hours % 24}h offline`;
  if (hours >= 1) return `${hours}h ${mins % 60}m offline`;
  return `${mins}m offline`;
}

export default function App() {
  const [supabase, setSupabase] = useState(() => createSupabaseClient());
  const [cfgUrl, setCfgUrl] = useState(() => getStoredSupabaseConfig().url);
  const [cfgKey, setCfgKey] = useState(() => getStoredSupabaseConfig().key);

  const [session, setSession] = useState(null);
  const [adminTier, setAdminTier] = useState('staff'); // 'owner' | 'staff'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newOwnerPass, setNewOwnerPass] = useState('');

  const [lang, setLang] = useState('en');
  const [tab, setTab] = useState('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [bannerMsg, setBannerMsg] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState(null);

  // Searches & Filters per tab
  const [overviewSearch, setOverviewSearch] = useState('');
  const [kycSearch, setKycSearch] = useState('');
  const [kycFilter, setKycFilter] = useState('all');
  const [vcSearch, setVcSearch] = useState('');
  const [paySearch, setPaySearch] = useState('');
  const [inactiveSearch, setInactiveSearch] = useState('');
  const [inactiveHours, setInactiveHours] = useState(48); // 24 | 48 | 168 | 720
  const [incompleteSearch, setIncompleteSearch] = useState('');
  const [capHistSearch, setCapHistSearch] = useState('');
  const [passHistSearch, setPassHistSearch] = useState('');
  const [placeSearch, setPlaceSearch] = useState('');
  const [supportSearch, setSupportSearch] = useState('');

  // Database datasets
  const [profiles, setProfiles] = useState([]);
  const [captains, setCaptains] = useState([]);
  const [pricing, setPricing] = useState([]);
  const [rides, setRides] = useState([]);
  const [sosAlerts, setSosAlerts] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [topups, setTopups] = useState([]);
  const [vehicleChanges, setVehicleChanges] = useState([]);
  const [promos, setPromos] = useState([]);
  const [localPlaces, setLocalPlaces] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [settingsForm, setSettingsForm] = useState({ company_name: 'GoTurant' });

  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoDiscount, setNewPromoDiscount] = useState(15);
  const [newPromoMax, setNewPromoMax] = useState(30);

  const [placeName, setPlaceName] = useState('');
  const [placeArea, setPlaceArea] = useState('');
  const [placeCity, setPlaceCity] = useState('Auraiya');
  const [placeLat, setPlaceLat] = useState('');
  const [placeLng, setPlaceLng] = useState('');
  const [placePopular, setPlacePopular] = useState(false);

  const resolveAdminTier = useCallback(
    async (nextSession) => {
      if (!supabase || !nextSession?.user) {
        setAdminTier('staff');
        return;
      }
      const userEmail = (nextSession.user.email || '').trim().toLowerCase();
      const [profRes, setRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, role, admin_tier, email')
          .or(`id.eq.${nextSession.user.id},email.eq.${userEmail}`)
          .limit(1)
          .maybeSingle(),
        supabase.from('app_settings').select('owner_email').eq('id', 1).maybeSingle(),
      ]);

      const ownerEmail = (setRes.data?.owner_email || '').trim().toLowerCase();
      const p = profRes.data;
      if (
        (ownerEmail && ownerEmail === userEmail) ||
        p?.admin_tier === 'owner' ||
        (p?.role === 'admin' && p?.admin_tier === 'none')
      ) {
        setAdminTier('owner');
      } else {
        setAdminTier('staff');
      }
    },
    [supabase]
  );

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session || null);
      if (data.session) resolveAdminTier(data.session);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
      }
      if (nextSession) resolveAdminTier(nextSession);
    });
    return () => subscription.unsubscribe();
  }, [supabase, resolveAdminTier]);

  const loadAllData = useCallback(async () => {
    if (!supabase || !session) return;
    setLoadingData(true);
    try {
      const [
        profRes,
        capRes,
        priceRes,
        rideRes,
        sosRes,
        payRes,
        topupRes,
        vcRes,
        promoRes,
        settingsRes,
        placesRes,
        ticketsRes,
      ] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(500),
        supabase
          .from('captains')
          .select('*, profiles:profile_id(id, full_name, phone, referral_code, created_at)')
          .order('updated_at', { ascending: false }),
        supabase.from('pricing_rules').select('*').order('vehicle_category'),
        supabase
          .from('rides')
          .select(
            '*, captains:captain_id(captain_code, vehicle_number, profiles:profile_id(full_name, phone)), passenger:passenger_id(full_name, phone)'
          )
          .order('created_at', { ascending: false })
          .limit(300),
        supabase.from('sos_alerts').select('*').order('created_at', { ascending: false }).limit(30),
        supabase
          .from('payout_requests')
          .select('*, captains:captain_id(captain_code, vehicle_number, profiles:profile_id(full_name, phone))')
          .order('created_at', { ascending: false }),
        supabase
          .from('wallet_topup_requests')
          .select('*, profiles:profile_id(full_name, phone), captains:captain_id(captain_code)')
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('vehicle_change_requests')
          .select('*, captains:captain_id(captain_code, vehicle_category, vehicle_number, vehicle_model, profiles:profile_id(full_name, phone))')
          .order('created_at', { ascending: false }),
        supabase.from('promo_codes').select('*').order('code'),
        supabase.from('app_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('local_places').select('*').order('created_at', { ascending: false }),
        supabase.from('support_tickets').select('*').order('created_at', { ascending: false }),
      ]);

      if (profRes.data) setProfiles(profRes.data);
      if (capRes.data) setCaptains(capRes.data);
      if (priceRes.data) setPricing(priceRes.data);
      if (rideRes.data) setRides(rideRes.data);
      if (sosRes.data) setSosAlerts(sosRes.data);
      if (payRes.data) setPayouts(payRes.data);
      if (topupRes.data) setTopups(topupRes.data);
      if (vcRes.data) setVehicleChanges(vcRes.data);
      if (promoRes.data) setPromos(promoRes.data);
      if (placesRes.data) setLocalPlaces(placesRes.data);
      if (ticketsRes.data) setTickets(ticketsRes.data);
      if (settingsRes.data) setSettingsForm(settingsRes.data);
    } finally {
      setLoadingData(false);
    }
  }, [supabase, session]);

  useEffect(() => {
    if (!supabase || !session) return;
    loadAllData();

    const channel = supabase
      .channel('admin-realtime-v6')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rides' }, loadAllData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'captains' }, loadAllData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sos_alerts' }, loadAllData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payout_requests' }, loadAllData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'vehicle_change_requests' }, loadAllData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'wallet_topup_requests' }, loadAllData)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, session, loadAllData]);

  const handleSaveSupabaseConfig = (e) => {
    e.preventDefault();
    localStorage.setItem('goturant_supabase_url', cfgUrl.trim());
    localStorage.setItem('goturant_supabase_key', cfgKey.trim());
    setSupabase(createSupabaseClient());
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthLoading(true);
    setAuthError('');
    setAuthInfo('');
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      setAuthError(error.message);
      setAuthLoading(false);
      return;
    }
    const cleanEmail = (data.user.email || '').trim().toLowerCase();
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, admin_tier')
      .or(`id.eq.${data.user.id},email.eq.${cleanEmail}`)
      .limit(1)
      .maybeSingle();

    if (profile && profile.role !== 'admin') {
      await supabase.auth.signOut();
      setAuthError('Access denied: this account does not have admin role.');
    }
    setAuthLoading(false);
  };

  const handleOwnerForgotPassword = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthLoading(true);
    setAuthError('');
    setAuthInfo('');
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setAuthError('Enter the Owner registered email address.');
      setAuthLoading(false);
      return;
    }
    const { data: eligible, error: rpcErr } = await supabase.rpc('check_owner_reset_eligible', {
      p_email: cleanEmail,
    });
    if (rpcErr || eligible !== true) {
      setAuthError(
        'Forgot Password is locked exclusively for the verified Owner Email. Office Staff must ask the Owner to reset access.'
      );
      setAuthLoading(false);
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: window.location.origin,
    });
    if (error) setAuthError(error.message);
    else setAuthInfo('Owner password recovery link sent strictly to your verified Owner email inbox.');
    setAuthLoading(false);
  };

  const handleSetNewPassword = async (e) => {
    e.preventDefault();
    if (!supabase || newOwnerPass.length < 6) {
      setBannerMsg('New password must be at least 6 characters.');
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newOwnerPass });
    if (error) setBannerMsg(error.message);
    else {
      setRecoveryMode(false);
      setNewOwnerPass('');
      setBannerMsg('Owner password updated securely!');
    }
  };

  const handleLogout = async () => {
    if (!window.confirm('Logout of GoTurant Office Admin Panel?')) return;
    if (supabase) await supabase.auth.signOut();
    setSession(null);
  };

  const approveKyc = async (captainRow, status) => {
    if (!supabase) return;
    const reason = status === 'rejected' ? window.prompt('Enter rejection reason:') || 'Invalid documents' : '';
    const updatePayload = {
      kyc_status: status,
      rejection_reason: reason,
      ...(status !== 'approved' ? { duty_status: 'offline' } : {}),
    };
    const { error } = await supabase.from('captains').update(updatePayload).eq('id', captainRow.id);
    if (!error && captainRow.profile_id) {
      await supabase
        .from('profiles')
        .update({ onboarding_stage: status === 'approved' ? 'approved' : 'kyc_submitted' })
        .eq('id', captainRow.profile_id);
    }
    if (error) setBannerMsg(error.message);
    else loadAllData();
  };

  const reviewVehicleChange = async (reqId, status) => {
    if (!supabase) return;
    const note = status === 'rejected' ? window.prompt('Rejection reason:') || 'Invalid vehicle documents' : 'Approved';
    const { error } = await supabase.rpc('review_vehicle_change_request', {
      p_req_id: reqId,
      p_status: status,
      p_note: note,
    });
    if (error) setBannerMsg(error.message);
    else {
      setBannerMsg(`Vehicle Change Request ${status.toUpperCase()}.`);
      loadAllData();
    }
  };

  const reviewTopup = async (reqId, status) => {
    if (!supabase) return;
    const note = status === 'rejected' ? window.prompt('Rejection reason:') || 'UTR not received in bank' : 'Verified';
    const { error } = await supabase.rpc('review_wallet_topup', {
      p_req_id: reqId,
      p_status: status,
      p_note: note,
    });
    if (error) setBannerMsg(error.message);
    else {
      setBannerMsg(`Top-Up Request ${status.toUpperCase()}.`);
      loadAllData();
    }
  };

  const markPayoutStatus = async (id, status) => {
    if (!supabase) return;
    const { error } = await supabase.rpc('review_payout_request', {
      p_payout_id: id,
      p_status: status,
    });
    if (error) setBannerMsg(error.message);
    else loadAllData();
  };

  const updatePricingField = async (vehicleCategory, field, value) => {
    if (!supabase || adminTier !== 'owner') return;
    const numeric = Number(value);
    setPricing((prev) =>
      prev.map((p) => (p.vehicle_category === vehicleCategory ? { ...p, [field]: numeric } : p))
    );
    await supabase
      .from('pricing_rules')
      .update({ [field]: numeric, updated_at: new Date().toISOString() })
      .eq('vehicle_category', vehicleCategory);
  };

  const toggleSubscriptionMode = async (vehicleCategory) => {
    if (!supabase || adminTier !== 'owner') return;
    const target = pricing.find((p) => p.vehicle_category === vehicleCategory);
    if (!target) return;
    await supabase
      .from('pricing_rules')
      .update({ subscription_mode_enabled: !target.subscription_mode_enabled, updated_at: new Date().toISOString() })
      .eq('vehicle_category', vehicleCategory);
    loadAllData();
  };

  const addPromo = async (e) => {
    e.preventDefault();
    if (!supabase || adminTier !== 'owner') return;
    const clean = newPromoCode.trim().toUpperCase();
    if (!clean) return;
    await supabase.from('promo_codes').upsert({
      code: clean,
      discount_percent: Number(newPromoDiscount) || 10,
      max_discount: Number(newPromoMax) || 30,
      is_active: true,
    });
    setNewPromoCode('');
    loadAllData();
  };

  const togglePromo = async (code, currentActive) => {
    if (!supabase || adminTier !== 'owner') return;
    await supabase.from('promo_codes').update({ is_active: !currentActive }).eq('code', code);
    loadAllData();
  };

  const saveOwnerSettings = async (e) => {
    e.preventDefault();
    if (!supabase || adminTier !== 'owner') {
      setBannerMsg('Owner access required.');
      return;
    }
    const { error } = await supabase.from('app_settings').upsert({
      id: 1,
      ...settingsForm,
      updated_at: new Date().toISOString(),
    });
    setBannerMsg(error ? error.message : 'All Owner Bank, Referral, Key & OTA Update settings saved live!');
    loadAllData();
  };

  const updateAdminTier = async (profileId, nextTier) => {
    if (!supabase || adminTier !== 'owner') return;
    await supabase.from('profiles').update({ admin_tier: nextTier }).eq('id', profileId);
    loadAllData();
  };

  const createStaffProfile = async ({ phone, fullName, email: stEmail, adminTier: tier }) => {
    if (!supabase || adminTier !== 'owner') return;
    const { error } = await supabase.from('profiles').upsert(
      {
        phone: phone.trim(),
        full_name: fullName.trim(),
        email: stEmail.trim().toLowerCase(),
        role: 'admin',
        admin_tier: tier,
      },
      { onConflict: 'phone' }
    );
    setBannerMsg(error ? error.message : `Saved ${fullName} as ${tier}.`);
    loadAllData();
  };

  const resolveSos = async (id) => {
    if (!supabase) return;
    await supabase.from('sos_alerts').update({ status: 'resolved' }).eq('id', id);
    loadAllData();
  };

  const addLocalPlace = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    const latNum = parseFloat(placeLat);
    const lngNum = parseFloat(placeLng);
    if (!placeName.trim() || Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      setBannerMsg('Enter valid Place Name, Latitude, and Longitude.');
      return;
    }
    const { error } = await supabase.from('local_places').insert({
      name: placeName.trim(),
      area: placeArea.trim(),
      city: placeCity.trim() || 'Auraiya',
      lat: latNum,
      lng: lngNum,
      is_popular: placePopular,
    });
    if (error) setBannerMsg(error.message);
    else {
      setPlaceName('');
      setPlaceArea('');
      setPlaceLat('');
      setPlaceLng('');
      setPlacePopular(false);
      loadAllData();
    }
  };

  const deleteLocalPlace = async (id) => {
    if (!supabase) return;
    await supabase.from('local_places').delete().eq('id', id);
    loadAllData();
  };

  const resolveTicket = async (id) => {
    if (!supabase) return;
    const note = window.prompt('Admin resolution note:') || 'Resolved by Office Support';
    await supabase.from('support_tickets').update({ status: 'resolved', admin_note: note }).eq('id', id);
    loadAllData();
  };

  // Derived Datasets
  const captainProfileIds = useMemo(() => new Set(captains.map((c) => c.profile_id)), [captains]);

  const incompleteCaptains = useMemo(() => {
    const q = incompleteSearch.trim().toLowerCase();
    return profiles.filter((p) => {
      if (p.role !== 'captain') return false;
      const hasCapRow = captainProfileIds.has(p.id);
      if (hasCapRow) return false;
      if (!q) return true;
      return (
        (p.full_name || '').toLowerCase().includes(q) ||
        (p.phone || '').toLowerCase().includes(q)
      );
    });
  }, [profiles, captainProfileIds, incompleteSearch]);

  const inactiveCaptains = useMemo(() => {
    const q = inactiveSearch.trim().toLowerCase();
    const minMs = inactiveHours * 3600 * 1000;
    return captains.filter((c) => {
      if (c.kyc_status !== 'approved' || c.duty_status !== 'offline') return false;
      const lastIso = c.last_online_at || c.updated_at || c.profiles?.created_at;
      const diffMs = lastIso ? Date.now() - new Date(lastIso).getTime() : 0;
      if (diffMs < minMs) return false;
      if (!q) return true;
      return (
        (c.captain_code || '').toLowerCase().includes(q) ||
        (c.profiles?.phone || '').toLowerCase().includes(q) ||
        (c.profiles?.full_name || '').toLowerCase().includes(q) ||
        (c.vehicle_number || '').toLowerCase().includes(q)
      );
    });
  }, [captains, inactiveHours, inactiveSearch]);

  const adminUsers = useMemo(
    () => profiles.filter((p) => p.role === 'admin'),
    [profiles]
  );

  const passengersList = useMemo(() => {
    const q = passHistSearch.trim().toLowerCase();
    return profiles
      .filter((p) => p.role === 'passenger')
      .filter((p) => {
        if (!q) return true;
        return (
          (p.phone || '').toLowerCase().includes(q) ||
          (p.full_name || '').toLowerCase().includes(q) ||
          (p.referral_code || '').toLowerCase().includes(q)
        );
      });
  }, [profiles, passHistSearch]);

  if (!supabase) {
    return (
      <div className="login-shell">
        <form className="login-card" onSubmit={handleSaveSupabaseConfig}>
          <div className="brand-pill">
            <Database size={16} /> Connect Supabase Backend
          </div>
          <h2 style={{ fontSize: 21, fontWeight: 900, marginBottom: 8 }}>GoTurant Office Admin</h2>
          <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 14 }}>
            Enter your live Supabase Project URL &amp; Anon Key.
          </p>
          <label style={{ fontSize: 12, fontWeight: 700 }}>Supabase Project URL</label>
          <input
            className="input"
            required
            placeholder="https://xxxxx.supabase.co"
            value={cfgUrl}
            onChange={(e) => setCfgUrl(e.target.value)}
          />
          <div style={{ height: 12 }} />
          <label style={{ fontSize: 12, fontWeight: 700 }}>Supabase Anon Public Key</label>
          <input
            className="input"
            required
            placeholder="eyJhbGciOiJIUzI1NiIs..."
            value={cfgKey}
            onChange={(e) => setCfgKey(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 16, padding: 12 }}>
            Connect Live Database
          </button>
        </form>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="login-shell">
        <form className="login-card" onSubmit={forgotMode ? handleOwnerForgotPassword : handleLogin}>
          <div className="brand-pill">
            <Car size={16} /> GoTurant Office Admin
          </div>
          <h2 style={{ fontSize: 22, fontWeight: 900, marginBottom: 6 }}>
            {forgotMode ? 'Owner Password Recovery' : 'Admin & Staff Sign In'}
          </h2>
          <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 16 }}>
            {forgotMode
              ? 'Restricted strictly to the verified Owner Email inbox for security.'
              : 'Sign in with your Supabase Auth email & password.'}
          </p>
          <label style={{ fontSize: 12, fontWeight: 700 }}>Email Address</label>
          <input
            type="email"
            required
            className="input"
            placeholder="admin@goturant.dpdns.org"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {!forgotMode && (
            <>
              <div style={{ height: 12 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Password</label>
              <input
                type="password"
                required
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </>
          )}
          {authError && (
            <p style={{ color: '#dc2626', fontSize: 12, fontWeight: 700, marginTop: 8 }}>{authError}</p>
          )}
          {authInfo && (
            <p style={{ color: '#16a34a', fontSize: 12, fontWeight: 700, marginTop: 8 }}>{authInfo}</p>
          )}
          <button
            type="submit"
            disabled={authLoading}
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 16, padding: 12 }}
          >
            {authLoading
              ? 'Please wait...'
              : forgotMode
              ? 'Send Reset Link to Owner Email'
              : 'Sign In to Office Panel'}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            style={{ width: '100%', marginTop: 10 }}
            onClick={() => {
              setForgotMode(!forgotMode);
              setAuthError('');
              setAuthInfo('');
            }}
          >
            <KeyRound size={14} /> {forgotMode ? 'Back to Sign In' : 'Owner Forgot Password?'}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            style={{ width: '100%', marginTop: 8 }}
            onClick={() => {
              localStorage.removeItem('goturant_supabase_url');
              localStorage.removeItem('goturant_supabase_key');
              setSupabase(null);
            }}
          >
            Change Supabase Project Config
          </button>
        </form>
      </div>
    );
  }

  const freeCaptains = captains.filter((c) => c.kyc_status === 'approved' && c.duty_status === 'free').length;
  const onRideCaptains = captains.filter((c) => c.duty_status === 'on_ride').length;
  const pendingKyc = captains.filter((c) => c.kyc_status === 'pending').length;
  const pendingVc = vehicleChanges.filter((v) => v.status === 'pending').length;
  const pendingPayments =
    payouts.filter((p) => p.status === 'pending').length +
    topups.filter((t) => t.status === 'pending').length;
  const activeSos = sosAlerts.filter((s) => s.status === 'active');
  const completedRides = rides.filter((r) => r.status === 'completed');
  const totalCommission = completedRides.reduce((sum, r) => sum + (r.commission_amount || 0), 0);
  const totalRevenue = completedRides.reduce((sum, r) => sum + (r.final_fare || 0), 0);

  return (
    <div>
      <header className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ background: '#ffc107', color: '#18181b', padding: '6px 12px', borderRadius: 10, fontWeight: 900 }}>
            {settingsForm.company_name || 'GoTurant'}
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15 }}>
              {lang === 'hi' ? 'ऑफिस एडमिन पैनल' : 'GoTurant Office Dashboard'} •{' '}
              <span className={`badge ${adminTier === 'owner' ? 'badge-green' : 'badge-yellow'}`}>
                {adminTier === 'owner' ? 'OWNER FULL ACCESS' : 'OFFICE STAFF'}
              </span>
            </div>
            <div style={{ fontSize: 11, color: '#86efac' }}>● Connected Live ({session.user?.email})</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-outline" onClick={loadAllData} disabled={loadingData}>
            <RefreshCw size={14} /> {loadingData ? 'Syncing...' : 'Refresh'}
          </button>
          <button className="btn btn-outline" onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}>
            {lang === 'en' ? 'EN | हिं' : 'हिं | EN'}
          </button>
          <button className="btn btn-red" onClick={handleLogout}>
            <LogOut size={15} /> {lang === 'hi' ? 'लॉगआउट' : 'Logout'}
          </button>
        </div>
      </header>

      <main className="container">
        {recoveryMode && adminTier === 'owner' && (
          <form className="card" style={{ borderColor: '#2563eb' }} onSubmit={handleSetNewPassword}>
            <strong>Set New Owner Password</strong>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <input
                type="password"
                className="input"
                style={{ marginTop: 0 }}
                placeholder="Enter new strong password"
                value={newOwnerPass}
                onChange={(e) => setNewOwnerPass(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">Update Password</button>
            </div>
          </form>
        )}

        {bannerMsg && (
          <div className="card" style={{ background: '#ecfdf5', borderColor: '#16a34a' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: 13 }}>{bannerMsg}</span>
              <button className="btn btn-outline" onClick={() => setBannerMsg('')}>Close</button>
            </div>
          </div>
        )}

        {activeSos.map((alert) => (
          <div key={alert.id} className="sos-banner">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#991b1b', fontWeight: 800 }}>
                <ShieldAlert size={20} />
                <span>SOS EMERGENCY — {alert.triggered_by_role.toUpperCase()} ({alert.triggered_by_phone})</span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <a
                  className="btn btn-outline"
                  href={`https://www.openstreetmap.org/?mlat=${alert.lat}&mlon=${alert.lng}#map=16/${alert.lat}/${alert.lng}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open Live Map <ExternalLink size={13} />
                </a>
                <button className="btn btn-red" onClick={() => resolveSos(alert.id)}>Mark Resolved</button>
              </div>
            </div>
          </div>
        ))}

        {/* Separate Dedicated Navigation Tabs */}
        <div className="tabs">
          <button className={`tab-btn ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
            <Activity size={15} /> Live Fleet
          </button>
          <button className={`tab-btn ${tab === 'kyc' ? 'active' : ''}`} onClick={() => setTab('kyc')}>
            <BadgeCheck size={15} /> Captain KYC ({pendingKyc})
          </button>
          <button className={`tab-btn ${tab === 'vehicle_changes' ? 'active' : ''}`} onClick={() => setTab('vehicle_changes')}>
            <Repeat size={15} /> Vehicle Changes ({pendingVc})
          </button>
          <button className={`tab-btn ${tab === 'payments' ? 'active' : ''}`} onClick={() => setTab('payments')}>
            <Wallet size={15} /> Payments &amp; Payouts ({pendingPayments})
          </button>
          <button className={`tab-btn ${tab === 'inactive' ? 'active' : ''}`} onClick={() => setTab('inactive')}>
            <Clock size={15} /> Inactive Captains
          </button>
          <button className={`tab-btn ${tab === 'incomplete' ? 'active' : ''}`} onClick={() => setTab('incomplete')}>
            <UserX size={15} /> Incomplete Accounts ({incompleteCaptains.length})
          </button>
          <button className={`tab-btn ${tab === 'captain_history' ? 'active' : ''}`} onClick={() => setTab('captain_history')}>
            <History size={15} /> Captain History
          </button>
          <button className={`tab-btn ${tab === 'passenger_history' ? 'active' : ''}`} onClick={() => setTab('passenger_history')}>
            <UserCheck size={15} /> Passenger History
          </button>
          <button className={`tab-btn ${tab === 'places' ? 'active' : ''}`} onClick={() => setTab('places')}>
            <MapPin size={15} /> Places ({localPlaces.length})
          </button>
          <button className={`tab-btn ${tab === 'support' ? 'active' : ''}`} onClick={() => setTab('support')}>
            <LifeBuoy size={15} /> Support ({tickets.filter((t) => t.status === 'open').length})
          </button>
          {adminTier === 'owner' && (
            <button className={`tab-btn ${tab === 'owner_vault' ? 'active' : ''}`} onClick={() => setTab('owner_vault')}>
              <Lock size={15} /> Owner Vault
            </button>
          )}
        </div>

        {/* 1. LIVE FLEET & RIDES */}
        {tab === 'overview' && (
          <>
            <div className="grid-4">
              <div className="card">
                <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Completed Ride Volume</div>
                <div className="kpi-value">₹{totalRevenue}</div>
              </div>
              <div className="card">
                <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Platform Commission</div>
                <div className="kpi-value" style={{ color: '#16a34a' }}>₹{totalCommission}</div>
              </div>
              <div className="card">
                <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Free ON-DUTY Captains</div>
                <div className="kpi-value" style={{ color: '#2563eb' }}>{freeCaptains}</div>
              </div>
              <div className="card">
                <div style={{ fontSize: 12, color: '#6b7280', fontWeight: 700 }}>Busy ON-RIDE Captains</div>
                <div className="kpi-value" style={{ color: '#f59e0b' }}>{onRideCaptains}</div>
              </div>
            </div>

            <SearchBar value={overviewSearch} onChange={setOverviewSearch} />

            <div className="card">
              <h3 style={{ marginBottom: 10, fontSize: 16 }}>Captain Live Fleet</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ID / Captain</th>
                      <th>Vehicle</th>
                      <th>Availability</th>
                      <th>Wallet</th>
                      <th>Total Earned</th>
                    </tr>
                  </thead>
                  <tbody>
                    {captains
                      .filter((c) => {
                        const q = overviewSearch.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          (c.captain_code || '').toLowerCase().includes(q) ||
                          (c.profiles?.full_name || '').toLowerCase().includes(q) ||
                          (c.profiles?.phone || '').toLowerCase().includes(q) ||
                          (c.vehicle_number || '').toLowerCase().includes(q)
                        );
                      })
                      .map((c) => (
                        <tr key={c.id}>
                          <td>
                            <span className="badge badge-yellow">{c.captain_code || 'GT-NEW'}</span>{' '}
                            <strong>{c.profiles?.full_name || 'Captain'}</strong>
                            <div style={{ fontSize: 11, color: '#6b7280' }}>{c.profiles?.phone || '-'}</div>
                          </td>
                          <td>{c.vehicle_category.toUpperCase()} • {c.vehicle_number}</td>
                          <td>
                            <span className={`badge ${c.duty_status === 'free' ? 'badge-green' : c.duty_status === 'on_ride' ? 'badge-yellow' : 'badge-gray'}`}>
                              {c.duty_status}
                            </span>
                          </td>
                          <td>₹{c.prepaid_wallet}</td>
                          <td style={{ color: '#16a34a', fontWeight: 800 }}>₹{c.total_earnings || 0}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* 2. CAPTAIN KYC */}
        {tab === 'kyc' && (
          <div className="card">
            <h3 style={{ marginBottom: 10, fontSize: 16 }}>
              <Users size={16} /> Captain KYC Verification Desk
            </h3>
            <SearchBar value={kycSearch} onChange={setKycSearch} placeholder="Search Captain ID (GT-1001), Phone, Name or Vehicle..." />
            <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
              {['all', 'pending', 'approved', 'rejected'].map((st) => (
                <button
                  key={st}
                  className={`btn ${kycFilter === st ? 'btn-dark' : 'btn-outline'}`}
                  onClick={() => setKycFilter(st)}
                >
                  {st.toUpperCase()}
                </button>
              ))}
            </div>
            <div className="grid-2">
              {captains
                .filter((c) => (kycFilter === 'all' ? true : c.kyc_status === kycFilter))
                .filter((c) => {
                  const q = kycSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    (c.captain_code || '').toLowerCase().includes(q) ||
                    (c.profiles?.full_name || '').toLowerCase().includes(q) ||
                    (c.profiles?.phone || '').toLowerCase().includes(q) ||
                    (c.vehicle_number || '').toLowerCase().includes(q)
                  );
                })
                .map((c) => (
                  <div key={c.id} className="card" style={{ marginBottom: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <span className="badge badge-yellow">{c.captain_code || 'GT-NEW'}</span>{' '}
                        <strong>{c.profiles?.full_name || 'Captain'}</strong>
                      </div>
                      <span className={`badge ${c.kyc_status === 'approved' ? 'badge-green' : c.kyc_status === 'pending' ? 'badge-yellow' : 'badge-red'}`}>
                        {c.kyc_status}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>
                      {c.profiles?.phone} • DOB: {c.dob || '-'} • City: {c.city || '-'} • {c.vehicle_category} • {c.vehicle_model} ({c.vehicle_number})
                    </div>
                    {c.is_low_speed_ev && (
                      <div style={{ marginTop: 6 }}>
                        <span className="badge badge-green">Low-Speed E-Scooter (No Plate)</span> • Chassis: <strong>{c.chassis_number}</strong>
                      </div>
                    )}
                    <div style={{ marginTop: 10, fontSize: 13, background: '#f9fafb', padding: 10, borderRadius: 10 }}>
                      <div>Aadhaar: <strong>{c.aadhaar_number}</strong></div>
                      <div>DL: <strong>{c.dl_number || 'Not req (EV)'}</strong> • RC: <strong>{c.rc_number || 'Not req (EV)'}</strong></div>
                      <div>Bank: <strong>{c.bank_account_number ? `${c.account_holder_name || ''} • ${c.bank_account_number} (${c.ifsc_code})` : '-'}</strong></div>
                      <div>UPI: <strong>{c.upi_id || '-'}</strong></div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))', gap: 8, marginTop: 10 }}>
                      {[
                        ['Photo', c.profile_photo_url],
                        ['Aadhaar F', c.aadhaar_photo_url],
                        ['Aadhaar B', c.aadhaar_back_url],
                        ['DL F', c.dl_photo_url],
                        ['DL B', c.dl_back_url],
                        ['RC F', c.rc_photo_url],
                        ['RC B', c.rc_back_url],
                        ['Vehicle', c.vehicle_photo_url],
                      ]
                        .filter(([, url]) => Boolean(url))
                        .map(([label, url]) => (
                          <div
                            key={label}
                            onClick={() => setPreviewPhoto({ label, url })}
                            style={{ cursor: 'pointer', border: '1px solid #e5e7eb', borderRadius: 10, padding: 4, textAlign: 'center' }}
                          >
                            <img src={url} alt={label} style={{ width: '100%', height: 60, objectFit: 'cover', borderRadius: 6 }} />
                            <div style={{ fontSize: 11, fontWeight: 700, marginTop: 4 }}>{label}</div>
                          </div>
                        ))}
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                      <button className="btn btn-green" onClick={() => approveKyc(c, 'approved')}>
                        <CheckCircle2 size={14} /> Approve KYC
                      </button>
                      <button className="btn btn-red" onClick={() => approveKyc(c, 'rejected')}>
                        <XCircle size={14} /> Reject
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* 3. VEHICLE CHANGE REQUESTS (ACCEPT / REJECT) */}
        {tab === 'vehicle_changes' && (
          <div className="card">
            <h3 style={{ marginBottom: 10, fontSize: 16 }}>Captain Vehicle Change Requests</h3>
            <SearchBar value={vcSearch} onChange={setVcSearch} placeholder="Search Captain ID, phone, vehicle number..." />
            {vehicleChanges.length === 0 ? (
              <p style={{ color: '#6b7280', fontSize: 13 }}>No vehicle change requests yet.</p>
            ) : (
              <div className="grid-2">
                {vehicleChanges
                  .filter((vc) => {
                    const q = vcSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      (vc.captains?.captain_code || '').toLowerCase().includes(q) ||
                      (vc.captains?.profiles?.phone || '').toLowerCase().includes(q) ||
                      (vc.new_number || '').toLowerCase().includes(q)
                    );
                  })
                  .map((vc) => (
                    <div key={vc.id} className="card" style={{ marginBottom: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>{vc.captains?.captain_code} • {vc.captains?.profiles?.full_name || 'Captain'}</strong>
                        <span className={`badge ${vc.status === 'approved' ? 'badge-green' : vc.status === 'pending' ? 'badge-yellow' : 'badge-red'}`}>
                          {vc.status}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>
                        Old: {vc.captains?.vehicle_category} ({vc.captains?.vehicle_number}) → <strong>New: {vc.new_category} • {vc.new_model} ({vc.new_number})</strong>
                      </div>
                      {vc.is_low_speed_ev && <div style={{ fontSize: 12, marginTop: 4 }}>Low-Speed EV • Chassis: {vc.chassis_number}</div>}
                      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                        {[
                          ['New Vehicle', vc.vehicle_photo_url],
                          ['RC Front', vc.rc_front_url],
                          ['RC Back', vc.rc_back_url],
                        ]
                          .filter(([, u]) => Boolean(u))
                          .map(([lbl, url]) => (
                            <img
                              key={lbl}
                              src={url}
                              alt={lbl}
                              onClick={() => setPreviewPhoto({ label: lbl, url })}
                              style={{ width: 84, height: 64, objectFit: 'cover', borderRadius: 8, cursor: 'pointer', border: '1px solid #e5e7eb' }}
                            />
                          ))}
                      </div>
                      {vc.status === 'pending' && (
                        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                          <button className="btn btn-green" onClick={() => reviewVehicleChange(vc.id, 'approved')}>
                            <CheckCircle2 size={14} /> Accept Change
                          </button>
                          <button className="btn btn-red" onClick={() => reviewVehicleChange(vc.id, 'rejected')}>
                            <XCircle size={14} /> Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* 4. PAYMENTS & WITHDRAWALS */}
        {tab === 'payments' && (
          <>
            <SearchBar value={paySearch} onChange={setPaySearch} placeholder="Search by Captain ID, Phone, UPI, Bank A/C or UTR..." />
            <div className="grid-2">
              <div className="card">
                <h3 style={{ marginBottom: 10, fontSize: 16 }}>Captain Withdrawal Payouts</h3>
                {payouts
                  .filter((p) => {
                    const q = paySearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      (p.captains?.captain_code || '').toLowerCase().includes(q) ||
                      (p.captains?.profiles?.phone || '').toLowerCase().includes(q) ||
                      (p.upi_id || '').toLowerCase().includes(q) ||
                      (p.bank_account_number || '').toLowerCase().includes(q)
                    );
                  })
                  .map((p) => (
                    <div key={p.id} style={{ padding: '10px 0', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <div>
                        <strong>₹{p.amount}</strong> → {p.bank_account_number ? `Bank A/C ${p.bank_account_number} (${p.ifsc_code})` : p.upi_id}
                        <div style={{ fontSize: 12, color: '#6b7280' }}>
                          {p.captains?.captain_code} • {p.captains?.profiles?.full_name || 'Captain'} ({p.captains?.profiles?.phone})
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <span className={`badge ${p.status === 'paid' ? 'badge-green' : p.status === 'pending' ? 'badge-yellow' : 'badge-red'}`}>{p.status}</span>
                        {p.status === 'pending' && (
                          <>
                            <button className="btn btn-green" onClick={() => markPayoutStatus(p.id, 'paid')}>Paid</button>
                            <button className="btn btn-red" onClick={() => markPayoutStatus(p.id, 'rejected')}>Reject</button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
              </div>

              <div className="card">
                <h3 style={{ marginBottom: 10, fontSize: 16 }}>Real Wallet Top-Up UTR Verification</h3>
                {topups.length === 0 ? (
                  <p style={{ color: '#6b7280', fontSize: 13 }}>No pending UPI UTR submissions.</p>
                ) : (
                  topups
                    .filter((t) => {
                      const q = paySearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        (t.utr_number || '').toLowerCase().includes(q) ||
                        (t.profiles?.phone || '').toLowerCase().includes(q) ||
                        (t.captains?.captain_code || '').toLowerCase().includes(q)
                      );
                    })
                    .map((t) => (
                      <div key={t.id} style={{ padding: '10px 0', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <div>
                          <strong>₹{t.amount}</strong> • UTR: <strong>{t.utr_number}</strong>
                          <div style={{ fontSize: 12, color: '#6b7280' }}>
                            {t.user_role.toUpperCase()} {t.captains?.captain_code ? `(${t.captains.captain_code})` : ''} • {t.profiles?.full_name || 'User'} ({t.profiles?.phone})
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <span className={`badge ${t.status === 'approved' ? 'badge-green' : t.status === 'pending' ? 'badge-yellow' : 'badge-red'}`}>{t.status}</span>
                          {t.status === 'pending' && (
                            <>
                              <button className="btn btn-green" onClick={() => reviewTopup(t.id, 'approved')}>Approve</button>
                              <button className="btn btn-red" onClick={() => reviewTopup(t.id, 'rejected')}>Reject</button>
                            </>
                          )}
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
          </>
        )}

        {/* 5. INACTIVE CAPTAINS (24h / 2 Days / 1 Week / 1 Month) */}
        {tab === 'inactive' && (
          <div className="card">
            <h3 style={{ marginBottom: 8, fontSize: 16 }}>
              <Clock size={16} /> Off-Duty / Inactive Captains Follow-Up
            </h3>
            <SearchBar value={inactiveSearch} onChange={setInactiveSearch} />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
              {[
                [24, '24 Hours+ Off-Duty'],
                [48, '2 Days+ Off-Duty'],
                [168, '1 Week+ Off-Duty'],
                [720, '1 Month+ Off-Duty'],
              ].map(([hrs, lbl]) => (
                <button
                  key={hrs}
                  className={`btn ${inactiveHours === hrs ? 'btn-dark' : 'btn-outline'}`}
                  onClick={() => setInactiveHours(hrs)}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID / Captain</th>
                    <th>Vehicle</th>
                    <th>Offline Duration</th>
                    <th>Wallet</th>
                    <th>Support Call</th>
                  </tr>
                </thead>
                <tbody>
                  {inactiveCaptains.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <span className="badge badge-yellow">{c.captain_code}</span> <strong>{c.profiles?.full_name || 'Captain'}</strong>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>{c.profiles?.phone}</div>
                      </td>
                      <td>{c.vehicle_category} • {c.vehicle_number}</td>
                      <td>
                        <span className="badge badge-red">{formatOfflineDuration(c.last_online_at || c.updated_at)}</span>
                      </td>
                      <td>₹{c.prepaid_wallet}</td>
                      <td>
                        <a className="btn btn-primary" href={`tel:${c.profiles?.phone || ''}`}>
                          <Phone size={13} /> Call
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 6. INCOMPLETE CAPTAIN ACCOUNTS */}
        {tab === 'incomplete' && (
          <div className="card">
            <h3 style={{ marginBottom: 8, fontSize: 16 }}>
              <UserX size={16} /> Incomplete Captain Onboarding Accounts ({incompleteCaptains.length})
            </h3>
            <SearchBar value={incompleteSearch} onChange={setIncompleteSearch} placeholder="Search unfinished Captain name or mobile number..." />
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Mobile Number</th>
                    <th>Onboarding Stage</th>
                    <th>Joined</th>
                    <th>Support Call</th>
                  </tr>
                </thead>
                <tbody>
                  {incompleteCaptains.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.full_name || 'Not Entered Yet'}</strong></td>
                      <td>{p.phone}</td>
                      <td><span className="badge badge-yellow">{p.onboarding_stage || 'started'}</span></td>
                      <td>{new Date(p.created_at).toLocaleString()}</td>
                      <td>
                        <a className="btn btn-primary" href={`tel:${p.phone}`}>
                          <Phone size={13} /> Call
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 7. CAPTAIN HISTORY SEARCH */}
        {tab === 'captain_history' && (
          <div className="card">
            <h3 style={{ marginBottom: 8, fontSize: 16 }}>Captain Earnings &amp; Ride History Search</h3>
            <SearchBar value={capHistSearch} onChange={setCapHistSearch} placeholder="Enter Captain Unique ID (GT-1001) or Mobile Number..." />
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ride</th>
                    <th>Captain</th>
                    <th>Route</th>
                    <th>Payment</th>
                    <th>Fare</th>
                    <th>Comm</th>
                    <th>Wallet Delta</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rides
                    .filter((r) => {
                      const q = capHistSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        (r.captains?.captain_code || '').toLowerCase().includes(q) ||
                        (r.captains?.profiles?.phone || '').toLowerCase().includes(q) ||
                        (r.captains?.profiles?.full_name || '').toLowerCase().includes(q) ||
                        (r.ride_code || '').toLowerCase().includes(q)
                      );
                    })
                    .map((r) => (
                      <tr key={r.id}>
                        <td><strong>{r.ride_code}</strong></td>
                        <td>
                          {r.captains?.captain_code || '-'} • {r.captains?.profiles?.full_name || '-'}
                          <div style={{ fontSize: 11, color: '#6b7280' }}>{r.captains?.profiles?.phone || ''}</div>
                        </td>
                        <td>{r.pickup_name} → {r.drop_name} ({r.distance_km}km)</td>
                        <td>
                          <span className={`badge ${r.payment_method === 'cash' ? 'badge-yellow' : 'badge-green'}`}>
                            {String(r.payment_method).toUpperCase()}
                          </span>
                        </td>
                        <td>₹{r.final_fare}</td>
                        <td>₹{r.commission_amount}</td>
                        <td style={{ fontWeight: 800, color: (r.captain_wallet_delta || 0) >= 0 ? '#16a34a' : '#dc2626' }}>
                          {(r.captain_wallet_delta || 0) >= 0 ? '+' : ''}₹{r.captain_wallet_delta || 0}
                        </td>
                        <td>{r.status}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 8. PASSENGER HISTORY SEARCH */}
        {tab === 'passenger_history' && (
          <div className="card">
            <h3 style={{ marginBottom: 8, fontSize: 16 }}>Passenger Accounts &amp; Ride History</h3>
            <SearchBar value={passHistSearch} onChange={setPassHistSearch} placeholder="Search Passenger mobile number, name, or referral code..." />
            <div className="table-wrap" style={{ marginBottom: 16 }}>
              <table>
                <thead>
                  <tr>
                    <th>Passenger</th>
                    <th>Mobile</th>
                    <th>Wallet</th>
                    <th>Referral Code</th>
                    <th>Referred By</th>
                    <th>Total Rides</th>
                  </tr>
                </thead>
                <tbody>
                  {passengersList.map((p) => {
                    const count = rides.filter((r) => r.passenger_id === p.id && r.status === 'completed').length;
                    return (
                      <tr key={p.id}>
                        <td><strong>{p.full_name || 'Passenger'}</strong></td>
                        <td>{p.phone}</td>
                        <td style={{ fontWeight: 800, color: '#16a34a' }}>₹{p.wallet_balance || 0}</td>
                        <td><span className="badge badge-yellow">{p.referral_code || '-'}</span></td>
                        <td>{p.referred_by_code || '-'} {p.referral_bonus_credited ? '✓ Credited' : ''}</td>
                        <td>{count}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <h4 style={{ marginBottom: 8, fontSize: 14 }}>Matching Passenger Rides</h4>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Ride</th>
                    <th>Passenger</th>
                    <th>Route</th>
                    <th>Fare</th>
                    <th>Payment</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rides
                    .filter((r) => {
                      const q = passHistSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        (r.passenger?.phone || '').toLowerCase().includes(q) ||
                        (r.passenger?.full_name || '').toLowerCase().includes(q) ||
                        (r.ride_code || '').toLowerCase().includes(q)
                      );
                    })
                    .map((r) => (
                      <tr key={r.id}>
                        <td><strong>{r.ride_code}</strong></td>
                        <td>{r.passenger?.full_name || 'Passenger'} ({r.passenger?.phone || '-'})</td>
                        <td>{r.pickup_name} → {r.drop_name}</td>
                        <td>₹{r.final_fare}</td>
                        <td>{String(r.payment_method).toUpperCase()}</td>
                        <td>{r.status}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 9. LOCAL PLACES */}
        {tab === 'places' && (
          <div className="grid-2">
            <form className="card" onSubmit={addLocalPlace}>
              <h3 style={{ marginBottom: 10, fontSize: 16 }}>Add Local Village / Landmark</h3>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Place Name *</label>
              <input className="input" placeholder="e.g. Chandra Shekhar Park" value={placeName} onChange={(e) => setPlaceName(e.target.value)} />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Area / Village</label>
              <input className="input" value={placeArea} onChange={(e) => setPlaceArea(e.target.value)} />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>City</label>
              <input className="input" value={placeCity} onChange={(e) => setPlaceCity(e.target.value)} />
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 12, fontWeight: 700 }}>Latitude *</label>
                  <input className="input" placeholder="26.4650" value={placeLat} onChange={(e) => setPlaceLat(e.target.value)} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 12, fontWeight: 700 }}>Longitude *</label>
                  <input className="input" placeholder="79.5150" value={placeLng} onChange={(e) => setPlaceLng(e.target.value)} />
                </div>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 13 }}>
                <input type="checkbox" checked={placePopular} onChange={(e) => setPlacePopular(e.target.checked)} />
                Show in Home Popular Places
              </label>
              <button type="submit" className="btn btn-primary" style={{ marginTop: 12 }}>Add Place</button>
            </form>

            <div className="card">
              <h3 style={{ marginBottom: 10, fontSize: 16 }}>Saved Landmarks ({localPlaces.length})</h3>
              <SearchBar value={placeSearch} onChange={setPlaceSearch} placeholder="Search local places..." />
              {localPlaces
                .filter((pl) => {
                  const q = placeSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (pl.name || '').toLowerCase().includes(q) || (pl.area || '').toLowerCase().includes(q);
                })
                .map((pl) => (
                  <div key={pl.id} style={{ border: '1px solid #e5e7eb', borderRadius: 10, padding: 10, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong>{pl.name}</strong> {pl.is_popular && <span className="badge badge-yellow">Popular</span>}
                      <div style={{ fontSize: 12, color: '#6b7280' }}>{pl.area}, {pl.city} ({pl.lat}, {pl.lng})</div>
                    </div>
                    <button className="btn btn-red" onClick={() => deleteLocalPlace(pl.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* 10. SUPPORT TICKETS */}
        {tab === 'support' && (
          <div className="card">
            <h3 style={{ marginBottom: 10, fontSize: 16 }}>Support Tickets</h3>
            <SearchBar value={supportSearch} onChange={setSupportSearch} placeholder="Search ticket topic or phone..." />
            {tickets
              .filter((t) => {
                const q = supportSearch.trim().toLowerCase();
                if (!q) return true;
                return (t.user_phone || '').toLowerCase().includes(q) || (t.topic || '').toLowerCase().includes(q);
              })
              .map((t) => (
                <div key={t.id} style={{ border: '1px solid #e5e7eb', borderRadius: 12, padding: 12, marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <div>
                    <strong>{t.topic}</strong> — {t.user_phone} ({t.user_role})
                    <div style={{ fontSize: 13, marginTop: 4 }}>{t.description}</div>
                    {t.admin_note && <div style={{ fontSize: 12, color: '#16a34a', marginTop: 4 }}>Note: {t.admin_note}</div>}
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className={`badge ${t.status === 'resolved' ? 'badge-green' : 'badge-yellow'}`}>{t.status}</span>
                    {t.status === 'open' && (
                      <button className="btn btn-green" onClick={() => resolveTicket(t.id)}>Resolve</button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        )}

        {/* 11. OWNER VAULT (LOCKED OUT FOR STAFF) */}
        {tab === 'owner_vault' && adminTier === 'owner' && (
          <OwnerVault
            pricing={pricing}
            updatePricingField={updatePricingField}
            toggleSubscriptionMode={toggleSubscriptionMode}
            promos={promos}
            addPromo={addPromo}
            togglePromo={togglePromo}
            newPromoCode={newPromoCode}
            setNewPromoCode={setNewPromoCode}
            newPromoDiscount={newPromoDiscount}
            setNewPromoDiscount={setNewPromoDiscount}
            newPromoMax={newPromoMax}
            setNewPromoMax={setNewPromoMax}
            settingsForm={settingsForm}
            setSettingsForm={setSettingsForm}
            saveOwnerSettings={saveOwnerSettings}
            adminUsers={adminUsers}
            updateAdminTier={updateAdminTier}
            createStaffProfile={createStaffProfile}
          />
        )}

        {previewPhoto && (
          <div
            onClick={() => setPreviewPhoto(null)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.78)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 20,
              zIndex: 9999,
            }}
          >
            <div className="card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 640, width: '100%', textAlign: 'center' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <strong>{previewPhoto.label}</strong>
                <div style={{ display: 'flex', gap: 8 }}>
                  <a className="btn btn-outline" href={previewPhoto.url} target="_blank" rel="noreferrer">
                    <ExternalLink size={14} /> Open Original
                  </a>
                  <button className="btn btn-red" onClick={() => setPreviewPhoto(null)}>Close</button>
                </div>
              </div>
              <img
                src={previewPhoto.url}
                alt={previewPhoto.label}
                style={{ width: '100%', maxHeight: '72vh', objectFit: 'contain', borderRadius: 12, background: '#111' }}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
