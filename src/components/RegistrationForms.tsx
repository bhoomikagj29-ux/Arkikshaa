import React, { useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Loader2, CheckCircle2, ArrowLeft, Camera, ShieldCheck } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { TRANSLATIONS } from '../i18n/translations';
import {
  COMMON_CROPS,
  compressAvatarToDataUrl,
  DISTRICTS_BY_STATE,
  FARMING_TYPES,
  INDIAN_STATES,
  INDUSTRY_TYPES,
  validateIndianMobile,
  validateUserIdHandle,
  type AccountType,
  type CommunityProfile,
  type FarmerProfile,
  type Language,
} from '../types/arviksha';
import { FarmerAvatar } from './AgriculturalArt';

interface FarmerRegProps {
  userId: string;
  defaultName?: string;
  defaultEmail?: string;
  accountType?: AccountType;
  existingProfile?: FarmerProfile | null;
  language: Language;
  onSaved: () => void;
  onBack?: () => void;
}

export const FarmerRegistrationForm: React.FC<FarmerRegProps> = ({
  userId,
  defaultName = '',
  defaultEmail = '',
  accountType = 'google',
  existingProfile,
  language,
  onSaved,
  onBack,
}) => {
  const t = TRANSLATIONS[language];
  const effectiveAccountType: AccountType = existingProfile?.accountType || accountType;
  const effectiveEmail =
    existingProfile?.email ?? (effectiveAccountType === 'google' ? defaultEmail : '');
  const hasLockedHandle = Boolean(existingProfile?.farmerUserId);

  const [name, setName] = useState(existingProfile?.name || defaultName);
  const [farmerUserId, setFarmerUserId] = useState(
    existingProfile?.farmerUserId || `farmer_${userId.slice(0, 6).toLowerCase()}`
  );
  const [phone, setPhone] = useState(existingProfile?.phone || '');
  const [address, setAddress] = useState(existingProfile?.address || '');
  const [state, setState] = useState(existingProfile?.state || 'Karnataka');
  const [district, setDistrict] = useState(existingProfile?.district || 'Hassan');
  const [village, setVillage] = useState(existingProfile?.village || '');
  const [farmingType, setFarmingType] = useState(
    existingProfile?.farmingType || FARMING_TYPES[0]
  );
  const [avatarUrl, setAvatarUrl] = useState(existingProfile?.avatarUrl || '');
  const [sharePhoneWithConnections, setSharePhoneWithConnections] = useState(
    existingProfile?.sharePhoneWithConnections ?? true
  );
  const [cropsText, setCropsText] = useState(
    existingProfile?.mainCrops?.join(', ') || 'Tomato, Rice (Paddy)'
  );
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const districtOptions = DISTRICTS_BY_STATE[state] || [];

  const handleStateChange = (newState: string) => {
    setState(newState);
    const list = DISTRICTS_BY_STATE[newState] || [];
    if (list.length > 0 && !list.includes(district)) {
      setDistrict(list[0]);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setError(null);
    try {
      const compressed = await compressAvatarToDataUrl(file);
      setAvatarUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process profile picture.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const toggleCropSuggestion = (crop: string) => {
    const current = cropsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (current.some((c) => c.toLowerCase() === crop.toLowerCase())) {
      const next = current.filter((c) => c.toLowerCase() !== crop.toLowerCase());
      setCropsText(next.join(', '));
    } else {
      setCropsText([...current, crop].slice(0, 15).join(', '));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const parsedCrops = cropsText
      .split(',')
      .map((c) => c.trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 15);

    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }

    const handleCheck = validateUserIdHandle(
      hasLockedHandle ? existingProfile?.farmerUserId || farmerUserId : farmerUserId
    );
    if (!handleCheck.valid) {
      setError(handleCheck.error || 'Please choose a valid Unique User ID.');
      return;
    }

    const mobileCheck = validateIndianMobile(phone);
    if (!mobileCheck.valid) {
      setError(mobileCheck.error || 'Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    if (village.trim().length < 2) {
      setError('Please enter your village or locality.');
      return;
    }
    if (parsedCrops.length === 0) {
      setError('Please enter at least one crop you cultivate.');
      return;
    }

    setSaving(true);
    try {
      // Reserve handle if not already locked to this user
      const handleRef = doc(db, 'user_ids', handleCheck.normalized);
      const handleSnap = await getDoc(handleRef);
      if (handleSnap.exists() && handleSnap.data()?.uid !== userId) {
        setError('This User ID is already taken by another farmer. Please choose another.');
        setSaving(false);
        return;
      }
      if (!handleSnap.exists()) {
        await setDoc(handleRef, {
          handle: handleCheck.normalized,
          uid: userId,
          createdAt: serverTimestamp(),
        });
      }

      const cleanName = name.trim().slice(0, 100);
      const cleanAddress = address.trim().slice(0, 200);
      const cleanState = state.trim().slice(0, 60);
      const cleanDistrict = district.trim().slice(0, 60);
      const cleanVillage = village.trim().slice(0, 100);
      const cleanFarmingType = farmingType.trim().slice(0, 80);
      const cleanAvatar = avatarUrl.slice(0, 150000);
      const cleanEmail = effectiveEmail.trim().slice(0, 120);

      const farmerAccountRef = doc(db, 'farmers', userId);
      const legacyProfileRef = doc(db, 'farmer_profiles', userId);
      const [farmerAccountSnap, legacyProfileSnap] = await Promise.all([
        getDoc(farmerAccountRef),
        getDoc(legacyProfileRef),
      ]);

      const farmerAccountOp = farmerAccountSnap.exists()
        ? updateDoc(farmerAccountRef, {
            fullName: cleanName,
            userId: handleCheck.normalized,
            email: cleanEmail,
            mobileNumber: mobileCheck.digits,
            address: cleanAddress,
            state: cleanState,
            district: cleanDistrict,
            village: cleanVillage,
            farmingType: cleanFarmingType,
            mainCrops: parsedCrops,
            profileImage: cleanAvatar,
            sharePhoneWithConnections,
            preferredLanguage: language,
            updatedAt: serverTimestamp(),
          })
        : setDoc(farmerAccountRef, {
            uid: userId,
            fullName: cleanName,
            userId: handleCheck.normalized,
            email: cleanEmail,
            mobileNumber: mobileCheck.digits,
            address: cleanAddress,
            state: cleanState,
            district: cleanDistrict,
            village: cleanVillage,
            farmingType: cleanFarmingType,
            mainCrops: parsedCrops,
            profileImage: cleanAvatar,
            sharePhoneWithConnections,
            preferredLanguage: language,
            accountType: effectiveAccountType,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

      const legacyProfileOp = legacyProfileSnap.exists()
        ? updateDoc(legacyProfileRef, {
            name: cleanName,
            phone: mobileCheck.digits,
            state: cleanState,
            district: cleanDistrict,
            village: cleanVillage,
            farmingType: cleanFarmingType,
            avatarUrl: cleanAvatar,
            sharePhoneWithConnections,
            mainCrops: parsedCrops,
            preferredLanguage: language,
            updatedAt: serverTimestamp(),
          })
        : setDoc(legacyProfileRef, {
            userId,
            name: cleanName,
            phone: mobileCheck.digits,
            state: cleanState,
            district: cleanDistrict,
            village: cleanVillage,
            farmingType: cleanFarmingType,
            avatarUrl: cleanAvatar,
            sharePhoneWithConnections,
            mainCrops: parsedCrops,
            preferredLanguage: language,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

      await Promise.all([farmerAccountOp, legacyProfileOp]);

      setSuccessMsg(
        language === 'kn' ? 'ರೈತರ ವಿವರಗಳನ್ನು ಉಳಿಸಲಾಗಿದೆ!' : 'Farmer profile saved successfully!'
      );
      onSaved();
    } catch (err) {
      try {
        handleFirestoreError(
          err,
          existingProfile ? OperationType.UPDATE : OperationType.CREATE,
          `farmers/${userId}`
        );
      } catch (wrapped) {
        setError(wrapped instanceof Error ? wrapped.message : 'Failed to save profile.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white border border-[#DCE4D7] rounded-2xl p-6 sm:p-8 shadow-sm">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4A5D50] hover:text-[#14281D] mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.backToHome}</span>
        </button>
      )}
      <h2 className="font-display text-2xl font-bold text-[#14281D] mb-1">
        {existingProfile ? t.editProfile : t.farmerRegTitle}
      </h2>
      <p className="text-sm text-[#4A5D50] mb-6">{t.farmerRegSub}</p>

      {effectiveEmail && (
        <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-[#EAF3EC]/70 border border-[#DCE4D7] text-xs text-[#14281D] flex items-center justify-between gap-2">
          <span>
            Verified Google Email: <strong>{effectiveEmail}</strong>
          </span>
          <span className="px-2 py-0.5 rounded-md bg-white border border-[#DCE4D7] font-semibold text-[#1B6B3A]">
            Google Account
          </span>
        </div>
      )}

      {error && (
        <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="mb-4 p-3.5 rounded-xl bg-[#EAF3EC] border border-[#1B6B3A]/25 text-sm text-[#14281D] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#1B6B3A]" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Profile Picture Upload */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-[#FBF8F1] border border-[#DCE4D7]">
          <FarmerAvatar name={name || 'Farmer'} avatarUrl={avatarUrl} sizeClass="w-16 h-16" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[#14281D]">{t.profilePhoto}</p>
            <p className="text-xs text-[#4A5D50] mb-2">
              {language === 'kn'
                ? 'ಇತರ ರೈತರು ಮತ್ತು ಖರೀದಿದಾರರು ನಿಮ್ಮನ್ನು ಗುರುತಿಸಲು ಫೋಟೋ ಸೇರಿಸಿ.'
                : 'Helps other farmers and buyers recognize you in the community feed.'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#DCE4D7] text-xs font-semibold text-[#1B6B3A] hover:bg-[#EAF3EC] cursor-pointer">
                <Camera className="w-3.5 h-3.5" />
                <span>
                  {uploadingAvatar
                    ? 'Processing...'
                    : avatarUrl
                    ? 'Change Photo'
                    : 'Upload Photo'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleAvatarUpload(e)}
                  className="hidden"
                />
              </label>
              {avatarUrl && (
                <button
                  type="button"
                  onClick={() => setAvatarUrl('')}
                  className="px-3 py-2 rounded-xl text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  Use Default Avatar
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#14281D] mb-1.5">
              {t.fullName} *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Ravi Kumar"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#14281D] mb-1.5">
              {t.userIdLabel} *
            </label>
            <input
              type="text"
              required
              disabled={hasLockedHandle}
              maxLength={30}
              value={farmerUserId}
              onChange={(e) => setFarmerUserId(e.target.value)}
              placeholder="e.g., ravi123"
              className={`w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] text-sm focus:outline-none focus:border-[#1B6B3A] ${
                hasLockedHandle ? 'bg-[#F1F5EE] text-[#4A5D50] cursor-not-allowed' : 'bg-[#FBF8F1]'
              }`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#14281D] mb-1.5">
              {t.mobileNumber} *
            </label>
            <input
              type="tel"
              required
              maxLength={15}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g., 9876543210"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#14281D] mb-1.5">
              {t.addressLabel}
            </label>
            <input
              type="text"
              maxLength={200}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g., Main Road, Belur Hobli"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#14281D] mb-1.5">
              {t.state} *
            </label>
            <select
              value={state}
              onChange={(e) => handleStateChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
            >
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#14281D] mb-1.5">
              {t.district} *
            </label>
            {districtOptions.length > 0 ? (
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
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
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
              />
            )}
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#14281D] mb-1.5">
              {t.villageLocality} *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              placeholder="e.g., Belur Road"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#14281D] mb-1.5">
            {t.farmingType} *
          </label>
          <select
            value={farmingType}
            onChange={(e) => setFarmingType(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
          >
            {FARMING_TYPES.map((ft) => (
              <option key={ft} value={ft}>
                {ft}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#14281D] mb-1.5">
            {t.mainCrops} *
          </label>
          <input
            type="text"
            required
            value={cropsText}
            onChange={(e) => setCropsText(e.target.value)}
            placeholder="Tomato, Rice, Ragi"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
          />
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {COMMON_CROPS.slice(0, 9).map((crop) => {
              const active = cropsText.toLowerCase().includes(crop.toLowerCase());
              return (
                <button
                  key={crop}
                  type="button"
                  onClick={() => toggleCropSuggestion(crop)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1B6B3A] text-white border-[#1B6B3A]'
                      : 'bg-[#F1F5EE] text-[#14281D] border-[#DCE4D7] hover:bg-[#E4ECE0]'
                  }`}
                >
                  {crop}
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#EAF3EC]/60 border border-[#DCE4D7] text-xs text-[#14281D] cursor-pointer">
          <input
            type="checkbox"
            checked={sharePhoneWithConnections}
            onChange={(e) => setSharePhoneWithConnections(e.target.checked)}
            className="mt-0.5 rounded border-[#DCE4D7] text-[#1B6B3A]"
          />
          <span className="flex items-center gap-1.5 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-[#1B6B3A] shrink-0" />
            <span>{t.sharePhoneLabel}</span>
          </span>
        </label>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving || uploadingAvatar}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#1B6B3A] text-white font-semibold text-sm hover:bg-[#14532D] disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer min-h-[44px]"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{t.saveProfile}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

interface CommunityRegProps {
  userId: string;
  defaultName?: string;
  defaultEmail?: string;
  existingProfile?: CommunityProfile | null;
  language: Language;
  onSaved: () => void;
  onBack?: () => void;
}

export const CommunityRegistrationForm: React.FC<CommunityRegProps> = ({
  userId,
  defaultName = '',
  defaultEmail = '',
  existingProfile,
  language,
  onSaved,
  onBack,
}) => {
  const t = TRANSLATIONS[language];
  const [companyName, setCompanyName] = useState(existingProfile?.companyName || '');
  const [contactPerson, setContactPerson] = useState(
    existingProfile?.contactPerson || defaultName
  );
  const [phone, setPhone] = useState(existingProfile?.phone || '');
  const [email, setEmail] = useState(existingProfile?.email || defaultEmail);
  const [industryType, setIndustryType] = useState(
    existingProfile?.industryType || INDUSTRY_TYPES[0]
  );
  const [state, setState] = useState(existingProfile?.state || 'Karnataka');
  const [district, setDistrict] = useState(existingProfile?.district || 'Bengaluru');
  const [businessAddress, setBusinessAddress] = useState(
    existingProfile?.businessAddress || ''
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const districtOptions = DISTRICTS_BY_STATE[state] || [];

  const handleStateChange = (newState: string) => {
    setState(newState);
    const list = DISTRICTS_BY_STATE[newState] || [];
    if (list.length > 0 && !list.includes(district)) {
      setDistrict(list[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (companyName.trim().length < 2 || contactPerson.trim().length < 2) {
      setError('Please enter your company and contact person name.');
      return;
    }
    if (phone.trim().length < 7 || !email.includes('@')) {
      setError('Please enter a valid mobile number and email address.');
      return;
    }
    if (businessAddress.trim().length < 4) {
      setError('Please enter your business address.');
      return;
    }

    setSaving(true);
    const docRef = doc(db, 'community_profiles', userId);
    try {
      if (existingProfile) {
        await updateDoc(docRef, {
          companyName: companyName.trim().slice(0, 120),
          contactPerson: contactPerson.trim().slice(0, 100),
          phone: phone.trim().slice(0, 20),
          email: email.trim().slice(0, 120),
          industryType: industryType.trim().slice(0, 80),
          state: state.trim().slice(0, 60),
          district: district.trim().slice(0, 60),
          businessAddress: businessAddress.trim().slice(0, 200),
          preferredLanguage: language,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(docRef, {
          userId,
          companyName: companyName.trim().slice(0, 120),
          contactPerson: contactPerson.trim().slice(0, 100),
          phone: phone.trim().slice(0, 20),
          email: email.trim().slice(0, 120),
          industryType: industryType.trim().slice(0, 80),
          state: state.trim().slice(0, 60),
          district: district.trim().slice(0, 60),
          businessAddress: businessAddress.trim().slice(0, 200),
          preferredLanguage: language,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setSuccessMsg(
        language === 'kn' ? 'ಕಂಪನಿಯ ವಿವರಗಳನ್ನು ಉಳಿಸಲಾಗಿದೆ!' : 'Company profile saved successfully!'
      );
      onSaved();
    } catch (err) {
      try {
        handleFirestoreError(
          err,
          existingProfile ? OperationType.UPDATE : OperationType.CREATE,
          `community_profiles/${userId}`
        );
      } catch (wrapped) {
        setError(wrapped instanceof Error ? wrapped.message : 'Failed to save profile.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white border border-[#DCE4D7] rounded-2xl p-6 sm:p-8 shadow-sm">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4A5D50] hover:text-[#14281D] mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.backToHome}</span>
        </button>
      )}
      <h2 className="font-display text-2xl font-bold text-[#14281D] mb-1">
        {existingProfile ? t.editProfile : t.communityRegTitle}
      </h2>
      <p className="text-sm text-[#4A5D50] mb-6">{t.communityRegSub}</p>

      {error && (
        <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="mb-4 p-3.5 rounded-xl bg-[#EAF3EC] border border-[#1B6B3A]/25 text-sm text-[#14281D] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#1B6B3A]" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#14281D] mb-1.5">
              {t.companyName} *
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g., Malnad Mango Pulp Foods"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#14281D] mb-1.5">
              {t.contactPerson} *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#14281D] mb-1.5">
              {t.mobileNumber} *
            </label>
            <input
              type="tel"
              required
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g., 9845012345"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#14281D] mb-1.5">
              {t.emailAddress} *
            </label>
            <input
              type="email"
              required
              maxLength={120}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-semibold text-[#14281D] mb-1.5">
              {t.industryType} *
            </label>
            <select
              value={industryType}
              onChange={(e) => setIndustryType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
            >
              {INDUSTRY_TYPES.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#14281D] mb-1.5">
              {t.state} *
            </label>
            <select
              value={state}
              onChange={(e) => handleStateChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
            >
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#14281D] mb-1.5">
              {t.district} *
            </label>
            {districtOptions.length > 0 ? (
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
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
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
              />
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-[#14281D] mb-1.5">
            {t.businessAddress} *
          </label>
          <input
            type="text"
            required
            maxLength={200}
            value={businessAddress}
            onChange={(e) => setBusinessAddress(e.target.value)}
            placeholder="Industrial Estate, Peenya / Mysuru Road"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#1B6B3A]"
          />
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#1B6B3A] text-white font-semibold text-sm hover:bg-[#14532D] disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer min-h-[44px]"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{t.saveProfile}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
