import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { AuthGate } from './components/AuthGate';
import { FarmerDashboard } from './components/FarmerDashboard';
import { CommunityDashboard } from './components/CommunityDashboard';
import { MarketPricesView } from './components/MarketPricesView';
import { KrishiAssistantView } from './components/KrishiAssistantView';
import type {
  AccountType,
  CommunityProfile,
  FarmerAccountDoc,
  FarmerProfile,
  Language,
  UserPersona,
} from './types/arviksha';

type AppRoute =
  | 'landing'
  | 'farmer'
  | 'community'
  | 'public_prices'
  | 'public_assistant';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [language, setLanguage] = useState<Language>('en');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [farmerProfile, setFarmerProfile] = useState<FarmerProfile | null>(null);
  const [communityProfile, setCommunityProfile] = useState<CommunityProfile | null>(null);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [authFlowLocked, setAuthFlowLocked] = useState(false);
  const [justLoggedOut, setJustLoggedOut] = useState(false);
  const authFlowLockedRef = useRef(false);

  const handleSetAuthFlowLock = useCallback((locked: boolean) => {
    authFlowLockedRef.current = locked;
    setAuthFlowLocked(locked);
  }, []);

  const loadProfiles = useCallback(async (uid: string) => {
    setLoadingProfiles(true);
    try {
      const [farmerAccountSnap, legacyFarmerSnap, cSnap] = await Promise.all([
        getDoc(doc(db, 'farmers', uid)),
        getDoc(doc(db, 'farmer_profiles', uid)),
        getDoc(doc(db, 'community_profiles', uid)),
      ]);

      // Guard against stale async responses completing after logout/account switch
      if (auth.currentUser?.uid !== uid) return;

      if (farmerAccountSnap.exists()) {
        const docData = farmerAccountSnap.data() as FarmerAccountDoc;
        setFarmerProfile({
          userId: docData.uid || uid,
          farmerUserId: docData.userId || '',
          email: docData.email || '',
          address: docData.address || '',
          accountType: docData.accountType || 'google',
          name: docData.fullName,
          phone: docData.mobileNumber,
          state: docData.state,
          district: docData.district,
          village: docData.village,
          farmingType: docData.farmingType || 'Mixed Cropping',
          avatarUrl: docData.profileImage || '',
          sharePhoneWithConnections: docData.sharePhoneWithConnections ?? true,
          mainCrops: docData.mainCrops || ['Mixed Crops'],
          preferredLanguage: docData.preferredLanguage || 'en',
          createdAt: docData.createdAt,
          updatedAt: docData.updatedAt,
        });
      } else if (legacyFarmerSnap.exists()) {
        const raw = legacyFarmerSnap.data() as Partial<FarmerProfile> & FarmerProfile;
        setFarmerProfile({
          ...raw,
          accountType: raw.accountType || 'google',
          farmingType: raw.farmingType || 'Mixed Cropping',
          avatarUrl: raw.avatarUrl || '',
          sharePhoneWithConnections: raw.sharePhoneWithConnections ?? true,
        });
      } else {
        setFarmerProfile(null);
      }

      setCommunityProfile(cSnap.exists() ? (cSnap.data() as CommunityProfile) : null);
    } catch (err) {
      if (auth.currentUser?.uid === uid) {
        handleFirestoreError(err, OperationType.GET, `profiles/${uid}`);
      }
    } finally {
      if (auth.currentUser?.uid === uid || !auth.currentUser) {
        setLoadingProfiles(false);
      }
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        setJustLoggedOut(false);
        if (!authFlowLockedRef.current) {
          void loadProfiles(firebaseUser.uid);
        }
      } else {
        setFarmerProfile(null);
        setCommunityProfile(null);
        setLoadingProfiles(false);
      }
    });
    return () => unsub();
  }, [loadProfiles]);

  const handleLogout = useCallback(async (redirectRoute: 'farmer' | 'community') => {
    setFarmerProfile(null);
    setCommunityProfile(null);
    setUser(null);
    setLoadingProfiles(false);
    setJustLoggedOut(true);
    setRoute(redirectRoute);
    await signOut(auth);
  }, []);

  const toggleLanguage = () => setLanguage((prev) => (prev === 'en' ? 'kn' : 'en'));

  const getAccountType = (firebaseUser: User): AccountType => {
    const usesGoogle = firebaseUser.providerData.some((p) => p.providerId === 'google.com');
    return usesGoogle ? 'google' : 'userid';
  };

  const renderContent = () => {
    if (!authReady) {
      return (
        <div className="min-h-screen bg-[#FBF8F1] flex items-center justify-center text-sm text-[#4A5D50]">
          <Loader2 className="w-5 h-5 animate-spin mr-2 text-[#1B6B3A]" />
          Starting Arviksha...
        </div>
      );
    }

    if (route === 'landing') {
      return (
        <LandingPage
          language={language}
          onToggleLanguage={toggleLanguage}
          onSelectFarmer={() => {
            setJustLoggedOut(false);
            setRoute('farmer');
          }}
          onSelectCommunity={() => {
            setJustLoggedOut(false);
            setRoute('community');
          }}
          onOpenMarketPrices={() => setRoute('public_prices')}
          onOpenKrishiAI={() => setRoute('public_assistant')}
        />
      );
    }

    if (route === 'public_prices') {
      return (
        <div className="min-h-screen bg-[#FBF8F1] py-8 px-5 sm:px-8 max-w-6xl mx-auto">
          <MarketPricesView language={language} onBack={() => setRoute('landing')} />
        </div>
      );
    }

    if (route === 'public_assistant') {
      return (
        <div className="min-h-screen bg-[#FBF8F1] py-8 px-5 sm:px-8 max-w-6xl mx-auto">
          <KrishiAssistantView
            language={language}
            farmerProfile={farmerProfile}
            onBack={() => setRoute('landing')}
          />
        </div>
      );
    }

    const activePersona: UserPersona = route === 'farmer' ? 'farmer' : 'community';

    if (!user || authFlowLocked) {
      return (
        <AuthGate
          persona={activePersona}
          language={language}
          loggedOutNotice={justLoggedOut}
          onBack={() => {
            setJustLoggedOut(false);
            setRoute('landing');
          }}
          onToggleLanguage={toggleLanguage}
          onAuthFlowLock={handleSetAuthFlowLock}
          onRegistrationComplete={async (uid) => {
            await loadProfiles(uid);
          }}
          onClearLoggedOutNotice={() => setJustLoggedOut(false)}
        />
      );
    }

    if (loadingProfiles) {
      return (
        <div className="min-h-screen bg-[#FBF8F1] flex items-center justify-center text-sm text-[#4A5D50]">
          <Loader2 className="w-5 h-5 animate-spin mr-2 text-[#1B6B3A]" />
          Loading your Arviksha workspace...
        </div>
      );
    }

    const activeAccountType = getAccountType(user);
    const safeEmail = activeAccountType === 'google' ? user.email || '' : '';

    if (route === 'farmer') {
      return (
        <FarmerDashboard
          key={user.uid}
          userId={user.uid}
          userDisplayName={user.displayName || ''}
          userEmail={safeEmail}
          accountType={activeAccountType}
          profile={farmerProfile}
          language={language}
          onToggleLanguage={toggleLanguage}
          onBackToLanding={() => setRoute('landing')}
          onProfileUpdated={() => void loadProfiles(user.uid)}
          onLogout={() => handleLogout('farmer')}
        />
      );
    }

    return (
      <CommunityDashboard
        key={user.uid}
        userId={user.uid}
        userDisplayName={user.displayName || ''}
        userEmail={user.email || ''}
        profile={communityProfile}
        language={language}
        onToggleLanguage={toggleLanguage}
        onBackToLanding={() => setRoute('landing')}
        onProfileUpdated={() => void loadProfiles(user.uid)}
        onLogout={() => handleLogout('community')}
      />
    );
  };

  return <ErrorBoundary>{renderContent()}</ErrorBoundary>;
}
