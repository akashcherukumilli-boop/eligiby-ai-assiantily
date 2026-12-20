import { GoogleGenerativeAI } from '@google/generative-ai';

const LANGUAGE_NAMES = {
  en: 'English',
  te: 'Telugu (తెలుగు)',
  hi: 'Hindi (हिन्दी)',
  ta: 'Tamil (தமிழ்)',
};

function getGeminiModel() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.includes('your_gemini_api_key')) {
    return null;
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
  });
}

export function isGeminiConfigured() {
  const apiKey = process.env.GEMINI_API_KEY;
  return Boolean(apiKey && !apiKey.includes('your_gemini_api_key'));
}

function extractJsonObject(text) {
  const cleaned = String(text || '')
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) {
    throw new Error('Model response did not contain valid JSON object.');
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}

function buildFallbackSummary(profile, candidates, language) {
  const count = candidates.length;
  const high = candidates.filter((c) => c.status === 'likely_eligible').length;

  const templates = {
    en: count
      ? `Based on your profile (${profile.state}, ${profile.occupation.replace('_', ' ')}), Eligify AI identified ${count} relevant welfare scheme(s), including ${high} strong match(es). Review the missing documents checklist and verify final rules on official portals or at your local Grama/Ward Sachivalayam.`
      : 'No exact scheme matched all selected criteria right now. Try adjusting your filters or ask the assistant about broader welfare options available in your area.',
    te: count
      ? `మీ వివరాల ఆధారంగా (${profile.state}), Eligify AI ${count} సంబంధిత సంక్షేమ పథకాలను గుర్తించింది (వాటిలో ${high} బలమైన అర్హత గలవి). దరఖాస్తు చేసే ముందు అవసరమైన పత్రాలను సిద్ధం చేసుకుని, అధికారిక పోర్టల్ లేదా గ్రామ/వార్డు సచివాలయంలో ధృవీకరించండి.`
      : 'ప్రస్తుతం మీరు ఇచ్చిన వివరాలకు నేరుగా సరిపోయే పథకాలు కనుగొనబడలేదు. దయచేసి మీ ఫిల్టర్లను మార్చి మళ్లీ ప్రయత్నించండి.',
    hi: count
      ? `आपकी प्रोफ़ाइल (${profile.state}) के आधार पर Eligify AI ने ${count} संबंधित कल्याणकारी योजनाओं की पहचान की है (जिनमें ${high} मजबूत मिलान हैं)। आवेदन से पहले दस्तावेज़ जाँचें और आधिकारिक पोर्टल या ग्राम/वार्ड सचिवालय पर अंतिम पात्रता सत्यापित करें।`
      : 'वर्तमान मानदंडों से सीधे मेल खाने वाली कोई योजना नहीं मिली। कृपया विवरण जांचकर पुनः प्रयास करें।',
    ta: count
      ? `உங்கள் விவரங்களின் அடிப்படையில் (${profile.state}), Eligify AI ${count} நலத்திட்டங்களைக் கண்டறிந்தது (${high} வலுவான பொருத்தங்கள்). விண்ணப்பிக்கும் முன் தேவையான ஆவணங்களைச் சரிபார்த்து, அதிகாரப்பூர்வ இணையதளம் அல்லது செயலகத்தில் உறுதி செய்யவும்.`
      : 'தற்போதைய விவரங்களுக்கு நேரடியாகப் பொருந்தும் திட்டங்கள் கிடைக்கவில்லை. வடிகட்டிகளை மாற்றி மீண்டும் முயற்சிக்கவும்.',
  };

  return templates[language] || templates.en;
}

export async function evaluateEligibilityWithAI({ profile, candidates, language = 'en' }) {
  if (!candidates.length) {
    return {
      aiProvider: 'rule_engine',
      aiSummary: buildFallbackSummary(profile, candidates, language),
      enrichedResults: [],
    };
  }

  const model = getGeminiModel();
  if (!model) {
    return {
      aiProvider: 'rule_engine',
      aiSummary: buildFallbackSummary(profile, candidates, language),
      enrichedResults: candidates.map((c) => ({
        schemeId: c.scheme._id,
        slug: c.scheme.slug,
        title: c.scheme.title,
        level: c.scheme.level,
        category: c.scheme.category,
        benefitSummary: c.scheme.benefitSummary,
        officialUrl: c.scheme.officialUrl,
        ruleScore: c.ruleScore,
        aiConfidence: c.ruleScore,
        status: c.status,
        whyYouQualify: c.whyYouQualify,
        whatToVerify: c.whatToVerify,
        missingDocuments: c.missingDocuments,
      })),
    };
  }

  try {
    const langLabel = LANGUAGE_NAMES[language] || 'English';
    const compactCandidates = candidates.map((c) => ({
      slug: c.scheme.slug,
      title: c.scheme.title,
      level: c.scheme.level,
      benefitSummary: c.scheme.benefitSummary,
      ruleScore: c.ruleScore,
      initialStatus: c.status,
      matchedCriteria: c.whyYouQualify,
      verificationNotes: c.whatToVerify,
      missingDocuments: c.missingDocuments,
    }));

    const prompt = `
You are Eligify AI, a helpful civic welfare guidance assistant for citizens in India (including Vedullanarava, Duvvada, Visakhapatnam, Andhra Pradesh).
Analyze the citizen profile and pre-filtered candidate welfare schemes.
Write ALL user-facing text (summary, whyYouQualify, whatToVerify) clearly in ${langLabel}. Keep JSON keys in English.
Never claim guaranteed government approval—always encourage verifying final eligibility on official portals or at a Grama/Ward Sachivalayam.

Citizen profile:
${JSON.stringify({
  age: profile.age,
  gender: profile.gender,
  state: profile.state,
  habitation: profile.habitation,
  occupation: profile.occupation,
  incomeBracket: profile.incomeBracket,
  category: profile.category,
  isStudent: profile.isStudent,
  isFarmer: profile.isFarmer,
  isSenior: profile.isSenior,
  isWidow: profile.isWidow,
  hasDisability: profile.hasDisability,
  hasBplCard: profile.hasBplCard,
  ownedDocuments: profile.ownedDocuments,
})}

Candidate schemes from rule engine:
${JSON.stringify(compactCandidates)}

Return ONLY valid JSON with this exact shape:
{
  "summary": "2-3 sentence empathetic, actionable overview in ${langLabel}",
  "results": [
    {
      "slug": "exact slug from candidates",
      "confidence": 85,
      "status": "likely_eligible",
      "whyYouQualify": ["short clear reason 1", "short clear reason 2"],
      "whatToVerify": ["short practical check 1", "short practical check 2"]
    }
  ]
}
Allowed status values: "likely_eligible", "needs_verification", "partial_match".
`.trim();

    const response = await model.generateContent(prompt);
    const parsed = extractJsonObject(response.response.text());
    const resultMap = new Map((parsed.results || []).map((r) => [r.slug, r]));

    const enrichedResults = candidates.map((c) => {
      const ai = resultMap.get(c.scheme.slug);
      const validStatuses = ['likely_eligible', 'needs_verification', 'partial_match'];
      const aiConfidence =
        typeof ai?.confidence === 'number'
          ? Math.max(20, Math.min(99, Math.round(ai.confidence)))
          : c.ruleScore;

      return {
        schemeId: c.scheme._id,
        slug: c.scheme.slug,
        title: c.scheme.title,
        level: c.scheme.level,
        category: c.scheme.category,
        benefitSummary: c.scheme.benefitSummary,
        officialUrl: c.scheme.officialUrl,
        ruleScore: c.ruleScore,
        aiConfidence,
        status: validStatuses.includes(ai?.status) ? ai.status : c.status,
        whyYouQualify:
          Array.isArray(ai?.whyYouQualify) && ai.whyYouQualify.length > 0
            ? ai.whyYouQualify.slice(0, 5).map(String)
            : c.whyYouQualify,
        whatToVerify:
          Array.isArray(ai?.whatToVerify) && ai.whatToVerify.length > 0
            ? ai.whatToVerify.slice(0, 4).map(String)
            : c.whatToVerify,
        missingDocuments: c.missingDocuments,
      };
    });

    return {
      aiProvider: 'gemini',
      aiSummary: String(parsed.summary || buildFallbackSummary(profile, candidates, language)),
      enrichedResults: enrichedResults.sort((a, b) => b.aiConfidence - a.aiConfidence),
    };
  } catch (err) {
    console.warn('[Gemini] Falling back to rule engine for assessment:', err.message);
    return {
      aiProvider: 'rule_engine',
      aiSummary: buildFallbackSummary(profile, candidates, language),
      enrichedResults: candidates.map((c) => ({
        schemeId: c.scheme._id,
        slug: c.scheme.slug,
        title: c.scheme.title,
        level: c.scheme.level,
        category: c.scheme.category,
        benefitSummary: c.scheme.benefitSummary,
        officialUrl: c.scheme.officialUrl,
        ruleScore: c.ruleScore,
        aiConfidence: c.ruleScore,
        status: c.status,
        whyYouQualify: c.whyYouQualify,
        whatToVerify: c.whatToVerify,
        missingDocuments: c.missingDocuments,
      })),
    };
  }
}

function buildRuleChatReply(message, schemes, language) {
  const q = message.toLowerCase();
  const matched = schemes
    .filter((s) => {
      const hay = `${s.title} ${s.shortDescription} ${s.category} ${s.level} ${s.state} ${(s.requiredDocuments || []).join(' ')}`.toLowerCase();
      return q
        .split(/\s+/)
        .filter((w) => w.length >= 3)
        .some((word) => hay.includes(word));
    })
    .slice(0, 3);

  const disclaimer = {
    en: 'Note: Always verify final eligibility and deadlines on official portals or at your Grama/Ward Sachivalayam.',
    te: 'గమనిక: దరఖాస్తు చేసే ముందు అధికారిక పోర్టల్ లేదా గ్రామ/వార్డు సచివాలయంలో వివరాలు ధృవీకరించండి.',
    hi: 'नोट: अंतिम पात्रता और समय-सीमा आधिकारिक पोर्टल या ग्राम/वार्ड सचिवालय पर अवश्य जांचें।',
    ta: 'குறிப்பு: விண்ணப்பிக்கும் முன் அதிகாரப்பூர்வ தளம் அல்லது செயலகத்தில் விவரங்களை உறுதிப்படுத்தவும்.',
  };

  if (matched.length > 0) {
    const lines = matched.map((s) => {
      const locTitle = (language !== 'en' && s.localized?.[language]?.title) || s.title;
      const docs = (s.requiredDocuments || []).slice(0, 4).join(', ');
      return `• ${locTitle} (${s.level.toUpperCase()}): ${s.benefitAmount || s.benefitSummary}\n  Documents: ${docs}\n  Portal: ${s.officialUrl}`;
    });
    const intro = {
      en: 'Here are matching welfare schemes from our catalog:',
      te: 'మీ ప్రశ్నకు సరిపోయే సంక్షేమ పథకాలు ఇవి:',
      hi: 'आपके प्रश्न से संबंधित प्रमुख कल्याण योजनाएँ:',
      ta: 'உங்கள் கேள்விக்குப் பொருந்தும் நலத்திட்டங்கள்:',
    };
    return `${intro[language] || intro.en}\n\n${lines.join('\n\n')}\n\n${disclaimer[language] || disclaimer.en}`;
  }

  const fallback = {
    en: `I can help you explore Central and Andhra Pradesh welfare schemes (such as PM-KISAN, Ayushman Bharat, PMAY, NSP/Jnanabhumi Scholarships, e-Shram, NTR Bharosa Pension, Annadata Sukhibhava, and Deepam-2). Try asking about "student scholarships", "farmer schemes", "senior pension", or use the Eligibility Wizard!\n\n${disclaimer.en}`,
    te: `నేను కేంద్ర మరియు ఆంధ్రప్రదేశ్ సంక్షేమ పథకాలు (పీఎం-కిసాన్, ఆయుష్మాన్ భారత్, జ్ఞానభూమి, ఈ-శ్రమ్, ఎన్టీఆర్ భరోసా పెన్షన్, అన్నదాత సుఖీభవ, దీపం-2) గురించి సహాయం చేయగలను. ఉదా: "రైతు పథకాలు" లేదా "విద్యార్థి స్కాలర్‌షిప్" అని అడగండి.\n\n${disclaimer.te}`,
    hi: `मैं केंद्र और आंध्र प्रदेश की कल्याण योजनाओं (पीएम-किसान, आयुष्मान भारत, पीएमएवाई, ई-श्रम, छात्रवृत्ति, एनटीआर भरोसा पेंशन) के बारे में जानकारी दे सकता हूँ। उदाहरण: "किसान योजना" या "छात्रवृत्ति" पूछें।\n\n${disclaimer.hi}`,
    ta: `மத்திய மற்றும் ஆந்திரப் பிரதேச நலத்திட்டங்கள் (பி.எம்-கிசான், ஆயுஷ்மான் பாரத், இ-ஷ்ரம், கல்வி உதவித்தொகை, ஓய்வூதியம்) குறித்து உதவ முடியும். "விவசாயத் திட்டம்" அல்லது "மாணவர் உதவித்தொகை" எனக் கேளுங்கள்.\n\n${disclaimer.ta}`,
  };

  return fallback[language] || fallback.en;
}

export async function chatWithAI({ message, history = [], language = 'en', schemes = [], userProfile = null }) {
  const model = getGeminiModel();
  if (!model) {
    return {
      aiProvider: 'rule_engine',
      reply: buildRuleChatReply(message, schemes, language),
    };
  }

  try {
    const langLabel = LANGUAGE_NAMES[language] || 'English';
    const schemeDigest = schemes.slice(0, 20).map((s) => ({
      title: s.title,
      level: s.level,
      state: s.state,
      category: s.category,
      benefit: s.benefitAmount || s.benefitSummary,
      docs: s.requiredDocuments,
      officialUrl: s.officialUrl,
    }));

    const historyText = history
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Citizen' : 'Assistant'}: ${m.content}`)
      .join('\n');

    const prompt = `
You are Eligify AI Assistant, a friendly, clear, voice-friendly civic welfare guide built for a B.Tech Community Service Project (CSP) in Vedullanarava, Duvvada, Visakhapatnam, Andhra Pradesh.
Respond in ${langLabel} using simple, accessible language suitable for rural/semi-urban citizens, students, farmers, women, daily wage workers, and senior citizens.
Keep answers concise (4–8 lines or clean bullet points). Use ONLY factual details from the catalog below when citing amounts/portals, and always remind users to verify final eligibility on official portals or at their Grama/Ward Sachivalayam.

${userProfile ? `Logged-in user habitation: ${userProfile.habitation || 'Vedullanarava'}` : ''}

Available scheme catalog:
${JSON.stringify(schemeDigest)}

Recent conversation:
${historyText || '(none)'}

Citizen question: ${message}
`.trim();

    const response = await model.generateContent(prompt);
    const reply = response.response.text()?.trim();
    if (!reply) {
      throw new Error('Empty reply from Gemini.');
    }

    return {
      aiProvider: 'gemini',
      reply,
    };
  } catch (err) {
    console.warn('[Gemini] Chat fallback to rule engine:', err.message);
    return {
      aiProvider: 'rule_engine',
      reply: buildRuleChatReply(message, schemes, language),
    };
  }
}
