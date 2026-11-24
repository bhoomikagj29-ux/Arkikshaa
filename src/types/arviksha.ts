export type Language = 'en' | 'kn';

export type UserPersona = 'farmer' | 'community';

export type CropUnit = 'kg' | 'quintal' | 'ton';

export type CropCondition =
  | 'Fresh Harvest'
  | 'Grade A'
  | 'Surplus / Imperfect'
  | 'Processing Grade'
  | 'Dried / Stored';

export type ListingStatus = 'active' | 'matched' | 'completed' | 'closed';

export type RequestStatus = 'pending' | 'accepted' | 'rejected' | 'completed' | 'cancelled';

export type PostCategory =
  | 'product_available'
  | 'product_required'
  | 'barter_request'
  | 'machinery'
  | 'seeds_fertilizers';

export type CommunityPostStatus = 'available' | 'exchanged' | 'closed';

export type NotificationType =
  | 'barter_match_found'
  | 'barter_request_received'
  | 'barter_status_changed'
  | 'community_post_response'
  | 'product_request'
  | 'new_message'
  | 'exchange_completed';

export type AccountType = 'google' | 'userid';

export interface FarmerProfile {
  userId: string;
  farmerUserId?: string;
  email?: string;
  address?: string;
  accountType?: AccountType;
  name: string;
  phone: string;
  state: string;
  district: string;
  village: string;
  farmingType: string;
  avatarUrl: string;
  sharePhoneWithConnections: boolean;
  mainCrops: string[];
  preferredLanguage: Language;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FarmerAccountDoc {
  uid: string;
  fullName: string;
  userId: string;
  email: string;
  mobileNumber: string;
  address: string;
  state: string;
  district: string;
  village: string;
  farmingType: string;
  mainCrops: string[];
  profileImage: string;
  sharePhoneWithConnections: boolean;
  preferredLanguage: Language;
  accountType: AccountType;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CommunityProfile {
  userId: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  industryType: string;
  state: string;
  district: string;
  businessAddress: string;
  preferredLanguage: Language;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CropListing {
  listingId: string;
  farmerId: string;
  farmerName: string;
  farmerAvatarUrl?: string;
  state: string;
  district: string;
  locality: string;
  cropName: string;
  quantity: number;
  unit: CropUnit;
  imageUrl: string;
  cropCondition: CropCondition;
  listingType: 'barter' | 'sale';
  requiredCrop: string;
  requiredQuantity?: string;
  cashPreference: string;
  expectedPrice: number;
  availableDate: string;
  notes: string;
  status: ListingStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CommunityPost {
  postId: string;
  farmerId: string;
  farmerName: string;
  farmerAvatarUrl: string;
  state: string;
  district: string;
  village: string;
  postCategory: PostCategory;
  productName: string;
  quantity: string;
  expectedPrice: number;
  barterPreference: string;
  productImageUrl: string;
  description: string;
  linkedListingId: string;
  status: CommunityPostStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BarterRequest {
  requestId: string;
  farmerAId: string;
  farmerAName: string;
  farmerADistrict: string;
  farmerBId: string;
  farmerBName: string;
  farmerBDistrict: string;
  farmerAAvatarUrl?: string;
  farmerAVillage?: string;
  farmerBAvatarUrl?: string;
  farmerBVillage?: string;
  targetListingId: string;
  offeredListingId: string;
  cropOffered: string;
  offeredQuantity: string;
  cropRequested: string;
  requestedQuantity: string;
  suggestedRatioNote: string;
  message: string;
  status: RequestStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CommunityResponse {
  responseId: string;
  postId: string;
  postOwnerId: string;
  postOwnerName: string;
  postOwnerDistrict: string;
  postProductName: string;
  responderId: string;
  responderName: string;
  responderAvatarUrl: string;
  responderDistrict: string;
  responderVillage: string;
  offeredQuantity: string;
  message: string;
  conversationId: string;
  status: 'pending' | 'replied' | 'accepted' | 'declined';
  replyNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CommunityInquiry {
  inquiryId: string;
  companyId: string;
  companyName: string;
  industryType: string;
  companyDistrict: string;
  farmerId: string;
  farmerName: string;
  listingId: string;
  cropName: string;
  requiredQuantity: string;
  offeredPricePerUnit: number;
  message: string;
  status: 'pending' | 'accepted' | 'rejected' | 'completed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppNotification {
  notificationId: string;
  recipientId: string;
  senderId: string;
  senderName: string;
  senderAvatarUrl?: string;
  senderDistrict?: string;
  senderVillage?: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedTab: 'barter' | 'community' | 'messages' | 'profile';
  relatedRefId: string;
  relatedProduct?: string;
  relatedRequestId?: string;
  relatedPostId?: string;
  conversationId?: string;
  isRead: boolean;
  createdAt?: unknown;
}

export interface Conversation {
  conversationId: string;
  participantIds: string[];
  partyAId: string;
  partyAName: string;
  partyAAvatarUrl?: string;
  partyADistrict?: string;
  partyAVillage?: string;
  partyBId: string;
  partyBName: string;
  partyBAvatarUrl?: string;
  partyBDistrict?: string;
  partyBVillage?: string;
  contextType: 'barter' | 'community';
  contextRefId: string;
  relatedRequestId?: string;
  relatedPostId?: string;
  contextTitle: string;
  lastMessage: string;
  lastSenderId?: string;
  unreadCountA?: number;
  unreadCountB?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  messageId: string;
  senderId: string;
  senderName: string;
  receiverId?: string;
  participantIds: string[];
  message: string;
  readStatus?: boolean;
  messageType?: 'text' | 'system';
  timestamp?: unknown;
}

export interface MarketPriceRecord {
  id: string;
  state: string;
  district: string;
  marketName: string;
  cropName: string;
  variety?: string;
  minimumPrice: number;
  maximumPrice: number;
  modalPrice: number;
  unit: string;
  source: string;
  sourceType: 'agmarknet_live' | 'demonstration_reference' | 'community_update';
  updatedAt: string;
}

export const CROP_CONDITIONS: CropCondition[] = [
  'Fresh Harvest',
  'Grade A',
  'Surplus / Imperfect',
  'Processing Grade',
  'Dried / Stored',
];

export const FARMING_TYPES = [
  'Mixed Cropping',
  'Organic Farming',
  'Horticulture & Vegetables',
  'Food Grains & Paddy',
  'Plantation (Coffee / Areca / Coconut)',
  'Dairy & Integrated Farming',
];

export const INDIAN_STATES = [
  'Karnataka',
  'Maharashtra',
  'Tamil Nadu',
  'Andhra Pradesh',
  'Telangana',
  'Kerala',
];

export const DISTRICTS_BY_STATE: Record<string, string[]> = {
  Karnataka: [
    'Hassan',
    'Mysuru',
    'Mandya',
    'Kodagu',
    'Bengaluru',
    'Kolar',
    'Ramanagara',
    'Tumakuru',
    'Dharwad',
    'Belagavi',
    'Shivamogga',
    'Chikkamagaluru',
    'Davangere',
  ],
  Maharashtra: ['Nashik', 'Pune', 'Satara', 'Nagpur', 'Kolhapur'],
  'Tamil Nadu': ['Krishnagiri', 'Coimbatore', 'Erode', 'Salem', 'Madurai'],
  'Andhra Pradesh': ['Chittoor', 'Guntur', 'Anantapur', 'Kurnool'],
  Telangana: ['Hyderabad', 'Nizamabad', 'Warangal', 'Khammam'],
  Kerala: ['Wayanad', 'Palakkad', 'Idukki', 'Thrissur'],
};

export const COMMON_CROPS = [
  'Tomato',
  'Rice (Paddy)',
  'Mango',
  'Onion',
  'Ragi (Finger Millet)',
  'Potato',
  'Banana',
  'Coconut',
  'Maize',
  'Sugarcane',
  'Coffee',
  'Green Chilli',
  'Turmeric',
];

export const INDUSTRY_TYPES = [
  'Food Processing & Pulp',
  'Juice & Beverage Manufacturer',
  'Flour & Grain Mill',
  'Dehydration & Spice Unit',
  'Cattle Feed & Bio-Compost',
  'Wholesale Agro Buyer / FPO',
  'Cold Storage & Packaging',
];

export const MAX_IMAGE_DATA_URL_LEN = 190000;
export const MAX_AVATAR_DATA_URL_LEN = 135000;

export function generateDocId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '');
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  return `${cleanPrefix}_${randomPart}`.slice(0, 64);
}

function stableShortHash(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0xdeadbeef;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}`;
}

export function sanitizeFirestoreIdSegment(raw: string, fallback = 'ref'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '');
  return (cleaned || fallback).slice(0, 128);
}

/**
 * Builds a deterministic Firestore conversation document ID scoped strictly to
 * (contextType, contextRefId, sorted participant pair). Ensures both participants
 * resolve the exact same document ID for a given request/post while keeping
 * separate requests between the same two users in separate conversations.
 */
export function buildConversationId(
  contextType: 'barter' | 'community',
  contextRefId: string,
  uidA: string,
  uidB: string
): string {
  const prefix = contextType === 'barter' ? 'cb' : 'cc';
  const cleanRef = sanitizeFirestoreIdSegment(contextRefId, 'ref').slice(0, 56);
  const sorted = [
    sanitizeFirestoreIdSegment(uidA, 'u1'),
    sanitizeFirestoreIdSegment(uidB, 'u2'),
  ].sort();
  const full = `${prefix}_${cleanRef}_${sorted[0]}_${sorted[1]}`;
  if (full.length <= 128) {
    return full;
  }
  const hash = stableShortHash(`${contextType}|${contextRefId}|${sorted[0]}|${sorted[1]}`);
  return `${prefix}_${cleanRef.slice(0, 44)}_${sorted[0].slice(0, 24)}_${sorted[1].slice(0, 24)}_${hash}`.slice(
    0,
    128
  );
}

/**
 * Finds an existing conversation strictly linked to the specific request/post
 * between the two participants (never collapsing unrelated requests between
 * the same two users).
 */
export function findMatchingConversation(
  conversations: Conversation[],
  params: {
    currentUserId: string;
    otherId: string;
    contextType: 'barter' | 'community';
    contextRefId: string;
    relatedRequestId?: string;
    relatedPostId?: string;
    conversationId?: string;
  }
): Conversation | undefined {
  const candidates = conversations.filter(
    (c) =>
      c.participantIds.includes(params.currentUserId) &&
      c.participantIds.includes(params.otherId)
  );
  if (candidates.length === 0) return undefined;

  if (params.conversationId) {
    const byExplicitId = candidates.find((c) => c.conversationId === params.conversationId);
    if (byExplicitId) return byExplicitId;
  }

  const primaryRef =
    (params.contextType === 'barter'
      ? params.relatedRequestId || params.contextRefId
      : params.relatedPostId || params.contextRefId) || params.contextRefId;

  const detPrimary = buildConversationId(
    params.contextType,
    primaryRef,
    params.currentUserId,
    params.otherId
  );
  const detSecondary = buildConversationId(
    params.contextType,
    params.contextRefId,
    params.currentUserId,
    params.otherId
  );

  const byDeterministicId = candidates.find(
    (c) => c.conversationId === detPrimary || c.conversationId === detSecondary
  );
  if (byDeterministicId) return byDeterministicId;

  return candidates.find((c) => {
    if (c.contextType !== params.contextType) return false;
    if (params.contextType === 'barter') {
      const targetReqId = params.relatedRequestId || params.contextRefId;
      return Boolean(
        targetReqId &&
          (c.contextRefId === targetReqId || c.relatedRequestId === targetReqId)
      );
    }
    const targetPostId = params.relatedPostId;
    return Boolean(
      (params.contextRefId && c.contextRefId === params.contextRefId) ||
        (targetPostId &&
          (c.relatedPostId === targetPostId || c.contextRefId === targetPostId))
    );
  });
}

export function buildConversationDocument(params: {
  conversationId: string;
  partyAId: string;
  partyAName: string;
  partyAAvatarUrl?: string;
  partyADistrict?: string;
  partyAVillage?: string;
  partyBId: string;
  partyBName: string;
  partyBAvatarUrl?: string;
  partyBDistrict?: string;
  partyBVillage?: string;
  contextType: 'barter' | 'community';
  contextRefId: string;
  relatedRequestId?: string;
  relatedPostId?: string;
  contextTitle: string;
  lastMessage?: string;
  lastSenderId?: string;
  unreadCountA?: number;
  unreadCountB?: number;
}): Conversation {
  const safeRefId = sanitizeFirestoreIdSegment(params.contextRefId, params.conversationId);
  return {
    conversationId: sanitizeFirestoreIdSegment(params.conversationId, 'conv'),
    participantIds: [params.partyAId, params.partyBId],
    partyAId: params.partyAId,
    partyAName: (params.partyAName || 'Farmer').slice(0, 120),
    partyAAvatarUrl: (params.partyAAvatarUrl || '').slice(0, 150000),
    partyADistrict: (params.partyADistrict || '').slice(0, 60),
    partyAVillage: (params.partyAVillage || '').slice(0, 100),
    partyBId: params.partyBId,
    partyBName: (params.partyBName || 'Farmer').slice(0, 120),
    partyBAvatarUrl: (params.partyBAvatarUrl || '').slice(0, 150000),
    partyBDistrict: (params.partyBDistrict || '').slice(0, 60),
    partyBVillage: (params.partyBVillage || '').slice(0, 100),
    contextType: params.contextType,
    contextRefId: safeRefId,
    relatedRequestId: (
      params.relatedRequestId ||
      (params.contextType === 'barter' ? safeRefId : '')
    ).slice(0, 128),
    relatedPostId: (
      params.relatedPostId ||
      (params.contextType === 'community' && safeRefId.startsWith('post_') ? safeRefId : '')
    ).slice(0, 128),
    contextTitle: (params.contextTitle || 'Agricultural Request').slice(0, 160),
    lastMessage: (params.lastMessage || '').slice(0, 500),
    lastSenderId: (params.lastSenderId || '').slice(0, 128),
    unreadCountA: params.unreadCountA ?? 0,
    unreadCountB: params.unreadCountB ?? 0,
  };
}

async function compressFileWithLimit(
  file: File,
  maxDim: number,
  maxLength: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Unable to process image in browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let quality = 0.72;
        let result = canvas.toDataURL('image/jpeg', quality);
        while (result.length > maxLength && quality > 0.25) {
          quality -= 0.1;
          result = canvas.toDataURL('image/jpeg', quality);
        }
        if (result.length > maxLength) {
          reject(new Error('Image is too large. Please choose a smaller photograph.'));
          return;
        }
        resolve(result);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function compressImageToDataUrl(file: File): Promise<string> {
  return compressFileWithLimit(file, 640, MAX_IMAGE_DATA_URL_LEN);
}

export async function compressAvatarToDataUrl(file: File): Promise<string> {
  return compressFileWithLimit(file, 300, MAX_AVATAR_DATA_URL_LEN);
}

export function normalizeCropName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/\b(tomatoes)\b/g, 'tomato')
    .replace(/\b(potatoes)\b/g, 'potato')
    .replace(/\b(mangoes)\b/g, 'mango')
    .replace(/\b(onions)\b/g, 'onion')
    .replace(/s\b/g, '')
    .trim();
}

export function cropsMatch(a: string, b: string): boolean {
  const na = normalizeCropName(a);
  const nb = normalizeCropName(b);
  if (!na || !nb) return false;
  return na === nb || na.includes(nb) || nb.includes(na);
}

export function barterListingsMatch(mine: CropListing, theirs: CropListing): boolean {
  if (mine.listingType !== 'barter' || theirs.listingType !== 'barter') return false;
  if (mine.status !== 'active' || theirs.status !== 'active') return false;
  if (mine.farmerId === theirs.farmerId) return false;
  const iHaveWhatTheyNeed = cropsMatch(mine.cropName, theirs.requiredCrop);
  const theyHaveWhatINeed = cropsMatch(theirs.cropName, mine.requiredCrop);
  return iHaveWhatTheyNeed && theyHaveWhatINeed;
}

export function formatFirestoreDate(value: unknown): string {
  if (!value) return 'Just now';
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    const fn = (value as { toDate?: () => Date }).toDate;
    if (typeof fn === 'function') {
      return fn.call(value).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
  }
  if (typeof value === 'string') {
    const parsed = new Date(value);
    if (!isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
  }
  return 'Today';
}

export function getTimestampMillis(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'object' && value !== null && 'toMillis' in value) {
    const fn = (value as { toMillis?: () => number }).toMillis;
    if (typeof fn === 'function') {
      return fn.call(value);
    }
  }
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    const fn = (value as { toDate?: () => Date }).toDate;
    if (typeof fn === 'function') {
      return fn.call(value).getTime();
    }
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const ms = new Date(value).getTime();
    return isNaN(ms) ? 0 : ms;
  }
  return 0;
}

export function formatMessageTime(value: unknown): string {
  const ms = getTimestampMillis(value);
  if (!ms) return 'Just now';
  const date = new Date(ms);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const timeStr = date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
  if (sameDay) return timeStr;
  const dateStr = date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
  return `${dateStr}, ${timeStr}`;
}

export function estimateBarterRatio(
  cropA: string,
  cropB: string,
  prices: MarketPriceRecord[]
): string {
  const findModal = (crop: string) => {
    const match = prices.find((p) => cropsMatch(p.cropName, crop));
    return match ? match.modalPrice : null;
  };
  const priceA = findModal(cropA);
  const priceB = findModal(cropB);
  if (!priceA || !priceB || priceB === 0) {
    return 'Discuss quantities directly — market reference price unavailable for one of the crops.';
  }
  const ratio = priceA / priceB;
  const rounded = ratio >= 1 ? ratio.toFixed(2) : (1 / ratio).toFixed(2);
  if (ratio >= 1) {
    return `Indicative reference: 1 kg ${cropA} (₹${priceA}/q) ≈ ${rounded} kg ${cropB} (₹${priceB}/q). Negotiate freely.`;
  }
  return `Indicative reference: ${rounded} kg ${cropA} (₹${priceA}/q) ≈ 1 kg ${cropB} (₹${priceB}/q). Negotiate freely.`;
}

export function normalizeUserId(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateUserIdHandle(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = normalizeUserId(raw);
  if (normalized.length < 3 || normalized.length > 30) {
    return {
      valid: false,
      normalized,
      error: 'User ID must be between 3 and 30 characters.',
    };
  }
  if (normalized.includes('@') || /\s/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'User ID cannot contain spaces or @ symbols (use letters, numbers, _, ., -).',
    };
  }
  if (!/^[a-z0-9_.-]+$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'User ID may only use letters, numbers, underscores (_), dots (.), or hyphens (-).',
    };
  }
  if (!/[a-z0-9]/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'User ID must include at least one letter or number.',
    };
  }
  return { valid: true, normalized };
}

/**
 * Maps a normalized farmer User ID to a collision-free internal Firebase Auth email.
 * Prefix-free escaping (`_` -> `_u`, `.` -> `_d`, `-` -> `_h`) guarantees that distinct
 * handles like `ravi.1`, `ravi_1`, and `ravi-1` never collide.
 */
export function toInternalAuthEmail(rawUserId: string): string {
  const normalized = normalizeUserId(rawUserId);
  const encoded = normalized
    .replace(/_/g, '_u')
    .replace(/\./g, '_d')
    .replace(/-/g, '_h');
  return `u.${encoded}@auth.arviksha.app`;
}

export function validateIndianMobile(raw: string): {
  valid: boolean;
  digits: string;
  error?: string;
} {
  let cleaned = raw.trim().replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+91') && cleaned.length === 13) {
    cleaned = cleaned.slice(3);
  } else if (cleaned.startsWith('91') && cleaned.length === 12) {
    cleaned = cleaned.slice(2);
  } else if (cleaned.startsWith('0') && cleaned.length === 11) {
    cleaned = cleaned.slice(1);
  }

  if (!/^[6-9]\d{9}$/.test(cleaned)) {
    return {
      valid: false,
      digits: cleaned,
      error: 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
    };
  }
  return { valid: true, digits: cleaned };
}

export function mapAuthErrorMessage(
  err: unknown,
  mode: 'login' | 'register' | 'google'
): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const msg = err instanceof Error ? err.message : String(err || '');

  if (code === 'auth/email-already-in-use') {
    return 'This User ID is already registered. Please choose a different User ID or log in.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return mode === 'login'
      ? 'Invalid User ID or password. Please check your credentials or register a new account.'
      : 'Account not found or credentials did not match.';
  }
  if (code === 'auth/weak-password') {
    return 'Password is too weak. Please choose a password with at least 6 characters.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'User ID / Password sign-in is not yet enabled in Firebase Authentication Console. Please enable Email/Password sign-in provider in Firebase Console.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many login attempts. Please wait a minute and try again.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while connecting to authentication service. Please check your connection.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in popup was closed before completing. Please try again.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This app domain is not yet allowlisted under Authorized Domains in Firebase Authentication Console.';
  }
  if (code === 'auth/user-disabled') {
    return 'This account has been disabled. Please contact support.';
  }

  // Never leak synthetic internal emails to the UI
  return msg.replace(/u\.[a-z0-9_]+@auth\.arviksha\.app/gi, 'your User ID account') ||
    'Authentication failed. Please try again.';
}

