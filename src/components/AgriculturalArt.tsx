import React, { useState } from 'react';
import { Sprout } from 'lucide-react';

export const HeroFarmIllustration: React.FC = () => {
  return (
    <div className="relative w-full h-full min-h-[320px] rounded-2xl overflow-hidden border border-[#DCE4D7] bg-[#F1F5EE]">
      <svg
        viewBox="0 0 800 560"
        className="w-full h-full object-cover"
        role="img"
        aria-label="Sunlit green agricultural fields and freshly harvested produce crates"
      >
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF6DC" />
            <stop offset="55%" stopColor="#F5ECD2" />
            <stop offset="100%" stopColor="#E6EEDB" />
          </linearGradient>
          <linearGradient id="hillFar" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6D9B74" />
            <stop offset="100%" stopColor="#4F7E5A" />
          </linearGradient>
          <linearGradient id="hillMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B7A4D" />
            <stop offset="100%" stopColor="#265A36" />
          </linearGradient>
          <linearGradient id="hillFront" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1B6B3A" />
            <stop offset="100%" stopColor="#134C29" />
          </linearGradient>
          <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.95" />
            <stop offset="65%" stopColor="#FBBF24" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FEF3C7" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="800" height="560" fill="url(#skyGrad)" />
        <circle cx="620" cy="128" r="110" fill="url(#sunGlow)" />
        <circle cx="620" cy="128" r="42" fill="#E59819" />

        <path d="M0 295 Q180 230 390 275 T800 250 L800 560 L0 560 Z" fill="url(#hillFar)" />
        <path d="M0 345 Q230 290 460 335 T800 315 L800 560 L0 560 Z" fill="url(#hillMid)" />
        <path d="M0 365 Q240 315 490 355 T800 340" stroke="#76A97E" strokeWidth="2.5" fill="none" opacity="0.55" />
        <path d="M0 395 Q240 348 490 385 T800 370" stroke="#85B88B" strokeWidth="2.5" fill="none" opacity="0.45" />
        <path d="M0 420 Q280 375 560 415 T800 398 L800 560 L0 560 Z" fill="url(#hillFront)" />

        <g stroke="#E9B44C" strokeWidth="3.5" strokeLinecap="round" fill="none">
          <path d="M90 520 Q95 450 112 390" />
          <path d="M118 525 Q122 455 138 395" />
          <path d="M145 530 Q150 462 164 405" />
        </g>
        <g fill="#F2C14E">
          <ellipse cx="114" cy="388" rx="6" ry="12" transform="rotate(14 114 388)" />
          <ellipse cx="107" cy="405" rx="5" ry="10" transform="rotate(-18 107 405)" />
          <ellipse cx="140" cy="393" rx="6" ry="12" transform="rotate(14 140 393)" />
          <ellipse cx="132" cy="410" rx="5" ry="10" transform="rotate(-18 132 410)" />
          <ellipse cx="165" cy="403" rx="6" ry="11" transform="rotate(14 165 403)" />
        </g>

        <g transform="translate(410, 388)">
          <rect x="0" y="34" width="150" height="86" rx="10" fill="#B47B44" stroke="#7D4F25" strokeWidth="3" />
          <line x1="0" y1="62" x2="150" y2="62" stroke="#7D4F25" strokeWidth="3" />
          <line x1="0" y1="90" x2="150" y2="90" stroke="#7D4F25" strokeWidth="3" />
          <circle cx="32" cy="28" r="18" fill="#D9483B" />
          <circle cx="65" cy="24" r="19" fill="#E35547" />
          <circle cx="98" cy="26" r="18" fill="#C93A2E" />
          <circle cx="126" cy="30" r="16" fill="#E35547" />
          <circle cx="48" cy="14" r="15" fill="#E86255" />
          <circle cx="84" cy="13" r="16" fill="#D9483B" />
          <path d="M65 4 L68 12 M98 7 L96 14" stroke="#1B6B3A" strokeWidth="3" strokeLinecap="round" />
        </g>

        <g transform="translate(575, 405)">
          <rect x="0" y="32" width="140" height="80" rx="10" fill="#A66E38" stroke="#73471E" strokeWidth="3" />
          <line x1="0" y1="58" x2="140" y2="58" stroke="#73471E" strokeWidth="3" />
          <line x1="0" y1="84" x2="140" y2="84" stroke="#73471E" strokeWidth="3" />
          <ellipse cx="32" cy="25" rx="17" ry="13" fill="#F59E0B" transform="rotate(-15 32 25)" />
          <ellipse cx="66" cy="22" rx="18" ry="14" fill="#FBBF24" transform="rotate(10 66 22)" />
          <ellipse cx="102" cy="24" rx="17" ry="13" fill="#EAB308" transform="rotate(-8 102 24)" />
          <ellipse cx="50" cy="12" rx="15" ry="11" fill="#F59E0B" />
          <ellipse cx="86" cy="12" rx="16" ry="11" fill="#FCD34D" />
        </g>

        <g transform="translate(230, 232)">
          <rect x="10" y="24" width="54" height="34" fill="#FFF8EB" stroke="#4A5D50" strokeWidth="2" />
          <polygon points="2,24 37,4 72,24" fill="#C9643B" />
          <rect x="29" y="38" width="14" height="20" fill="#7D4F25" />
        </g>
      </svg>
    </div>
  );
};

export const FarmerAvatar: React.FC<{
  name: string;
  avatarUrl?: string;
  sizeClass?: string;
}> = ({ name, avatarUrl, sizeClass = 'w-11 h-11' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const hasReal = Boolean(avatarUrl && avatarUrl.trim().length > 0 && !imgFailed);

  if (hasReal) {
    return (
      <div
        className={`${sizeClass} rounded-full overflow-hidden border-2 border-[#1B6B3A]/30 bg-[#EAF3EC] shrink-0`}
      >
        <img
          src={avatarUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full overflow-hidden border-2 border-[#1B6B3A]/25 bg-[#FEF3C7] shrink-0 flex items-center justify-center`}
      title={name}
      aria-label={`${name} avatar`}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full">
        <rect width="64" height="64" fill="#FEF3C7" />
        <circle cx="32" cy="60" r="24" fill="#1B6B3A" />
        <path d="M18 54 Q32 42 46 54" stroke="#F59E0B" strokeWidth="3" fill="none" />
        <circle cx="32" cy="27" r="11" fill="#B47B44" />
        {/* Turban / Agricultural sun cap */}
        <path d="M19 23 Q32 10 45 23 Q44 17 32 16 Q20 17 19 23 Z" fill="#F59E0B" />
        <path d="M20 23 Q32 17 44 23" stroke="#92400E" strokeWidth="2" fill="none" />
        <circle cx="28" cy="28" r="1.4" fill="#14281D" />
        <circle cx="36" cy="28" r="1.4" fill="#14281D" />
        <path d="M29 33 Q32 35.5 35 33" stroke="#7C4A21" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  );
};

type VisualShape =
  | 'tomato'
  | 'mango'
  | 'rice'
  | 'onion'
  | 'ragi'
  | 'sugarcane'
  | 'coffee'
  | 'machinery'
  | 'fertilizer'
  | 'coconut'
  | 'banana'
  | 'potato'
  | 'leafy';

function getCropPalette(cropName: string): {
  bg: string;
  accent: string;
  secondary: string;
  shape: VisualShape;
} {
  const lower = cropName.toLowerCase();
  if (lower.includes('tomato')) {
    return { bg: '#FCEAE6', accent: '#D9483B', secondary: '#1B6B3A', shape: 'tomato' };
  }
  if (lower.includes('mango')) {
    return { bg: '#FEF3D6', accent: '#E59819', secondary: '#2E7D32', shape: 'mango' };
  }
  if (lower.includes('rice') || lower.includes('paddy')) {
    return { bg: '#F7F2E2', accent: '#C6922C', secondary: '#5D7052', shape: 'rice' };
  }
  if (lower.includes('onion')) {
    return { bg: '#F5EBF3', accent: '#9E4770', secondary: '#6A8E4E', shape: 'onion' };
  }
  if (lower.includes('sugarcane') || lower.includes('jaggery')) {
    return { bg: '#EEF6E6', accent: '#6CA13C', secondary: '#7C4A21', shape: 'sugarcane' };
  }
  if (lower.includes('coffee') || lower.includes('bean') || lower.includes('seed')) {
    return { bg: '#F4EAE1', accent: '#7C4A21', secondary: '#1B6B3A', shape: 'coffee' };
  }
  if (
    lower.includes('tractor') ||
    lower.includes('tiller') ||
    lower.includes('pump') ||
    lower.includes('sprayer') ||
    lower.includes('machinery') ||
    lower.includes('harvester')
  ) {
    return { bg: '#FFF7E0', accent: '#1B6B3A', secondary: '#D97706', shape: 'machinery' };
  }
  if (
    lower.includes('fertilizer') ||
    lower.includes('compost') ||
    lower.includes('manure') ||
    lower.includes('urea') ||
    lower.includes('vermi')
  ) {
    return { bg: '#F2ECE4', accent: '#7C4A21', secondary: '#1B6B3A', shape: 'fertilizer' };
  }
  if (lower.includes('coconut')) {
    return { bg: '#EFF5EC', accent: '#5D4037', secondary: '#2E7D32', shape: 'coconut' };
  }
  if (lower.includes('banana')) {
    return { bg: '#FEF9DC', accent: '#EAB308', secondary: '#1B6B3A', shape: 'banana' };
  }
  if (lower.includes('potato')) {
    return { bg: '#F5EFE6', accent: '#B47B44', secondary: '#5D7052', shape: 'potato' };
  }
  if (lower.includes('ragi') || lower.includes('millet') || lower.includes('maize')) {
    return { bg: '#F4EDE2', accent: '#9B5B32', secondary: '#4A7C59', shape: 'ragi' };
  }
  return { bg: '#EAF3EC', accent: '#1B6B3A', secondary: '#D98A16', shape: 'leafy' };
}

export const CropVisual: React.FC<{
  cropName: string;
  imageUrl?: string;
  className?: string;
}> = ({ cropName, imageUrl, className = 'w-full h-44' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = getCropPalette(cropName);
  const hasRealImage = Boolean(imageUrl && imageUrl.trim().length > 0 && !imgFailed);

  if (hasRealImage) {
    return (
      <div className={`relative overflow-hidden bg-[#F1F5EE] ${className}`}>
        <img
          src={imageUrl}
          alt={cropName}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center ${className}`}
      style={{ backgroundColor: palette.bg }}
      aria-label={`${cropName} illustration`}
    >
      <svg viewBox="0 0 240 160" className="w-full h-full">
        <circle cx="195" cy="30" r="36" fill={palette.secondary} opacity="0.12" />
        <circle cx="42" cy="135" r="44" fill={palette.accent} opacity="0.1" />

        {palette.shape === 'tomato' && (
          <g transform="translate(65, 34)">
            <circle cx="42" cy="54" r="32" fill={palette.accent} />
            <circle cx="76" cy="58" r="26" fill="#C2382B" />
            <path d="M42 22 L36 12 M42 22 L48 12 M42 22 L30 22 M42 22 L54 22" stroke={palette.secondary} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M76 32 L72 24 M76 32 L82 24" stroke={palette.secondary} strokeWidth="3" strokeLinecap="round" />
          </g>
        )}

        {palette.shape === 'mango' && (
          <g transform="translate(68, 32)">
            <ellipse cx="44" cy="55" rx="28" ry="34" transform="rotate(-18 44 55)" fill={palette.accent} />
            <ellipse cx="78" cy="58" rx="24" ry="28" transform="rotate(14 78 58)" fill="#F5B335" />
            <path d="M40 20 Q56 6 70 18 Q54 26 40 20 Z" fill={palette.secondary} />
          </g>
        )}

        {palette.shape === 'rice' && (
          <g transform="translate(62, 24)" stroke={palette.accent} strokeWidth="3.5" fill="none" strokeLinecap="round">
            <path d="M40 112 Q45 64 30 24" />
            <path d="M60 112 Q62 62 56 18" />
            <path d="M80 112 Q78 66 88 26" />
            <g fill={palette.accent} stroke="none">
              <ellipse cx="29" cy="24" rx="5" ry="9" transform="rotate(-15 29 24)" />
              <ellipse cx="38" cy="38" rx="5" ry="9" transform="rotate(15 38 38)" />
              <ellipse cx="56" cy="20" rx="5" ry="9" />
              <ellipse cx="64" cy="36" rx="5" ry="9" transform="rotate(12 64 36)" />
              <ellipse cx="88" cy="27" rx="5" ry="9" transform="rotate(15 88 27)" />
            </g>
          </g>
        )}

        {palette.shape === 'onion' && (
          <g transform="translate(70, 32)">
            <path d="M50 22 C74 36, 78 78, 50 92 C22 78, 26 36, 50 22 Z" fill={palette.accent} />
            <path d="M50 22 L44 6 M50 22 L54 5" stroke={palette.secondary} strokeWidth="3.5" strokeLinecap="round" />
          </g>
        )}

        {palette.shape === 'sugarcane' && (
          <g transform="translate(76, 22)">
            <rect x="20" y="16" width="14" height="100" rx="5" fill={palette.accent} transform="rotate(-8 27 66)" />
            <rect x="48" y="14" width="14" height="102" rx="5" fill="#7CB342" transform="rotate(6 55 65)" />
            <line x1="18" y1="45" x2="36" y2="43" stroke="#E9F5D8" strokeWidth="3" />
            <line x1="21" y1="75" x2="39" y2="73" stroke="#E9F5D8" strokeWidth="3" />
            <line x1="46" y1="48" x2="64" y2="50" stroke="#E9F5D8" strokeWidth="3" />
            <line x1="45" y1="80" x2="63" y2="82" stroke="#E9F5D8" strokeWidth="3" />
          </g>
        )}

        {palette.shape === 'coffee' && (
          <g transform="translate(74, 38)">
            <ellipse cx="32" cy="44" rx="20" ry="26" transform="rotate(-15 32 44)" fill={palette.accent} />
            <ellipse cx="64" cy="48" rx="18" ry="24" transform="rotate(18 64 48)" fill="#5C3616" />
            <path d="M30 22 Q36 44 32 66" stroke="#F4EAE1" strokeWidth="2.5" fill="none" />
            <path d="M64 28 Q58 48 64 68" stroke="#F4EAE1" strokeWidth="2.5" fill="none" />
          </g>
        )}

        {palette.shape === 'machinery' && (
          <g transform="translate(56, 36)">
            <rect x="38" y="24" width="52" height="34" rx="6" fill={palette.accent} />
            <rect x="52" y="8" width="28" height="20" rx="4" fill={palette.secondary} />
            <rect x="86" y="14" width="6" height="14" fill="#4A5D50" />
            <circle cx="44" cy="64" r="20" fill="#14281D" />
            <circle cx="44" cy="64" r="9" fill="#F59E0B" />
            <circle cx="88" cy="68" r="14" fill="#14281D" />
            <circle cx="88" cy="68" r="6" fill="#F59E0B" />
          </g>
        )}

        {palette.shape === 'fertilizer' && (
          <g transform="translate(74, 28)">
            <path d="M22 28 L72 28 L78 96 Q78 104 68 104 L26 104 Q16 104 16 96 Z" fill="#B47B44" />
            <path d="M28 18 L66 18 L60 28 L34 28 Z" fill="#7C4A21" />
            <circle cx="47" cy="64" r="14" fill="#EAF3EC" />
            <path d="M47 72 L47 56 M47 64 Q39 58 39 52 Q46 52 47 61 Z" stroke="#1B6B3A" strokeWidth="2.5" fill="#1B6B3A" />
          </g>
        )}

        {palette.shape === 'coconut' && (
          <g transform="translate(74, 34)">
            <circle cx="36" cy="54" r="26" fill={palette.secondary} />
            <circle cx="68" cy="58" r="24" fill={palette.accent} />
            <circle cx="62" cy="48" r="3" fill="#2D1B14" />
            <circle cx="71" cy="48" r="3" fill="#2D1B14" />
          </g>
        )}

        {palette.shape === 'banana' && (
          <g transform="translate(68, 34)">
            <path d="M22 64 Q48 84 84 36 Q66 56 32 48 Z" fill={palette.accent} />
            <path d="M28 50 Q52 68 88 22 Q70 42 36 36 Z" fill="#FACC15" />
          </g>
        )}

        {palette.shape === 'potato' && (
          <g transform="translate(68, 40)">
            <ellipse cx="42" cy="46" rx="28" ry="20" transform="rotate(-12 42 46)" fill={palette.accent} />
            <ellipse cx="74" cy="56" rx="22" ry="16" transform="rotate(14 74 56)" fill="#9E6834" />
          </g>
        )}

        {(palette.shape === 'ragi' || palette.shape === 'leafy') && (
          <g transform="translate(76, 30)">
            <path d="M44 96 L44 36" stroke={palette.secondary} strokeWidth="4" strokeLinecap="round" />
            <path d="M44 66 Q18 52 16 32 Q38 32 44 56 Z" fill={palette.accent} />
            <path d="M44 54 Q70 40 72 20 Q50 20 44 44 Z" fill={palette.accent} opacity="0.88" />
            <circle cx="44" cy="28" r="10" fill={palette.secondary} opacity="0.8" />
          </g>
        )}
      </svg>
      <div className="absolute bottom-2.5 right-3 flex items-center gap-1 text-[11px] font-medium text-[#14281D]/65">
        <Sprout className="w-3.5 h-3.5" />
        <span>{cropName}</span>
      </div>
    </div>
  );
};
