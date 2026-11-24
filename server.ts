import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '15mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface ReferencePriceRecord {
  id: string;
  state: string;
  district: string;
  marketName: string;
  cropName: string;
  variety: string;
  minimumPrice: number;
  maximumPrice: number;
  modalPrice: number;
  unit: string;
  source: string;
  sourceType: 'agmarknet_live' | 'demonstration_reference';
  updatedAt: string;
}

const REFERENCE_MANDI_PRICES: ReferencePriceRecord[] = [
  {
    id: 'ref-hassan-tomato',
    state: 'Karnataka',
    district: 'Hassan',
    marketName: 'Hassan APMC',
    cropName: 'Tomato',
    variety: 'Hybrid / Local',
    minimumPrice: 1200,
    maximumPrice: 2100,
    modalPrice: 1650,
    unit: '₹ / Quintal',
    source: 'AGMARKNET Baseline Reference (Demo)',
    sourceType: 'demonstration_reference',
    updatedAt: '2026-11-18',
  },
  {
    id: 'ref-mysuru-rice',
    state: 'Karnataka',
    district: 'Mysuru',
    marketName: 'Mysuru APMC (Bandipalya)',
    cropName: 'Rice (Paddy)',
    variety: 'Sona Masoori',
    minimumPrice: 2800,
    maximumPrice: 3450,
    modalPrice: 3150,
    unit: '₹ / Quintal',
    source: 'AGMARKNET Baseline Reference (Demo)',
    sourceType: 'demonstration_reference',
    updatedAt: '2026-11-18',
  },
  {
    id: 'ref-kolar-tomato',
    state: 'Karnataka',
    district: 'Kolar',
    marketName: 'Kolar APMC',
    cropName: 'Tomato',
    variety: 'Nati / Sankranti',
    minimumPrice: 1100,
    maximumPrice: 1950,
    modalPrice: 1550,
    unit: '₹ / Quintal',
    source: 'AGMARKNET Baseline Reference (Demo)',
    sourceType: 'demonstration_reference',
    updatedAt: '2026-11-18',
  },
  {
    id: 'ref-ramanagara-mango',
    state: 'Karnataka',
    district: 'Ramanagara',
    marketName: 'Ramanagara Mango Mandi',
    cropName: 'Mango',
    variety: 'Badami / Totapuri',
    minimumPrice: 3200,
    maximumPrice: 5400,
    modalPrice: 4300,
    unit: '₹ / Quintal',
    source: 'AGMARKNET Baseline Reference (Demo)',
    sourceType: 'demonstration_reference',
    updatedAt: '2026-11-18',
  },
  {
    id: 'ref-mandya-ragi',
    state: 'Karnataka',
    district: 'Mandya',
    marketName: 'Mandya APMC',
    cropName: 'Ragi (Finger Millet)',
    variety: 'GPU-28',
    minimumPrice: 3400,
    maximumPrice: 3950,
    modalPrice: 3700,
    unit: '₹ / Quintal',
    source: 'AGMARKNET Baseline Reference (Demo)',
    sourceType: 'demonstration_reference',
    updatedAt: '2026-11-18',
  },
  {
    id: 'ref-hubballi-onion',
    state: 'Karnataka',
    district: 'Dharwad',
    marketName: 'Hubballi APMC',
    cropName: 'Onion',
    variety: 'Telagi Red',
    minimumPrice: 1800,
    maximumPrice: 3100,
    modalPrice: 2450,
    unit: '₹ / Quintal',
    source: 'AGMARKNET Baseline Reference (Demo)',
    sourceType: 'demonstration_reference',
    updatedAt: '2026-11-18',
  },
  {
    id: 'ref-bengaluru-banana',
    state: 'Karnataka',
    district: 'Bengaluru',
    marketName: 'Binny Mill APMC',
    cropName: 'Banana',
    variety: 'Yelakki',
    minimumPrice: 3600,
    maximumPrice: 4800,
    modalPrice: 4200,
    unit: '₹ / Quintal',
    source: 'AGMARKNET Baseline Reference (Demo)',
    sourceType: 'demonstration_reference',
    updatedAt: '2026-11-18',
  },
  {
    id: 'ref-belagavi-sugarcane',
    state: 'Karnataka',
    district: 'Belagavi',
    marketName: 'Belagavi APMC',
    cropName: 'Jaggery / Sugarcane',
    variety: 'Organic Cane',
    minimumPrice: 3100,
    maximumPrice: 3800,
    modalPrice: 3450,
    unit: '₹ / Quintal',
    source: 'AGMARKNET Baseline Reference (Demo)',
    sourceType: 'demonstration_reference',
    updatedAt: '2026-11-18',
  },
  {
    id: 'ref-hassan-potato',
    state: 'Karnataka',
    district: 'Hassan',
    marketName: 'Hassan APMC',
    cropName: 'Potato',
    variety: 'Jyoti',
    minimumPrice: 1600,
    maximumPrice: 2300,
    modalPrice: 1950,
    unit: '₹ / Quintal',
    source: 'AGMARKNET Baseline Reference (Demo)',
    sourceType: 'demonstration_reference',
    updatedAt: '2026-11-18',
  },
  {
    id: 'ref-nashik-onion',
    state: 'Maharashtra',
    district: 'Nashik',
    marketName: 'Lasalgaon APMC',
    cropName: 'Onion',
    variety: 'Red Pole',
    minimumPrice: 1900,
    maximumPrice: 3250,
    modalPrice: 2600,
    unit: '₹ / Quintal',
    source: 'AGMARKNET Baseline Reference (Demo)',
    sourceType: 'demonstration_reference',
    updatedAt: '2026-11-18',
  },
  {
    id: 'ref-krishnagiri-mango',
    state: 'Tamil Nadu',
    district: 'Krishnagiri',
    marketName: 'Krishnagiri Mandi',
    cropName: 'Mango',
    variety: 'Totapuri',
    minimumPrice: 2900,
    maximumPrice: 4400,
    modalPrice: 3650,
    unit: '₹ / Quintal',
    source: 'AGMARKNET Baseline Reference (Demo)',
    sourceType: 'demonstration_reference',
    updatedAt: '2026-11-18',
  },
  {
    id: 'ref-chittoor-tomato',
    state: 'Andhra Pradesh',
    district: 'Chittoor',
    marketName: 'Madanapalle APMC',
    cropName: 'Tomato',
    variety: 'Local Hybrid',
    minimumPrice: 1150,
    maximumPrice: 2050,
    modalPrice: 1600,
    unit: '₹ / Quintal',
    source: 'AGMARKNET Baseline Reference (Demo)',
    sourceType: 'demonstration_reference',
    updatedAt: '2026-11-18',
  },
];

let agmarknetUnreachableUntil = 0;

// Market Prices Endpoint (AGMARKNET data.gov.in integration + clearly labeled fallback)
app.get('/api/market-prices', async (req, res) => {
  const state = typeof req.query.state === 'string' ? req.query.state.trim() : '';
  const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
  const market = typeof req.query.market === 'string' ? req.query.market.trim() : '';
  const crop = typeof req.query.crop === 'string' ? req.query.crop.trim() : '';

  const dataGovApiKey = process.env.DATA_GOV_IN_API_KEY?.trim() || '';
  const hasApiKey = dataGovApiKey.length > 0;
  let upstreamUnavailableReason = '';

  if (hasApiKey && Date.now() >= agmarknetUnreachableUntil) {
    try {
      const params = new URLSearchParams({
        'api-key': dataGovApiKey,
        format: 'json',
        limit: '100',
      });
      if (state) params.set('filters[state]', state);
      if (district) params.set('filters[district]', district);
      if (crop) params.set('filters[commodity]', crop);

      const upstream = await fetch(
        `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?${params.toString()}`,
        { signal: AbortSignal.timeout(3500) }
      );
      if (upstream.ok) {
        const json = (await upstream.json()) as {
          records?: Array<{
            state?: string;
            district?: string;
            market?: string;
            commodity?: string;
            variety?: string;
            min_price?: string;
            max_price?: string;
            modal_price?: string;
            arrival_date?: string;
          }>;
        };
        if (Array.isArray(json.records) && json.records.length > 0) {
          const liveRecords: ReferencePriceRecord[] = json.records
            .map((r, idx) => ({
              id: `agmarknet-${idx}-${r.market ?? 'mandi'}`,
              state: r.state || state || 'India',
              district: r.district || district || 'Unknown',
              marketName: r.market || 'APMC Mandi',
              cropName: r.commodity || crop || 'Produce',
              variety: r.variety || 'Standard',
              minimumPrice: Number(r.min_price) || 0,
              maximumPrice: Number(r.max_price) || 0,
              modalPrice: Number(r.modal_price) || 0,
              unit: '₹ / Quintal',
              source: 'AGMARKNET Live (data.gov.in)',
              sourceType: 'agmarknet_live' as const,
              updatedAt: r.arrival_date || new Date().toISOString().slice(0, 10),
            }))
            .filter((r) =>
              market ? r.marketName.toLowerCase().includes(market.toLowerCase()) : true
            );

          return res.json({
            sourceMode: 'live_agmarknet',
            notice: 'Live market rates fetched from AGMARKNET (data.gov.in).',
            records: liveRecords,
          });
        }
      } else {
        upstreamUnavailableReason = `AGMARKNET upstream returned HTTP ${upstream.status}.`;
      }
    } catch {
      agmarknetUnreachableUntil = Date.now() + 5 * 60 * 1000;
      upstreamUnavailableReason = 'AGMARKNET upstream server is currently unreachable from this network.';
    }
  } else if (hasApiKey) {
    upstreamUnavailableReason = 'AGMARKNET upstream server is temporarily unreachable from this network.';
  }

  const filtered = REFERENCE_MANDI_PRICES.filter((item) => {
    if (state && item.state.toLowerCase() !== state.toLowerCase()) return false;
    if (district && item.district.toLowerCase() !== district.toLowerCase()) return false;
    if (market && !item.marketName.toLowerCase().includes(market.toLowerCase())) return false;
    if (crop && !item.cropName.toLowerCase().includes(crop.toLowerCase())) return false;
    return true;
  });

  const notice = hasApiKey
    ? `${upstreamUnavailableReason || 'Live AGMARKNET feed returned no matching rows.'} Showing labeled baseline reference data and community-submitted mandi rates.`
    : 'Demonstration reference data shown because live AGMARKNET API credentials (DATA_GOV_IN_API_KEY) are not configured. You can submit updated mandi rates below.';

  return res.json({
    sourceMode: 'demonstration_reference',
    notice,
    records: filtered,
  });
});

// AI Krishi Assistant (Bilingual English + Kannada)
app.post('/api/krishi-assistant', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'Gemini AI service is not configured. Please ensure GEMINI_API_KEY is available in Secrets.',
    });
  }

  const { question, language, farmerContext, marketSnapshot } = req.body as {
    question?: string;
    language?: 'en' | 'kn';
    farmerContext?: Record<string, unknown>;
    marketSnapshot?: Array<Record<string, unknown>>;
  };

  if (!question || typeof question !== 'string' || question.trim().length === 0) {
    return res.status(400).json({ error: 'Please enter or speak a question.' });
  }

  const preferredLang = language === 'kn' ? 'Kannada (ಕನ್ನಡ)' : 'English';

  const systemInstruction = `You are "Arviksha Krishi Sahayak" (ಅರ್ವಿಕ್ಷಾ ಕೃಷಿ ಸಹಾಯಕ), a warm, practical agricultural advisor for Indian farmers on the Arviksha surplus-management platform.

CRITICAL RULES:
1. Language: Reply primarily in ${preferredLang}, or match Kannada if the farmer asked in Kannada script. Keep sentences short, plain, respectful, and easy for a rural farmer to understand without technical jargon.
2. Honesty & Grounding:
   - ONLY cite live platform data (crop listings, barter partners, market prices) that is explicitly provided in the JSON context below.
   - If the market prices provided in context are labeled "demonstration_reference", explicitly mention that they are reference figures and not guaranteed live APMC rates today.
   - NEVER claim to have sent a barter request, messaged a farmer, or placed an order on the user's behalf—guide them to tap the exact Arviksha screen (Barter Exchange, Sell to Industries, or Today's Market Prices).
3. Focus: Help farmers reduce crop waste through farmer-to-farmer barter, selling imperfect/surplus produce to food processors (pulp, sauce, dehydration, cattle feed, flour mills), value-added preservation, and fair pricing.
4. Keep responses concise (3–6 clear sentences or 3 short bullet points) so they read naturally aloud.`;

  try {
    const contextBlock = JSON.stringify(
      {
        farmerContext: farmerContext ?? null,
        availablePlatformListingsAndPrices: marketSnapshot ?? [],
      },
      null,
      2
    );

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Farmer's Question: ${question.trim()}\n\nPlatform Context:\n${contextBlock}`,
      config: {
        systemInstruction,
      },
    });

    const answer = response.text?.trim();
    if (!answer) {
      return res.status(502).json({ error: 'Assistant did not return a response. Please try again.' });
    }

    const hasKannadaScript = /[\u0C80-\u0CFF]/.test(answer);
    return res.json({
      answer,
      detectedLanguage: hasKannadaScript ? 'kn' : 'en',
    });
  } catch (err) {
    console.error('Gemini assistant error:', err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to reach Gemini Krishi Assistant.',
    });
  }
});

// Speech-to-Text Transcription via Gemini 3.5 Transcribe
app.post('/api/krishi-transcribe', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'Gemini transcription is unavailable because GEMINI_API_KEY is not configured.',
    });
  }

  const { audioBase64, mimeType, languageHint } = req.body as {
    audioBase64?: string;
    mimeType?: string;
    languageHint?: 'en' | 'kn';
  };

  if (!audioBase64 || typeof audioBase64 !== 'string') {
    return res.status(400).json({ error: 'Missing recorded audio payload.' });
  }

  try {
    const cleanBase64 = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType || 'audio/webm',
              data: cleanBase64,
            },
          },
          {
            text:
              languageHint === 'kn'
                ? 'Transcribe this spoken audio accurately. The speaker is likely speaking in Kannada or Indian English about crops, farming, or market prices. Output Kannada in Kannada script. Return only the transcribed text.'
                : 'Transcribe this spoken audio accurately in English or Kannada (preserving Kannada script if spoken in Kannada). Return only the transcribed text.',
          },
        ],
      },
    });

    const transcript = response.text?.trim() || '';
    if (!transcript) {
      return res.status(422).json({ error: 'Could not hear clear speech in the recording. Please try again.' });
    }
    return res.json({ transcript });
  } catch (err) {
    console.error('Gemini transcription error:', err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Audio transcription failed.',
    });
  }
});

// Text-to-Speech via Gemini 3.8 Flash Lite TTS
app.post('/api/krishi-tts', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'Gemini speech synthesis is unavailable because GEMINI_API_KEY is not configured.',
    });
  }

  const { text, language } = req.body as { text?: string; language?: 'en' | 'kn' };
  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return res.status(400).json({ error: 'Missing text to speak.' });
  }

  try {
    const trimmed = text.trim().slice(0, 1200);
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: trimmed,
              speechMetadata: {
                style:
                  language === 'kn'
                    ? 'Warm, patient Kannada agricultural advisor speaking clearly'
                    : 'Warm, patient Indian agricultural advisor speaking clearly',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      return res.status(502).json({ error: 'No audio returned by speech synthesis model.' });
    }

    return res.json({
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
    });
  } catch (err) {
    console.error('Gemini TTS error:', err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Speech synthesis failed.',
    });
  }
});

// AI Barter Ratio & Surplus Utilization Suggestions
app.post('/api/barter-advice', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({ error: 'Gemini AI is not configured.' });
  }

  const { cropOffered, cropRequested, priceOfferedPerQuintal, priceRequestedPerQuintal, language } =
    req.body as {
      cropOffered?: string;
      cropRequested?: string;
      priceOfferedPerQuintal?: number;
      priceRequestedPerQuintal?: number;
      language?: 'en' | 'kn';
    };

  if (!cropOffered || !cropRequested) {
    return res.status(400).json({ error: 'Both offered and requested crops are required.' });
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Give fair, indicative barter guidance in ${
        language === 'kn' ? 'simple Kannada' : 'simple English'
      } for exchanging ${cropOffered} (reference ₹${priceOfferedPerQuintal || 'unknown'}/quintal) for ${cropRequested} (reference ₹${priceRequestedPerQuintal || 'unknown'}/quintal). Explain clearly that farmers should negotiate freely based on crop quality and transport.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            indicativeRatio: { type: Type.STRING },
            fairnessNote: { type: Type.STRING },
            surplusPreservationTips: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return res.json(parsed);
  } catch (err) {
    console.error('Barter advice error:', err);
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Could not compute barter advice.',
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ARVIKSHA server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
