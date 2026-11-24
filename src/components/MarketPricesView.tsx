import React, { useEffect, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  ArrowLeft,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  TrendingUp,
  CheckCircle2,
} from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  COMMON_CROPS,
  DISTRICTS_BY_STATE,
  generateDocId,
  INDIAN_STATES,
  type Language,
  type MarketPriceRecord,
} from '../types/arviksha';

interface MarketPricesViewProps {
  language: Language;
  onBack?: () => void;
}

export const MarketPricesView: React.FC<MarketPricesViewProps> = ({ language, onBack }) => {
  const [stateFilter, setStateFilter] = useState('Karnataka');
  const [districtFilter, setDistrictFilter] = useState('');
  const [marketFilter, setMarketFilter] = useState('');
  const [cropFilter, setCropFilter] = useState('');
  const [apiRecords, setApiRecords] = useState<MarketPriceRecord[]>([]);
  const [communityUpdates, setCommunityUpdates] = useState<MarketPriceRecord[]>([]);
  const [sourceMode, setSourceMode] = useState<'live_agmarknet' | 'demonstration_reference'>(
    'demonstration_reference'
  );
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showUpdateForm, setShowUpdateForm] = useState(false);
  const [newCrop, setNewCrop] = useState('Tomato');
  const [newDistrict, setNewDistrict] = useState('Hassan');
  const [newMarket, setNewMarket] = useState('Hassan APMC');
  const [newMin, setNewMin] = useState('1300');
  const [newMax, setNewMax] = useState('2000');
  const [newModal, setNewModal] = useState('1650');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const fetchPrices = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (stateFilter) params.set('state', stateFilter);
      if (districtFilter) params.set('district', districtFilter);
      if (marketFilter) params.set('market', marketFilter);
      if (cropFilter) params.set('crop', cropFilter);

      const res = await fetch(`/api/market-prices?${params.toString()}`);
      if (!res.ok) throw new Error('Unable to fetch market prices.');
      const data = (await res.json()) as {
        sourceMode: 'live_agmarknet' | 'demonstration_reference';
        notice: string;
        records: MarketPriceRecord[];
      };
      setSourceMode(data.sourceMode);
      setNotice(data.notice);
      setApiRecords(data.records || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load market prices.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchPrices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stateFilter, districtFilter, cropFilter]);

  // Also listen for signed-in community mandi price updates in Firestore
  useEffect(() => {
    let unsubPrices: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      if (unsubPrices) {
        unsubPrices();
        unsubPrices = null;
      }
      if (!fbUser) {
        setCommunityUpdates([]);
        return;
      }
      const q = query(collection(db, 'market_prices'), where('isPublished', '==', true));
      unsubPrices = onSnapshot(
        q,
        (snap) => {
          const list = snap.docs.map((d) => {
            const raw = d.data() as Record<string, unknown>;
            const ts = raw.updatedAt as { toDate?: () => Date } | undefined;
            return {
              id: String(raw.priceId || d.id),
              state: String(raw.state || ''),
              district: String(raw.district || ''),
              marketName: String(raw.marketName || ''),
              cropName: String(raw.cropName || ''),
              minimumPrice: Number(raw.minimumPrice || 0),
              maximumPrice: Number(raw.maximumPrice || 0),
              modalPrice: Number(raw.modalPrice || 0),
              unit: String(raw.unit || '₹ / Quintal'),
              source: String(raw.source || 'User-Submitted Reference Update'),
              sourceType: 'community_update' as const,
              updatedAt: ts?.toDate ? ts.toDate().toISOString().slice(0, 10) : 'Today',
            };
          });
          setCommunityUpdates(list);
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'market_prices');
        }
      );
    });
    return () => {
      unsubAuth();
      if (unsubPrices) unsubPrices();
    };
  }, []);

  const filteredCommunity = communityUpdates.filter((item) => {
    if (stateFilter && item.state.toLowerCase() !== stateFilter.toLowerCase()) return false;
    if (districtFilter && item.district.toLowerCase() !== districtFilter.toLowerCase()) return false;
    if (marketFilter && !item.marketName.toLowerCase().includes(marketFilter.toLowerCase()))
      return false;
    if (cropFilter && !item.cropName.toLowerCase().includes(cropFilter.toLowerCase())) return false;
    return true;
  });

  const combinedRecords = [...filteredCommunity, ...apiRecords];
  const districts = DISTRICTS_BY_STATE[stateFilter] || [];

  const handleSubmitUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) {
      setError('Please sign in as a Farmer or Community member to submit a mandi price update.');
      return;
    }
    const minP = Number(newMin);
    const maxP = Number(newMax);
    const modP = Number(newModal);
    if (isNaN(minP) || isNaN(maxP) || isNaN(modP) || minP < 0 || maxP < minP) {
      setError('Ensure maximum price is greater than or equal to minimum price.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSubmitSuccess(null);
    const priceId = generateDocId('price');
    try {
      await setDoc(doc(db, 'market_prices', priceId), {
        priceId,
        state: stateFilter || 'Karnataka',
        district: newDistrict.trim().slice(0, 60),
        marketName: newMarket.trim().slice(0, 100),
        cropName: newCrop.trim().slice(0, 80),
        minimumPrice: minP,
        maximumPrice: maxP,
        modalPrice: modP,
        unit: '₹ / Quintal',
        source: 'Community Mandi Update (User Reported)',
        submittedByUid: auth.currentUser.uid,
        isPublished: true,
        updatedAt: serverTimestamp(),
      });
      setSubmitSuccess('Mandi price update published to community ledger.');
      setShowUpdateForm(false);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `market_prices/${priceId}`);
      } catch (wrapped) {
        setError(wrapped instanceof Error ? wrapped.message : 'Failed to save price update.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#14281D] hover:text-[#1B6B3A] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{language === 'kn' ? 'ಹಿಂದಕ್ಕೆ' : 'Back'}</span>
        </button>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14281D] flex items-center gap-2.5">
            <TrendingUp className="w-6 h-6 text-[#1B6B3A]" />
            <span>{language === 'kn' ? 'ಇಂದಿನ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು' : "Today's Market Prices"}</span>
          </h2>
          <p className="text-sm text-[#4A5D50] mt-1">
            {language === 'kn'
              ? 'ಪ್ರತಿ ಕ್ವಿಂಟಲ್‌ಗೆ ₹ ನಲ್ಲಿ APMC ಮಂಡಿ ದರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.'
              : 'Compare APMC / Mandi minimum, maximum, and modal prices in ₹ per quintal.'}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void fetchPrices()}
            className="px-4 py-2.5 rounded-xl border border-[#DCE4D7] bg-white text-sm font-semibold text-[#14281D] hover:bg-[#F1F5EE] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{language === 'kn' ? 'ನವೀಕರಿಸಿ' : 'Refresh'}</span>
          </button>
          {auth.currentUser && (
            <button
              type="button"
              onClick={() => setShowUpdateForm((v) => !v)}
              className="px-4 py-2.5 rounded-xl bg-[#1B6B3A] text-white text-sm font-semibold hover:bg-[#14532D] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{language === 'kn' ? 'ಬೆಲೆ ನವೀಕರಿಸಿ' : 'Update Price'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Explicit Transparency Banner (Live vs Demonstration Reference) */}
      <div
        className={`p-4 rounded-2xl border flex items-start gap-3 text-sm ${
          sourceMode === 'live_agmarknet'
            ? 'bg-[#EAF3EC] border-[#1B6B3A]/30 text-[#14281D]'
            : 'bg-[#FEF3C7]/75 border-[#D98A16]/40 text-[#78350F]'
        }`}
      >
        <Info className="w-5 h-5 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">
            {sourceMode === 'live_agmarknet'
              ? 'Verified Live AGMARKNET Feed Active'
              : 'Demonstration Reference Prices (Live AGMARKNET API Not Connected)'}
          </p>
          <p className="text-xs mt-0.5 opacity-90">{notice}</p>
        </div>
      </div>

      {submitSuccess && (
        <div className="p-3.5 rounded-xl bg-[#EAF3EC] border border-[#1B6B3A]/25 text-sm text-[#14281D] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#1B6B3A]" />
          <span>{submitSuccess}</span>
        </div>
      )}

      {showUpdateForm && (
        <form
          onSubmit={handleSubmitUpdate}
          className="bg-white border border-[#DCE4D7] rounded-2xl p-5 space-y-4"
        >
          <h3 className="font-display font-bold text-base">Submit Verified Local Mandi Update</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={newCrop}
              onChange={(e) => setNewCrop(e.target.value)}
              placeholder="Crop Name"
              className="px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
            />
            <input
              type="text"
              required
              value={newDistrict}
              onChange={(e) => setNewDistrict(e.target.value)}
              placeholder="District"
              className="px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
            />
            <input
              type="text"
              required
              value={newMarket}
              onChange={(e) => setNewMarket(e.target.value)}
              placeholder="APMC / Mandi Name"
              className="px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="number"
              required
              min={0}
              value={newMin}
              onChange={(e) => setNewMin(e.target.value)}
              placeholder="Min Price (₹/q)"
              className="px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
            />
            <input
              type="number"
              required
              min={0}
              value={newModal}
              onChange={(e) => setNewModal(e.target.value)}
              placeholder="Modal Price (₹/q)"
              className="px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
            />
            <input
              type="number"
              required
              min={0}
              value={newMax}
              onChange={(e) => setNewMax(e.target.value)}
              placeholder="Max Price (₹/q)"
              className="px-3.5 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-[#1B6B3A] text-white text-sm font-semibold cursor-pointer"
            >
              {submitting ? 'Publishing...' : 'Save Mandi Price'}
            </button>
            <button
              type="button"
              onClick={() => setShowUpdateForm(false)}
              className="px-4 py-2.5 rounded-xl border border-[#DCE4D7] text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="bg-white border border-[#DCE4D7] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[#4A5D50] mb-1">
            {language === 'kn' ? 'ರಾಜ್ಯ' : 'State'}
          </label>
          <select
            value={stateFilter}
            onChange={(e) => {
              setStateFilter(e.target.value);
              setDistrictFilter('');
            }}
            className="w-full px-3 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
          >
            <option value="">All States</option>
            {INDIAN_STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#4A5D50] mb-1">
            {language === 'kn' ? 'ಜಿಲ್ಲೆ' : 'District'}
          </label>
          <select
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
          >
            <option value="">All Districts</option>
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#4A5D50] mb-1">
            {language === 'kn' ? 'ಬೆಳೆ' : 'Crop Name'}
          </label>
          <select
            value={cropFilter}
            onChange={(e) => setCropFilter(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
          >
            <option value="">All Crops</option>
            {COMMON_CROPS.map((c) => (
              <option key={c} value={c.split(' ')[0]}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#4A5D50] mb-1">
            {language === 'kn' ? 'APMC / ಮಂಡಿ' : 'APMC / Mandi'}
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-[#4A5D50] absolute left-3 top-3" />
            <input
              type="text"
              value={marketFilter}
              onChange={(e) => setMarketFilter(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void fetchPrices();
              }}
              placeholder="e.g., Hassan APMC"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#DCE4D7] bg-[#FBF8F1] text-sm"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Results Table / Cards */}
      <div className="bg-white border border-[#DCE4D7] rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center text-sm text-[#4A5D50]">
            <Loader2 className="w-5 h-5 animate-spin mr-2" />
            Loading market rates...
          </div>
        ) : combinedRecords.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#4A5D50]">
            No mandi records match your selected filters. Try selecting &ldquo;All Districts&rdquo; or
            another crop.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DCE4D7] bg-[#F1F5EE] text-xs font-semibold text-[#4A5D50]">
                  <th className="py-3.5 px-4">Crop</th>
                  <th className="py-3.5 px-4">Market Location</th>
                  <th className="py-3.5 px-4 text-right">Min (₹/q)</th>
                  <th className="py-3.5 px-4 text-right">Modal (₹/q)</th>
                  <th className="py-3.5 px-4 text-right">Max (₹/q)</th>
                  <th className="py-3.5 px-4">Updated · Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4D7] text-sm">
                {combinedRecords.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FBF8F1]/80 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-[#14281D]">
                      {row.cropName}
                      {row.variety && (
                        <span className="block text-xs font-normal text-[#4A5D50]">
                          {row.variety}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-[#14281D]">
                      {row.marketName}
                      <span className="block text-xs text-[#4A5D50]">
                        {row.district}, {row.state}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-[#4A5D50]">
                      ₹{row.minimumPrice.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-[#1B6B3A]">
                      ₹{row.modalPrice.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-[#4A5D50]">
                      ₹{row.maximumPrice.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#4A5D50]">
                      <span className="tabular-nums">{row.updatedAt}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span>{row.source}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
