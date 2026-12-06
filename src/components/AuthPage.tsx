import React, { useState, useEffect } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  FileText,
  MapPin,
  ShieldCheck,
  Ticket,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { GuideLanguage, GuideSpecialty, TobaLocation } from '../types';
import { formatPackageDisplayTitle } from '../utils/packageDisplay';
import {
  validateEmail,
  validateGuideRegistrationForm,
  validateRegisterForm,
  type FieldErrors,
} from '../utils/validation';
import {
  CursorSpotlightCard,
  GorgaDivider,
  ScrollReveal,
} from './MotionPrimitives';

const LOCATIONS: TobaLocation[] = [
  'Samosir',
  'Tuktuk',
  'Tomok',
  'Parapat',
  'Balige',
  'Tele & Sipinsur',
];
const SPECIALTIES: GuideSpecialty[] = [
  'Budaya Batak',
  'Kuliner Lokal',
  'Wisata Alam',
  'Trekking',
  'Fotografi',
];
const LANGUAGES: GuideLanguage[] = ['Indonesia', 'Inggris', 'Batak'];

export function AuthPage() {
  const {
    authTab,
    pendingBookingPackageId,
    state,
    loginWithEmail,
    requestPasswordReset,
    registerTourist,
    registerGuideApplicant,
    completePasswordSetup,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<'login' | 'register' | 'register-guide'>(authTab);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setTab(authTab);
  }, [authTab]);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginEmailErr, setLoginEmailErr] = useState('');

  // Register Tourist state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regErrors, setRegErrors] = useState<
    FieldErrors<'name' | 'email' | 'phone' | 'password'>
  >({});
  const [regServerErr, setRegServerErr] = useState('');

  // Register Guide state
  const [gName, setGName] = useState('');
  const [gEmail, setGEmail] = useState('');
  const [gPhone, setGPhone] = useState('');
  const [gPassword, setGPassword] = useState('');
  const [gLocation, setGLocation] = useState<TobaLocation>('Samosir');
  const [gBio, setGBio] = useState('');
  const [gCert, setGCert] = useState('');
  const [gSpecialties, setGSpecialties] = useState<GuideSpecialty[]>(['Budaya Batak']);
  const [gLanguages, setGLanguages] = useState<GuideLanguage[]>(['Indonesia']);
  const [gDocName, setGDocName] = useState('');
  const [gErrors, setGErrors] = useState<Record<string, string>>({});
  const [gServerErr, setGServerErr] = useState('');

  const pendingPkg = pendingBookingPackageId
    ? state.packages.find((p) => p.id === pendingBookingPackageId)
    : null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setLoginError('');
    const emailCheck = validateEmail(loginEmail);
    if (emailCheck) {
      setLoginEmailErr(emailCheck);
      return;
    }
    setLoginEmailErr('');
    if (!loginPassword) {
      setLoginError('Kata sandi wajib diisi.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await loginWithEmail(loginEmail, loginPassword);
      if (!res.ok && res.error) {
        setLoginError(res.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordResetRequest = async () => {
    if (isSubmitting) return;
    setLoginError('');
    const emailCheck = validateEmail(loginEmail);
    if (emailCheck) {
      setLoginEmailErr(emailCheck);
      return;
    }
    setLoginEmailErr('');
    setIsSubmitting(true);
    try {
      const result = await requestPasswordReset(loginEmail);
      if (!result.ok) setLoginError(result.error ?? 'Permintaan pemulihan kata sandi gagal.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setRegServerErr('');
    const errs = validateRegisterForm({
      name: regName,
      email: regEmail,
      phone: regPhone,
      password: regPassword,
    });
    setRegErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsSubmitting(true);
    try {
      const res = await registerTourist({
        name: regName,
        email: regEmail,
        phone: regPhone,
        password: regPassword,
      });
      if (!res.ok && res.error) {
        setRegServerErr(res.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGuideRegSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setGServerErr('');
    const errs = validateGuideRegistrationForm({
      name: gName,
      email: gEmail,
      phone: gPhone,
      password: gPassword,
      location: gLocation,
      bio: gBio,
      certification: gCert,
      specialties: gSpecialties,
      languages: gLanguages,
      documentName: gDocName,
    });
    setGErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsSubmitting(true);
    try {
      const res = await registerGuideApplicant({
        name: gName,
        email: gEmail,
        phone: gPhone,
        password: gPassword,
        location: gLocation,
        bio: gBio,
        certification: gCert,
        specialties: gSpecialties,
        languages: gLanguages,
        documentName: gDocName,
      });
      if (!res.ok && res.error) {
        setGServerErr(res.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const [inviteFlow, setInviteFlow] = useState(
    () =>
      /type=(invite|recovery)/.test(window.location.hash) ||
      new URLSearchParams(window.location.search).has('code')
  );
  const [invitePassword, setInvitePassword] = useState('');
  const [invitePasswordConfirm, setInvitePasswordConfirm] = useState('');
  const [invitePasswordError, setInvitePasswordError] = useState('');

  const handlePasswordSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setInvitePasswordError('');
    if (invitePassword.length < 8) {
      setInvitePasswordError('Kata sandi minimal 8 karakter.');
      return;
    }
    if (invitePassword !== invitePasswordConfirm) {
      setInvitePasswordError('Konfirmasi kata sandi tidak sama.');
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await completePasswordSetup(invitePassword);
      if (result.ok) {
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname + window.location.search
        );
        setInviteFlow(false);
        showToast('Kata sandi berhasil disiapkan. Anda dapat menggunakan akun TobaGuide.');
      } else {
        setInvitePasswordError(result.error ?? 'Gagal menyimpan kata sandi.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleSpecialty = (spec: GuideSpecialty) => {
    setGSpecialties((prev) =>
      prev.includes(spec) ? prev.filter((s) => s !== spec) : [...prev, spec]
    );
  };

  const toggleLanguage = (lang: GuideLanguage) => {
    setGLanguages((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]
    );
  };

  if (inviteFlow) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-7 shadow-sm modal-panel-enter">
          <h1 className="font-editorial text-2xl font-semibold text-[#153B46]">
            Buat Kata Sandi Admin TobaGuide
          </h1>
          <p className="text-sm text-[#526063] mt-2 leading-relaxed">
            Undangan berhasil dibuka. Buat kata sandi pribadi sebelum menggunakan akun Admin.
          </p>
          {invitePasswordError && (
            <div className="mt-4 p-3 rounded-xl bg-[#FBF0EF] border border-[#E8C2BF] text-xs font-medium text-[#8E2B24]">
              {invitePasswordError}
            </div>
          )}
          <form onSubmit={handlePasswordSetup} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#153B46] mb-1.5">
                Kata sandi baru
              </label>
              <input
                type="password"
                minLength={8}
                required
                value={invitePassword}
                onChange={(e) => setInvitePassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
                autoComplete="new-password"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#153B46] mb-1.5">
                Konfirmasi kata sandi
              </label>
              <input
                type="password"
                minLength={8}
                required
                value={invitePasswordConfirm}
                onChange={(e) => setInvitePasswordConfirm(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
                autoComplete="new-password"
              />
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-[#2F7774] hover:bg-[#245F5C] disabled:opacity-60 disabled:cursor-not-allowed text-[#FCFBF8] text-sm font-semibold rounded-xl cursor-pointer transition-colors"
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan Kata Sandi'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      {pendingPkg && (
        <div className="mb-6 bg-[#EDF5F4] border border-[#BFDCD9] rounded-2xl p-4 flex items-center gap-3 page-enter">
          <CheckCircle2 className="w-5 h-5 text-[#2F7774] shrink-0" />
          <p className="text-sm text-[#153B46]">
            Anda memilih paket{' '}
            <span className="font-bold">{formatPackageDisplayTitle(pendingPkg)}</span>. Masuk atau
            daftar akun Wisatawan untuk langsung melanjutkan ke form pemesanan.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Auth Form */}
        <div className="lg:col-span-7 bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="flex flex-wrap gap-1 p-1 bg-[#F6F3EC] border border-[#E2D9C8] rounded-xl mb-6">
            <button
              type="button"
              onClick={() => setTab('login')}
              className={`flex-1 py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                tab === 'login'
                  ? 'bg-[#FCFBF8] text-[#153B46] shadow-sm border border-[#D8CEB8]'
                  : 'text-[#526063] hover:text-[#153B46]'
              }`}
            >
              Masuk Akun
            </button>
            <button
              type="button"
              onClick={() => setTab('register')}
              className={`flex-1 py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                tab === 'register'
                  ? 'bg-[#FCFBF8] text-[#153B46] shadow-sm border border-[#D8CEB8]'
                  : 'text-[#526063] hover:text-[#153B46]'
              }`}
            >
              Daftar Wisatawan
            </button>
            <button
              type="button"
              onClick={() => setTab('register-guide')}
              className={`flex-1 py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                tab === 'register-guide'
                  ? 'bg-[#FCFBF8] text-[#153B46] shadow-sm border border-[#D8CEB8]'
                  : 'text-[#526063] hover:text-[#153B46]'
              }`}
            >
              Daftar Sebagai Guide
            </button>
          </div>

          <div key={tab} className="page-enter">
            {tab === 'login' && (
              <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                <div>
                  <h1 className="font-editorial text-2xl font-semibold text-[#153B46]">
                    Masuk ke TobaGuide
                  </h1>
                  <p className="text-sm text-[#526063] mt-1">
                    Masuk menggunakan email dan kata sandi akun TobaGuide Anda.
                  </p>
                </div>

                {loginError && (
                  <div className="p-3 rounded-xl bg-[#FBF0EF] border border-[#E8C2BF] text-xs font-medium text-[#8E2B24]">
                    {loginError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold text-[#153B46] mb-1.5"
                  >
                    Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    placeholder="contoh@email.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                  />
                  {loginEmailErr && (
                    <p className="mt-1 text-xs text-[#8E2B24]">{loginEmailErr}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-[#153B46] mb-1.5"
                  >
                    Kata Sandi
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    placeholder="Masukkan kata sandi"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handlePasswordResetRequest}
                    className="text-xs font-semibold text-[#2F7774] hover:text-[#153B46] hover:underline cursor-pointer disabled:opacity-60"
                  >
                    Lupa kata sandi?
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 text-sm font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed rounded-xl transition-all cursor-pointer shadow-xs"
                >
                  {isSubmitting ? 'Memproses...' : 'Masuk Sekarang'}
                </button>
              </form>
            )}

            {tab === 'register' && (
              <form onSubmit={handleRegisterSubmit} noValidate className="space-y-4">
                <div>
                  <h1 className="font-editorial text-2xl font-semibold text-[#153B46]">
                    Daftar Akun Wisatawan
                  </h1>
                  <p className="text-sm text-[#526063] mt-1">
                    Simpan riwayat perjalanan, unduh tiket digital, dan pantau status konfirmasi
                    pemandu.
                  </p>
                </div>

                {regServerErr && (
                  <div className="p-3 rounded-xl bg-[#FBF0EF] border border-[#E8C2BF] text-xs font-medium text-[#8E2B24]">
                    {regServerErr}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="reg-name"
                    className="block text-xs font-semibold text-[#153B46] mb-1.5"
                  >
                    Nama Lengkap
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Contoh: Rina Hutagalung"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                  />
                  {regErrors.name && (
                    <p className="mt-1 text-xs text-[#8E2B24]">{regErrors.name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-xs font-semibold text-[#153B46] mb-1.5"
                  >
                    Email
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="contoh@email.com"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                  />
                  {regErrors.email && (
                    <p className="mt-1 text-xs text-[#8E2B24]">{regErrors.email}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reg-phone"
                    className="block text-xs font-semibold text-[#153B46] mb-1.5"
                  >
                    Nomor WhatsApp (+62)
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+62 812 3456 7890"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                  />
                  {regErrors.phone && (
                    <p className="mt-1 text-xs text-[#8E2B24]">{regErrors.phone}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-xs font-semibold text-[#153B46] mb-1.5"
                  >
                    Kata Sandi
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C] focus:outline-none focus:ring-2 focus:ring-[#2F7774]"
                  />
                  {regErrors.password && (
                    <p className="mt-1 text-xs text-[#8E2B24]">{regErrors.password}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 text-sm font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed rounded-xl transition-all cursor-pointer shadow-xs"
                >
                  {isSubmitting ? 'Mendaftarkan Akun...' : 'Daftar Akun Wisatawan'}
                </button>
              </form>
            )}

            {tab === 'register-guide' && (
              <form onSubmit={handleGuideRegSubmit} noValidate className="space-y-4">
                <div>
                  <h1 className="font-editorial text-2xl font-semibold text-[#153B46]">
                    Pendaftaran Pemandu Wisata Lokal
                  </h1>
                  <p className="text-sm text-[#526063] mt-1">
                    Pengajuan Anda akan berstatus{' '}
                    <span className="font-semibold text-[#153B46]">Menunggu Verifikasi Admin</span>{' '}
                    sebelum tampil di katalog publik.
                  </p>
                </div>

                {gServerErr && (
                  <div className="p-3 rounded-xl bg-[#FBF0EF] border border-[#E8C2BF] text-xs font-medium text-[#8E2B24]">
                    {gServerErr}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="g-name" className="block text-xs font-semibold text-[#153B46] mb-1">
                      Nama Lengkap
                    </label>
                    <input
                      id="g-name"
                      type="text"
                      value={gName}
                      onChange={(e) => setGName(e.target.value)}
                      placeholder="Contoh: Poltak Nababan"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
                    />
                    {gErrors.name && <p className="mt-1 text-xs text-[#8E2B24]">{gErrors.name}</p>}
                  </div>

                  <div>
                    <label
                      htmlFor="g-location"
                      className="block text-xs font-semibold text-[#153B46] mb-1"
                    >
                      Area Layanan Utama
                    </label>
                    <select
                      id="g-location"
                      value={gLocation}
                      onChange={(e) => setGLocation(e.target.value as TobaLocation)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
                    >
                      {LOCATIONS.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="g-email" className="block text-xs font-semibold text-[#153B46] mb-1">
                      Email
                    </label>
                    <input
                      id="g-email"
                      type="email"
                      value={gEmail}
                      onChange={(e) => setGEmail(e.target.value)}
                      placeholder="pemandu@email.com"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
                    />
                    {gErrors.email && <p className="mt-1 text-xs text-[#8E2B24]">{gErrors.email}</p>}
                  </div>

                  <div>
                    <label htmlFor="g-phone" className="block text-xs font-semibold text-[#153B46] mb-1">
                      Nomor WhatsApp (+62)
                    </label>
                    <input
                      id="g-phone"
                      type="tel"
                      value={gPhone}
                      onChange={(e) => setGPhone(e.target.value)}
                      placeholder="+62 812 3456 7890"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
                    />
                    {gErrors.phone && <p className="mt-1 text-xs text-[#8E2B24]">{gErrors.phone}</p>}
                  </div>
                </div>

                <div>
                  <label htmlFor="g-pass" className="block text-xs font-semibold text-[#153B46] mb-1">
                    Kata Sandi
                  </label>
                  <input
                    id="g-pass"
                    type="password"
                    value={gPassword}
                    onChange={(e) => setGPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
                  />
                  {gErrors.password && (
                    <p className="mt-1 text-xs text-[#8E2B24]">{gErrors.password}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="g-cert" className="block text-xs font-semibold text-[#153B46] mb-1">
                    Sertifikasi / Komunitas Lokal
                  </label>
                  <input
                    id="g-cert"
                    type="text"
                    value={gCert}
                    onChange={(e) => setGCert(e.target.value)}
                    placeholder="Contoh: Anggota HPI Sumut / Pokdarwis Samosir"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
                  />
                  {gErrors.certification && (
                    <p className="mt-1 text-xs text-[#8E2B24]">{gErrors.certification}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="g-bio" className="block text-xs font-semibold text-[#153B46] mb-1">
                    Perkenalan Singkat &amp; Pengalaman
                  </label>
                  <textarea
                    id="g-bio"
                    rows={3}
                    value={gBio}
                    onChange={(e) => setGBio(e.target.value)}
                    placeholder="Ceritakan pengalaman Anda memandu di kawasan Danau Toba..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6F3EC] border border-[#D8CEB8] rounded-xl text-[#202A2C]"
                  />
                  {gErrors.bio && <p className="mt-1 text-xs text-[#8E2B24]">{gErrors.bio}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <span className="block text-xs font-semibold text-[#153B46] mb-1.5">
                      Spesialisasi
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {SPECIALTIES.map((spec) => {
                        const active = gSpecialties.includes(spec);
                        return (
                          <button
                            key={spec}
                            type="button"
                            onClick={() => toggleSpecialty(spec)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-all ${
                              active
                                ? 'bg-[#E5F1EF] text-[#1D5451] border-[#2F7774]'
                                : 'bg-[#F6F3EC] text-[#526063] border-[#D8CEB8] hover:border-[#2F7774]/40'
                            }`}
                          >
                            {active && <Check className="w-3 h-3" />}
                            <span>{spec}</span>
                          </button>
                        );
                      })}
                    </div>
                    {gErrors.specialties && (
                      <p className="mt-1 text-xs text-[#8E2B24]">{gErrors.specialties}</p>
                    )}
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-[#153B46] mb-1.5">
                      Bahasa Dikuasai
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {LANGUAGES.map((lang) => {
                        const active = gLanguages.includes(lang);
                        return (
                          <button
                            key={lang}
                            type="button"
                            onClick={() => toggleLanguage(lang)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-all ${
                              active
                                ? 'bg-[#E5F1EF] text-[#1D5451] border-[#2F7774]'
                                : 'bg-[#F6F3EC] text-[#526063] border-[#D8CEB8] hover:border-[#2F7774]/40'
                            }`}
                          >
                            {active && <Check className="w-3 h-3" />}
                            <span>{lang}</span>
                          </button>
                        );
                      })}
                    </div>
                    {gErrors.languages && (
                      <p className="mt-1 text-xs text-[#8E2B24]">{gErrors.languages}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#153B46] mb-1.5">
                    Dokumen Identitas / Sertifikat Pemandu
                  </label>
                  <div className="bg-[#F6F3EC] border border-dashed border-[#D8CEB8] rounded-xl p-4 flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#153B46] bg-[#FCFBF8] hover:bg-[#E7DDCC]/75 border border-[#D8CEB8] rounded-xl cursor-pointer transition-colors">
                      <Upload className="w-4 h-4 text-[#2F7774]" />
                      <span>Pilih File Dokumen</span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) setGDocName(file.name);
                        }}
                      />
                    </label>
                    <span className="text-xs text-[#526063]">
                      Format PDF, JPG, atau PNG (KTP &amp; sertifikat HPI/Pokdarwis)
                    </span>
                  </div>
                  {gDocName && (
                    <p className="mt-2 text-xs text-[#224D3A] flex items-center gap-1.5 font-medium">
                      <FileText className="w-3.5 h-3.5" />
                      <span>Terlampir: {gDocName}</span>
                    </p>
                  )}
                  {gErrors.documentName && (
                    <p className="mt-1 text-xs text-[#8E2B24]">{gErrors.documentName}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 text-sm font-semibold text-[#FCFBF8] bg-[#2F7774] hover:bg-[#245F5C] active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed rounded-xl transition-all cursor-pointer shadow-xs"
                >
                  {isSubmitting ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan Guide'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Right Trust & Benefits Panel */}
        <ScrollReveal delayMs={60} className="lg:col-span-5">
          <aside className="bg-[#FCFBF8] border border-[#E2D9C8] rounded-2xl p-6 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B96D52] mb-1">
                Standar Layanan
              </p>
              <h2 className="font-editorial text-xl font-semibold text-[#153B46]">
                Keunggulan Platform TobaGuide
              </h2>
              <p className="mt-1.5 text-xs text-[#526063] leading-relaxed">
                Nikmati pengalaman menjelajahi Danau Toba yang aman, terencana, dan terhubung
                langsung dengan pemandu lokal berlisensi.
              </p>
            </div>

            <GorgaDivider tone="warm" />

            <div className="space-y-3">
              <CursorSpotlightCard
                lift={false}
                className="bg-[#F6F3EC]/75 border border-[#E2D9C8] rounded-xl p-4 flex items-start gap-3"
              >
                <ShieldCheck className="w-5 h-5 text-[#2F7774] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#153B46]">Pemandu Lokal Terverifikasi</p>
                  <p className="text-xs text-[#526063] mt-1 leading-relaxed">
                    Setiap pemandu melewati pemeriksaan identitas dan sertifikasi komunitas resmi
                    (HPI &amp; Pokdarwis Danau Toba).
                  </p>
                </div>
              </CursorSpotlightCard>

              <CursorSpotlightCard
                lift={false}
                className="bg-[#F6F3EC]/75 border border-[#E2D9C8] rounded-xl p-4 flex items-start gap-3"
              >
                <Ticket className="w-5 h-5 text-[#2F7774] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#153B46]">
                    Pembayaran &amp; Tiket Digital Resmi
                  </p>
                  <p className="text-xs text-[#526063] mt-1 leading-relaxed">
                    Pembayaran hanya dilakukan setelah pemandu mengonfirmasi jadwal, disertai
                    E-Ticket QR Code dan titik kumpul yang jelas.
                  </p>
                </div>
              </CursorSpotlightCard>

              <CursorSpotlightCard
                lift={false}
                className="bg-[#F6F3EC]/75 border border-[#E2D9C8] rounded-xl p-4 flex items-start gap-3"
              >
                <MapPin className="w-5 h-5 text-[#B96D52] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#153B46]">Jangkauan Seluruh Kawasan Toba</p>
                  <p className="text-xs text-[#526063] mt-1 leading-relaxed">
                    Tersedia rute terkurasi di Samosir, Tuktuk, Tomok, Parapat, Balige, hingga
                    kawasan Tele &amp; Sipinsur.
                  </p>
                </div>
              </CursorSpotlightCard>

              <CursorSpotlightCard
                lift={false}
                className="bg-[#F6F3EC]/75 border border-[#E2D9C8] rounded-xl p-4 flex items-start gap-3"
              >
                <Award className="w-5 h-5 text-[#B99A62] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-[#153B46]">Ulasan Wisatawan Tervalidasi</p>
                  <p className="text-xs text-[#526063] mt-1 leading-relaxed">
                    Rating dan ulasan hanya dapat dikirim oleh wisatawan yang telah menyelesaikan
                    perjalanan secara nyata.
                  </p>
                </div>
              </CursorSpotlightCard>
            </div>
          </aside>
        </ScrollReveal>
      </div>
    </div>
  );
}
