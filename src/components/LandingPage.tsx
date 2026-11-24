import React from 'react';
import { Tractor, Factory, ArrowRight, Globe, Sprout, Handshake, TrendingUp, Mic } from 'lucide-react';
import { HeroFarmIllustration } from './AgriculturalArt';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../types/arviksha';

interface LandingPageProps {
  language: Language;
  onToggleLanguage: () => void;
  onSelectFarmer: () => void;
  onSelectCommunity: () => void;
  onOpenMarketPrices: () => void;
  onOpenKrishiAI: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  language,
  onToggleLanguage,
  onSelectFarmer,
  onSelectCommunity,
  onOpenMarketPrices,
  onOpenKrishiAI,
}) => {
  const t = TRANSLATIONS[language];

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF8F1] text-[#14281D]">
      {/* Strict 3-Zone Top Bar */}
      <header className="w-full border-b border-[#DCE4D7] bg-[#FBF8F1]/95 sticky top-0 z-30 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-xl font-display font-bold tracking-tight text-[#14281D] whitespace-nowrap shrink-0"
          >
            {t.brand}
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A5D50]">
            <a
              href="#how-it-works"
              className="hover:text-[#14281D] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navHowItWorks}
            </a>
            <button
              type="button"
              onClick={onOpenMarketPrices}
              className="hover:text-[#14281D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.navMarketPrices}
            </button>
            <button
              type="button"
              onClick={onOpenKrishiAI}
              className="hover:text-[#14281D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.navKrishiAI}
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onToggleLanguage}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#DCE4D7] bg-white text-sm font-semibold text-[#14281D] hover:bg-[#F1F5EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <Globe className="w-4 h-4 text-[#1B6B3A]" />
              <span>{language === 'en' ? 'ಕನ್ನಡ' : 'English'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* First Screen: Immediate clarity & ONLY TWO large options */}
      <main id="top" className="flex-1">
        <section className="max-w-6xl mx-auto px-5 sm:px-8 py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Column: Welcome & Two Primary Role Choices */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-sm font-semibold text-[#1B6B3A] mb-3">
                {t.brand} · {t.tagline}
              </p>

              <h1
                className="font-display font-bold text-[#14281D] tracking-tight leading-[1.12] mb-4 max-w-xl"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                {t.welcomeTitle}
              </h1>

              <p className="text-base sm:text-lg text-[#4A5D50] leading-relaxed mb-8 max-w-xl">
                {t.welcomeSubtitle}
              </p>

              {/* ONLY TWO LARGE PROMINENT OPTIONS */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={onSelectFarmer}
                  className="group text-left p-6 rounded-2xl bg-[#1B6B3A] text-white border border-[#14532D] hover:bg-[#14532D] transition-all duration-150 cursor-pointer flex flex-col justify-between min-h-[188px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B3A] focus-visible:ring-offset-2"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center">
                      <Tractor className="w-6 h-6 text-[#FDE68A]" />
                    </div>
                    <ArrowRight className="w-5 h-5 text-white/80 group-hover:translate-x-1 transition-transform" />
                  </div>
                  <div>
                    <span className="block font-display text-xl font-bold tracking-tight mb-1.5">
                      {t.farmerBtnTitle}
                    </span>
                    <span className="block text-sm text-white/90 leading-snug">
                      {t.farmerBtnSub}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={onSelectCommunity}
                  className="group text-left p-6 rounded-2xl bg-white text-[#14281D] border border-[#DCE4D7] hover:border-[#D98A16] hover:bg-[#FFFDF7] transition-all duration-150 cursor-pointer flex flex-col justify-between min-h-[188px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D98A16] focus-visible:ring-offset-2"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-[#FEF3C7] flex items-center justify-center">
                      <Factory className="w-6 h-6 text-[#92400E]" />
                    </div>
                    <ArrowRight className="w-5 h-5 text-[#4A5D50] group-hover:translate-x-1 transition-transform" />
                  </div>
                  <div>
                    <span className="block font-display text-xl font-bold tracking-tight mb-1.5">
                      {t.communityBtnTitle}
                    </span>
                    <span className="block text-sm text-[#4A5D50] leading-snug">
                      {t.communityBtnSub}
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {/* Right Column: Agricultural Scene Illustration */}
            <div className="lg:col-span-5 flex">
              <HeroFarmIllustration />
            </div>
          </div>
        </section>

        {/* Simple How It Works Section */}
        <section id="how-it-works" className="border-t border-[#DCE4D7] bg-[#F1F5EE]/70 py-12 lg:py-16">
          <div className="max-w-6xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-10">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14281D] mb-2">
                {language === 'kn'
                  ? 'ಹೆಚ್ಚುವರಿ ಬೆಳೆಗೆ ಸರಳ ದಾರಿ'
                  : 'Simple paths for every harvest'}
              </h2>
              <p className="text-sm sm:text-base text-[#4A5D50]">
                {language === 'kn'
                  ? 'ರೈತರಿಂದ ರೈತರಿಗೆ ವಿನಿಮಯ, ನೇರ ಕಂಪನಿ ಮಾರಾಟ, ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಮತ್ತು ಧ್ವನಿ ಸಹಾಯ.'
                  : 'Built to be clear in seconds—whether you are trading crops with a neighbor or supplying a local food processor.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="p-5 rounded-2xl bg-white border border-[#DCE4D7]">
                <Handshake className="w-6 h-6 text-[#1B6B3A] mb-3" />
                <h3 className="font-display font-semibold text-base mb-1.5">
                  01. {t.featBarterTitle}
                </h3>
                <p className="text-sm text-[#4A5D50] leading-relaxed">{t.featBarterDesc}</p>
              </div>
              <div className="p-5 rounded-2xl bg-white border border-[#DCE4D7]">
                <Sprout className="w-6 h-6 text-[#D98A16] mb-3" />
                <h3 className="font-display font-semibold text-base mb-1.5">
                  02. {t.featIndustryTitle}
                </h3>
                <p className="text-sm text-[#4A5D50] leading-relaxed">{t.featIndustryDesc}</p>
              </div>
              <button
                type="button"
                onClick={onOpenMarketPrices}
                className="text-left p-5 rounded-2xl bg-white border border-[#DCE4D7] hover:border-[#1B6B3A] transition-colors cursor-pointer"
              >
                <TrendingUp className="w-6 h-6 text-[#1B6B3A] mb-3" />
                <h3 className="font-display font-semibold text-base mb-1.5">
                  03. {t.featPricesTitle}
                </h3>
                <p className="text-sm text-[#4A5D50] leading-relaxed">{t.featPricesDesc}</p>
              </button>
              <button
                type="button"
                onClick={onOpenKrishiAI}
                className="text-left p-5 rounded-2xl bg-white border border-[#DCE4D7] hover:border-[#1B6B3A] transition-colors cursor-pointer"
              >
                <Mic className="w-6 h-6 text-[#D98A16] mb-3" />
                <h3 className="font-display font-semibold text-base mb-1.5">
                  04. {t.featAiTitle}
                </h3>
                <p className="text-sm text-[#4A5D50] leading-relaxed">{t.featAiDesc}</p>
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#DCE4D7] bg-[#FBF8F1] py-6">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#4A5D50]">
          <span>
            {t.brand} — {t.tagline}
          </span>
          <span>
            {language === 'kn' ? 'ಭಾರತೀಯ ರೈತರು ಮತ್ತು ಕೃಷಿ ಸಮುದಾಯಕ್ಕಾಗಿ' : 'For Indian Farmers & Agricultural Communities'}
          </span>
        </div>
      </footer>
    </div>
  );
};
