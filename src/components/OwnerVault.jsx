import React, { useState } from 'react';
import { Lock, Shield, Sliders, KeyRound, Gift, Smartphone, Users } from 'lucide-react';

const VEHICLE_LABELS = {
  bike: 'Bike / Low-Speed E-Scooter',
  e_rickshaw: 'E-Rickshaw',
  auto: 'Auto Rickshaw',
  cab: 'Mini Cab',
};

export function OwnerVault({
  pricing,
  updatePricingField,
  toggleSubscriptionMode,
  promos,
  addPromo,
  togglePromo,
  newPromoCode,
  setNewPromoCode,
  newPromoDiscount,
  setNewPromoDiscount,
  newPromoMax,
  setNewPromoMax,
  settingsForm,
  setSettingsForm,
  saveOwnerSettings,
  adminUsers,
  updateAdminTier,
  createStaffProfile,
}) {
  const [subTab, setSubTab] = useState('pricing'); // pricing | bank_keys | referral_updates | team
  const [staffPhone, setStaffPhone] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffTier, setStaffTier] = useState('staff');

  const updateField = (key, val) => setSettingsForm((prev) => ({ ...prev, [key]: val }));

  return (
    <div>
      <div
        className="card"
        style={{
          background: '#18181b',
          color: '#fff',
          borderColor: '#ffc107',
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Lock size={20} color="#ffc107" />
          <div>
            <strong style={{ color: '#ffc107' }}>OWNER SECURITY VAULT</strong>
            <div style={{ fontSize: 12, color: '#d4d4d8' }}>
              Locked for Office Staff — Only Owner can edit Bank Account, Per-KM Rates, Commission %, Referrals &amp; API Keys.
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            className={`btn ${subTab === 'pricing' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setSubTab('pricing')}
          >
            <Sliders size={14} /> Vehicle Pricing &amp; Commission
          </button>
          <button
            className={`btn ${subTab === 'bank_keys' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setSubTab('bank_keys')}
          >
            <KeyRound size={14} /> Bank, UPI &amp; API Keys
          </button>
          <button
            className={`btn ${subTab === 'referral_updates' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setSubTab('referral_updates')}
          >
            <Gift size={14} /> Referral &amp; App Updates
          </button>
          <button
            className={`btn ${subTab === 'team' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setSubTab('team')}
          >
            <Users size={14} /> Office Team Roles
          </button>
        </div>
      </div>

      {subTab === 'pricing' && (
        <div>
          <h3 style={{ marginBottom: 10, fontSize: 16 }}>
            Separate Per-KM Rate &amp; Commission Controls by Vehicle
          </h3>
          <div className="grid-2">
            {pricing.map((p) => (
              <div key={p.vehicle_category} className="card" style={{ borderLeft: '4px solid #ffc107' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <div>
                    <strong style={{ fontSize: 16 }}>
                      {VEHICLE_LABELS[p.vehicle_category] || p.vehicle_category.toUpperCase()}
                    </strong>
                    <div style={{ fontSize: 11, color: '#6b7280' }}>Category Key: {p.vehicle_category}</div>
                  </div>
                  <button
                    className={`btn ${p.subscription_mode_enabled ? 'btn-green' : 'btn-outline'}`}
                    onClick={() => toggleSubscriptionMode(p.vehicle_category)}
                  >
                    Daily Pass: {p.subscription_mode_enabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Base Fare (₹)</label>
                    <input
                      type="number"
                      className="input"
                      value={p.base_fare}
                      onChange={(e) => updatePricingField(p.vehicle_category, 'base_fare', e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Per-KM Rate (₹/km)</label>
                    <input
                      type="number"
                      className="input"
                      value={p.per_km_rate}
                      onChange={(e) => updatePricingField(p.vehicle_category, 'per_km_rate', e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Company Commission (%)</label>
                    <input
                      type="number"
                      className="input"
                      value={p.commission_percent}
                      onChange={(e) => updatePricingField(p.vehicle_category, 'commission_percent', e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Platform Fee (₹)</label>
                    <input
                      type="number"
                      className="input"
                      value={p.platform_fee}
                      onChange={(e) => updatePricingField(p.vehicle_category, 'platform_fee', e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Daily 0% Pass Price (₹)</label>
                    <input
                      type="number"
                      className="input"
                      value={p.daily_pass_price}
                      onChange={(e) => updatePricingField(p.vehicle_category, 'daily_pass_price', e.target.value)}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700 }}>Surge Multiplier (1.0 = None)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      max="2.5"
                      className="input"
                      value={p.surge_multiplier}
                      onChange={(e) => updatePricingField(p.vehicle_category, 'surge_multiplier', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="card" style={{ marginTop: 14 }}>
            <h3 style={{ marginBottom: 10, fontSize: 16 }}>Promo Coupons</h3>
            <form onSubmit={addPromo} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
              <input
                className="input"
                style={{ width: 170, marginTop: 0 }}
                placeholder="Code (e.g. HOLI25)"
                value={newPromoCode}
                onChange={(e) => setNewPromoCode(e.target.value)}
              />
              <input
                type="number"
                className="input"
                style={{ width: 100, marginTop: 0 }}
                placeholder="% Off"
                value={newPromoDiscount}
                onChange={(e) => setNewPromoDiscount(e.target.value)}
              />
              <input
                type="number"
                className="input"
                style={{ width: 120, marginTop: 0 }}
                placeholder="Max ₹ Off"
                value={newPromoMax}
                onChange={(e) => setNewPromoMax(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">Add Coupon</button>
            </form>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {promos.map((pr) => (
                <button
                  key={pr.code}
                  className={`btn ${pr.is_active ? 'btn-green' : 'btn-outline'}`}
                  onClick={() => togglePromo(pr.code, pr.is_active)}
                >
                  {pr.code} ({pr.discount_percent}% up to ₹{pr.max_discount}) — {pr.is_active ? 'ACTIVE' : 'PAUSED'}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'bank_keys' && (
        <form className="card" onSubmit={saveOwnerSettings}>
          <h3 style={{ marginBottom: 10, fontSize: 16 }}>
            <Shield size={16} /> Company Bank, UPI, Min Wallet Lock &amp; API Keys
          </h3>
          <div className="grid-2">
            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Company Display Name</label>
              <input
                className="input"
                value={settingsForm.company_name || ''}
                onChange={(e) => updateField('company_name', e.target.value)}
              />
              <div style={{ height: 10 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Owner Security &amp; Recovery Email (For Forgot Password Only)</label>
              <input
                type="email"
                className="input"
                placeholder="owner@goturant.dpdns.org"
                value={settingsForm.owner_email || ''}
                onChange={(e) => updateField('owner_email', e.target.value)}
              />
              <div style={{ height: 10 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Company Merchant UPI ID (Receives Online Payments &amp; QR)</label>
              <input
                className="input"
                placeholder="goturant@okicici"
                value={settingsForm.company_upi_id || ''}
                onChange={(e) => updateField('company_upi_id', e.target.value)}
              />
              <div style={{ height: 10 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Captain Minimum Wallet Maintenance Lock (₹)</label>
              <input
                type="number"
                className="input"
                value={settingsForm.min_captain_wallet ?? 100}
                onChange={(e) => updateField('min_captain_wallet', Number(e.target.value) || 0)}
              />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Company Bank Account Holder</label>
              <input
                className="input"
                value={settingsForm.company_bank_holder || ''}
                onChange={(e) => updateField('company_bank_holder', e.target.value)}
              />
              <div style={{ height: 10 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Company Bank Account Number</label>
              <input
                className="input"
                value={settingsForm.company_bank_account || ''}
                onChange={(e) => updateField('company_bank_account', e.target.value)}
              />
              <div style={{ height: 10 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Company Bank IFSC Code</label>
              <input
                className="input"
                value={settingsForm.company_bank_ifsc || ''}
                onChange={(e) => updateField('company_bank_ifsc', e.target.value.toUpperCase())}
              />
              <div style={{ height: 10 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Razorpay Key ID (Add later when Razorpay KYC approves)</label>
              <input
                className="input"
                placeholder="rzp_live_..."
                value={settingsForm.razorpay_key_id || ''}
                onChange={(e) => updateField('razorpay_key_id', e.target.value)}
              />
              <div style={{ height: 10 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Google Maps / Places API Key (Add later for full village POI)</label>
              <input
                className="input"
                placeholder="AIzaSy..."
                value={settingsForm.google_places_api_key || ''}
                onChange={(e) => updateField('google_places_api_key', e.target.value)}
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: 16 }}>
            Save Owner Bank &amp; Security Settings
          </button>
        </form>
      )}

      {subTab === 'referral_updates' && (
        <form className="card" onSubmit={saveOwnerSettings}>
          <div className="grid-2">
            <div>
              <h3 style={{ marginBottom: 10, fontSize: 16 }}>
                <Gift size={16} /> Custom Referral Bonus Rules (Editable Anytime)
              </h3>
              <label style={{ fontSize: 12, fontWeight: 700 }}>Required Completed Rides to Unlock Referral Bonus (1 or 2)</label>
              <input
                type="number"
                min="1"
                max="10"
                className="input"
                value={settingsForm.referral_required_rides ?? 2}
                onChange={(e) => updateField('referral_required_rides', Number(e.target.value) || 1)}
              />
              <div style={{ height: 10 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Passenger Referral Bonus (Added to Passenger Wallet ₹)</label>
              <input
                type="number"
                min="0"
                className="input"
                value={settingsForm.referral_bonus_amount ?? 50}
                onChange={(e) => updateField('referral_bonus_amount', Number(e.target.value) || 0)}
              />
              <div style={{ height: 10 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Captain Referral Bonus (Added to Captain Wallet ₹)</label>
              <input
                type="number"
                min="0"
                className="input"
                value={settingsForm.captain_referral_bonus ?? 100}
                onChange={(e) => updateField('captain_referral_bonus', Number(e.target.value) || 0)}
              />
              <div style={{ height: 10 }} />
              <label style={{ fontSize: 12, fontWeight: 700 }}>Official Website Booking URL</label>
              <input
                className="input"
                value={settingsForm.web_booking_url || 'https://goturant.dpdns.org'}
                onChange={(e) => updateField('web_booking_url', e.target.value)}
              />
            </div>

            <div>
              <h3 style={{ marginBottom: 10, fontSize: 16 }}>
                <Smartphone size={16} /> OTA App Update Control (Alerts Existing Phones)
              </h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 11, fontWeight: 700 }}>Passenger Latest Version</label>
                  <input
                    className="input"
                    value={settingsForm.passenger_latest_version || '2.0.0'}
                    onChange={(e) => updateField('passenger_latest_version', e.target.value)}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 11, fontWeight: 700 }}>Passenger Version Code (Build #)</label>
                  <input
                    type="number"
                    className="input"
                    value={settingsForm.passenger_min_version_code ?? 2}
                    onChange={(e) => updateField('passenger_min_version_code', Number(e.target.value) || 2)}
                  />
                </div>
              </div>
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>Passenger Play Store / APK URL</label>
              <input
                className="input"
                placeholder="https://play.google.com/store/apps/details?id=in.goturant.passenger"
                value={settingsForm.passenger_play_store_url || ''}
                onChange={(e) => updateField('passenger_play_store_url', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>Passenger Direct APK Fallback URL</label>
              <input
                className="input"
                value={settingsForm.passenger_apk_url || ''}
                onChange={(e) => updateField('passenger_apk_url', e.target.value)}
              />
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>Passenger Apple App Store URL</label>
              <input
                className="input"
                value={settingsForm.passenger_app_store_url || ''}
                onChange={(e) => updateField('passenger_app_store_url', e.target.value)}
              />
              <div style={{ height: 10 }} />
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 11, fontWeight: 700 }}>Captain Latest Version</label>
                  <input
                    className="input"
                    value={settingsForm.captain_latest_version || '2.0.0'}
                    onChange={(e) => updateField('captain_latest_version', e.target.value)}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 11, fontWeight: 700 }}>Captain Version Code</label>
                  <input
                    type="number"
                    className="input"
                    value={settingsForm.captain_min_version_code ?? 2}
                    onChange={(e) => updateField('captain_min_version_code', Number(e.target.value) || 2)}
                  />
                </div>
              </div>
              <div style={{ height: 8 }} />
              <label style={{ fontSize: 11, fontWeight: 700 }}>Captain Play Store / APK URL</label>
              <input
                className="input"
                value={settingsForm.captain_apk_url || ''}
                onChange={(e) => updateField('captain_apk_url', e.target.value)}
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: 16 }}>
            Save Referral &amp; App Update Config
          </button>
        </form>
      )}

      {subTab === 'team' && (
        <div className="grid-2">
          <form
            className="card"
            onSubmit={async (e) => {
              e.preventDefault();
              await createStaffProfile({
                phone: staffPhone,
                fullName: staffName,
                email: staffEmail,
                adminTier: staffTier,
              });
              setStaffPhone('');
              setStaffName('');
              setStaffEmail('');
            }}
          >
            <h3 style={{ marginBottom: 8, fontSize: 16 }}>Add / Assign Office Staff Member</h3>
            <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 10 }}>
              1. Create user in Supabase Auth (Email+Password). 2. Register their email &amp; phone below with <strong>staff</strong> tier so Bank/Pricing/Keys remain locked.
            </p>
            <label style={{ fontSize: 12, fontWeight: 700 }}>Staff Full Name</label>
            <input className="input" required value={staffName} onChange={(e) => setStaffName(e.target.value)} />
            <div style={{ height: 8 }} />
            <label style={{ fontSize: 12, fontWeight: 700 }}>Staff Login Email (Must match Supabase Auth)</label>
            <input type="email" className="input" required value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)} />
            <div style={{ height: 8 }} />
            <label style={{ fontSize: 12, fontWeight: 700 }}>Staff Mobile</label>
            <input className="input" required value={staffPhone} onChange={(e) => setStaffPhone(e.target.value)} />
            <div style={{ height: 8 }} />
            <label style={{ fontSize: 12, fontWeight: 700 }}>Access Role</label>
            <select className="input" value={staffTier} onChange={(e) => setStaffTier(e.target.value)}>
              <option value="staff">Office Staff (KYC, History, Support Only)</option>
              <option value="owner">Co-Owner (Full Vault Access)</option>
            </select>
            <button type="submit" className="btn btn-primary" style={{ marginTop: 12 }}>Save Admin Team Member</button>
          </form>

          <div className="card">
            <h3 style={{ marginBottom: 10, fontSize: 16 }}>Admin Panel Access List ({adminUsers.length})</h3>
            {adminUsers.map((u) => (
              <div
                key={u.id}
                style={{
                  padding: '10px 0',
                  borderBottom: '1px solid #e5e7eb',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <div>
                  <strong>{u.full_name || 'Admin'}</strong> ({u.admin_tier || 'owner'})
                  <div style={{ fontSize: 12, color: '#6b7280' }}>{u.email || u.phone}</div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => updateAdminTier(u.id, u.admin_tier === 'owner' ? 'staff' : 'owner')}
                  >
                    Switch to {u.admin_tier === 'owner' ? 'Staff' : 'Owner'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
