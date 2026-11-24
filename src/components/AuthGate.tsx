import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Factory,
  KeyRound,
  Loader2,
  ShieldCheck,
  Tractor,
  UserPlus,
} from 'lucide-react';
import { auth, db, googleProvider } from '../firebase';
import { TRANSLATIONS } from '../i18n/translations';
import {
  DISTRICTS_BY_STATE,
  FARMING_TYPES,
  INDIAN_STATES,
  mapAuthErrorMessage,
  toInternalAuthEmail,
  validateIndianMobile,
  validateUserIdHandle,
  type Language,
  type UserPersona,
} from '../types/arviksha';

interface AuthGateProps {
  persona: UserPersona;
  language: Language;
  loggedOutNotice?: boolean;
  onBack: () => void;
  onToggleLanguage: () => void;
  onAuthFlowLock?: (locked: boolean) => void;
  onRegistrationComplete?: (uid: string) => Promise<void> | void;
  onClearLoggedOutNotice?: () => void;
}

type AuthMode = 'login' | 'register';

export const AuthGate: React.FC<AuthGateProps> = ({
  persona,
  language,
  loggedOutNotice = false,
  onBack,
  onToggleLanguage,
  onAuthFlowLock,
  onRegistrationComplete,
  onClearLoggedOutNotice,
}) => {
  const t = TRANSLATIONS[language];
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Login with User ID state
  const [loginUserId, setLoginUserId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register with User ID state
  const [regFullName, setRegFullName] = useState('');
  const [regUserId, setRegUserId] = useState('');
  const [regMobile, setRegMobile] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regState, setRegState] = useState('Karnataka');
  const [regDistrict, setRegDistrict] = useState('Hassan');
  const [regVillage, setRegVillage] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  const districtOptions = DISTRICTS_BY_STATE[regState] || [];

  const handleStateChange = (newState: string) => {
    setRegState(newState);
    const list = DISTRICTS_BY_STATE[newState] || [];
    if (list.length > 0 && !list.includes(regDistrict)) {
      setRegDistrict(list[0]);
    }
  };

  const handleGoogleSignIn = async () => {
    onClearLoggedOutNotice?.();
    setLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(mapAuthErrorMessage(err, 'google'));
    } finally {
      setLoading(false);
    }
  };

  const handleUserIdLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    onClearLoggedOutNotice?.();
    setError(null);

    const handleCheck = validateUserIdHandle(loginUserId);
    if (!handleCheck.valid) {
      setError(handleCheck.error || 'Please enter a valid User ID.');
      return;
    }
    if (!loginPassword) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, toInternalAuthEmail(handleCheck.normalized), loginPassword);
    } catch (err) {
      setError(mapAuthErrorMessage(err, 'login'));
    } finally {
      setLoading(false);
    }
  };

  const handleUserIdRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    onClearLoggedOutNotice?.();
    setError(null);

    if (regFullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    const handleCheck = validateUserIdHandle(regUserId);
    if (!handleCheck.valid) {
      setError(handleCheck.error || 'Please choose a valid User ID.');
      return;
    }

    const mobileCheck = validateIndianMobile(regMobile);
    if (!mobileCheck.valid) {
      setError(mobileCheck.error || 'Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    if (regAddress.trim().length < 3) {
      setError('Please enter your address.');
      return;
    }
    if (regDistrict.trim().length < 2) {
      setError('Please select or enter your district.');
      return;
    }
    if (regVillage.trim().length < 2) {
      setError('Please enter your village or locality.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setLoading(true);
    onAuthFlowLock?.(true);

    try {
      const internalEmail = toInternalAuthEmail(handleCheck.normalized);
      const cred = await createUserWithEmailAndPassword(auth, internalEmail, regPassword);
      const uid = cred.user.uid;

      try {
        await updateProfile(cred.user, {
          displayName: regFullName.trim().slice(0, 100),
        });

        const handleDocRef = doc(db, 'user_ids', handleCheck.normalized);
        const existingHandle = await getDoc(handleDocRef);
        if (existingHandle.exists() && existingHandle.data()?.uid !== uid) {
          throw new Error('HANDLE_TAKEN');
        }

        if (!existingHandle.exists()) {
          await setDoc(handleDocRef, {
            handle: handleCheck.normalized,
            uid,
            createdAt: serverTimestamp(),
          });
        }

        const cleanName = regFullName.trim().slice(0, 100);
        const cleanAddress = regAddress.trim().slice(0, 200);
        const cleanState = regState.trim().slice(0, 60);
        const cleanDistrict = regDistrict.trim().slice(0, 60);
        const cleanVillage = regVillage.trim().slice(0, 100);

        await Promise.all([
          setDoc(doc(db, 'farmers', uid), {
            uid,
            fullName: cleanName,
            userId: handleCheck.normalized,
            email: '',
            mobileNumber: mobileCheck.digits,
            address: cleanAddress,
            state: cleanState,
            district: cleanDistrict,
            village: cleanVillage,
            farmingType: FARMING_TYPES[0],
            mainCrops: ['Mixed Crops'],
            profileImage: '',
            sharePhoneWithConnections: true,
            preferredLanguage: language,
            accountType: 'userid',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
          setDoc(doc(db, 'farmer_profiles', uid), {
            userId: uid,
            name: cleanName,
            phone: mobileCheck.digits,
            state: cleanState,
            district: cleanDistrict,
            village: cleanVillage,
            farmingType: FARMING_TYPES[0],
            avatarUrl: '',
            sharePhoneWithConnections: true,
            mainCrops: ['Mixed Crops'],
            preferredLanguage: language,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }),
        ]);

        await onRegistrationComplete?.(uid);
      } catch (firestoreErr) {
        // Roll back newly created Auth user if handle was already claimed in Firestore
        await cred.user.delete().catch(() => {});
        if (firestoreErr instanceof Error && firestoreErr.message === 'HANDLE_TAKEN') {
          setError('This User ID is already taken. Please choose another unique User ID.');
        } else {
          setError(
            firestoreErr instanceof Error
              ? firestoreErr.message
              : 'Could not finish creating your farmer profile. Please try again.'
          );
        }
      }
    } catch (authErr) {
      setError(mapAuthErrorMessage(authErr, 'register'));
    } finally {
      onAuthFlowLock?.(false);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF8F1] text-[#14281D] flex flex-col">
      <header className="border-b border-[#DCE4D7] bg-[#FBF8F1]">
        <div className="max-w-4xl mx-auto px-5 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#14281D] hover:text-[#1B6B3A] cursor-pointer min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.backToHome}</span>
          </button>
          <button
            type="button"
            onClick={onToggleLanguage}
            className="px-3.5 py-2 rounded-xl border border-[#DCE4D7] bg-white text-xs font-semibold cursor-pointer"
          >
            {language === 'en' ? 'ಕನ್ನಡ' : 'English'}
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div
          className={`w-full bg-white border border-[#DCE4D7] rounded-2xl p-6 sm:p-8 shadow-sm ${
            persona === 'farmer' && authMode === 'register' ? 'max-w-xl' : 'max-w-md'
          }`}
        >
          <div className="flex items-center gap-3.5 mb-5">
            <div className="w-12 h-12 rounded-2xl bg-[#F1F5EE] flex items-center justify-center shrink-0">
              {persona === 'farmer' ? (
                <Tractor className="w-6 h-6 text-[#1B6B3A]" />
              ) : (
                <Factory className="w-6 h-6 text-[#D98A16]" />
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-[#1B6B3A]">
                {persona === 'farmer' ? t.farmerBtnTitle : t.communityBtnTitle}
              </p>
              <h1 className="font-display text-2xl font-bold text-[#14281D]">{t.signInTitle}</h1>
            </div>
          </div>

          <p className="text-sm text-[#4A5D50] leading-relaxed mb-5">
            {persona === 'farmer' ? t.signInFarmerDesc : t.signInCommunityDesc}
          </p>

          {loggedOutNotice && (
            <div className="mb-5 p-3.5 rounded-xl bg-[#EAF3EC] border border-[#1B6B3A]/25 text-xs text-[#14281D] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1B6B3A] shrink-0" />
              <span>{t.loggedOutBanner}</span>
            </div>
          )}

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed">
              {error}
            </div>
          )}

          {persona === 'community' ? (
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleGoogleSignIn()}
              className="w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl bg-[#1B6B3A] text-white font-semibold text-base hover:bg-[#14532D] disabled:opacity-60 transition-colors cursor-pointer min-h-[48px]"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <ShieldCheck className="w-5 h-5" />
              )}
              <span>{loading ? t.loading : t.continueWithGoogle}</span>
            </button>
          ) : (
            <div className="space-y-5">
              {/* Login / Register Mode Switch */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F1F5EE] border border-[#DCE4D7]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setError(null);
                  }}
                  className={`py-2.5 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-[#1B6B3A] text-white shadow-xs'
                      : 'text-[#4A5D50] hover:text-[#14281D]'
                  }`}
                >
                  <KeyRound className="w-4 h-4" />
                  <span>{t.loginTab}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setError(null);
                  }}
                  className={`py-2.5 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    authMode === 'register'
                      ? 'bg-[#1B6B3A] text-white shadow-xs'
                      : 'text-[#4A5D50] hover:text-[#14281D]'
                  }`}
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{t.registerTab}</span>
                </button>
              </div>

              {/* Option 1: Google Authentication */}
              <div className="p-4 rounded-xl bg-[#FBF8F1] border border-[#DCE4D7] space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#4A5D50]">
                  Option 1 · Google Account
                </p>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleGoogleSignIn()}
                  className="w-full flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-white border-2 border-[#1B6B3A] text-[#1B6B3A] font-semibold text-sm hover:bg-[#EAF3EC] disabled:opacity-60 transition-colors cursor-pointer min-h-[44px]"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                  <span>
                    {authMode === 'login' ? t.loginWithGoogle : t.continueWithGoogle}
                  </span>
                </button>
              </div>

              <div className="relative flex items-center justify-center">
                <div className="border-t border-[#DCE4D7] w-full" />
                <span className="bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-[#4A5D50] whitespace-nowrap">
                  Option 2 · {authMode === 'login' ? t.loginWithUserId : t.registerWithUserId}
                </span>
                <div className="border-t border-[#DCE4D7] w-full" />
              </div>

              {/* Option 2A: Login with User ID */}
              {authMode === 'login' ? (
                <form onSubmit={(e) => void handleUserIdLogin(e)} className="space-y-3.5">
                  <div>
                    <label className="block text-sm font-semibold text-[#14281D] mb-1">
                      {t.userIdLabel} *
                    </label>
                    <input
                      type="text"
                      required
                      autoComplete="username"
                      value={loginUserId}
                      onChange={(e) => setLoginUserId(e.target.value)}
                      placeholder="e.g., ravi123"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#14281D] mb-1">
                      {t.passwordLabel} *
                    </label>
                    <div className="relative">
                      <input
                        type={showLoginPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#4A5D50] hover:text-[#14281D] cursor-pointer"
                        aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                      >
                        {showLoginPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#1B6B3A] text-white font-semibold text-base hover:bg-[#14532D] disabled:opacity-60 transition-colors cursor-pointer min-h-[48px]"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{loading ? t.loading : t.loginBtn}</span>
                  </button>
                </form>
              ) : (
                /* Option 2B: Register with User ID */
                <form onSubmit={(e) => void handleUserIdRegister(e)} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#14281D] mb-1">
                        {t.fullName} *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        placeholder="e.g., Ravi"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#14281D] mb-1">
                        {t.userIdLabel} *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={30}
                        autoComplete="username"
                        value={regUserId}
                        onChange={(e) => setRegUserId(e.target.value)}
                        placeholder="e.g., ravi123"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
                      />
                      <p className="text-[11px] text-[#4A5D50] mt-0.5">
                        3–30 chars (letters, numbers, _, ., -)
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#14281D] mb-1">
                        {t.mobileNumber} *
                      </label>
                      <input
                        type="tel"
                        required
                        maxLength={15}
                        value={regMobile}
                        onChange={(e) => setRegMobile(e.target.value)}
                        placeholder="e.g., 9876543210"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#14281D] mb-1">
                        {t.addressLabel} *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={200}
                        value={regAddress}
                        onChange={(e) => setRegAddress(e.target.value)}
                        placeholder="House / Farm Road / Post"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#14281D] mb-1">
                        {t.state} *
                      </label>
                      <select
                        value={regState}
                        onChange={(e) => handleStateChange(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
                      >
                        {INDIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#14281D] mb-1">
                        {t.district} *
                      </label>
                      {districtOptions.length > 0 ? (
                        <select
                          value={regDistrict}
                          onChange={(e) => setRegDistrict(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
                        >
                          {districtOptions.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          required
                          maxLength={60}
                          value={regDistrict}
                          onChange={(e) => setRegDistrict(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
                        />
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#14281D] mb-1">
                        {t.villageLocality} *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={regVillage}
                        onChange={(e) => setRegVillage(e.target.value)}
                        placeholder="e.g., Belur"
                        className="w-full px-3 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#14281D] mb-1">
                        {t.passwordLabel} *
                      </label>
                      <div className="relative">
                        <input
                          type={showRegPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          autoComplete="new-password"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Min 6 characters"
                          className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#4A5D50] hover:text-[#14281D] cursor-pointer"
                          aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                        >
                          {showRegPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#14281D] mb-1">
                        {t.confirmPasswordLabel} *
                      </label>
                      <input
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#1B6B3A] text-white font-semibold text-base hover:bg-[#14532D] disabled:opacity-60 transition-colors cursor-pointer min-h-[48px]"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{loading ? t.loading : t.registerBtn}</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
