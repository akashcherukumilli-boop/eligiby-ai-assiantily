import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function getLocalizedScheme(scheme, lang = 'en') {
  if (!scheme) return { title: '', shortDescription: '', benefitSummary: '' };
  const loc = lang !== 'en' ? scheme.localized?.[lang] : null;
  return {
    title: loc?.title?.trim() || scheme.title,
    shortDescription: loc?.shortDescription?.trim() || scheme.shortDescription,
    benefitSummary: loc?.benefitSummary?.trim() || scheme.benefitSummary,
  };
}

export function formatDate(value) {
  if (!value) return '—';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(value));
  } catch {
    return String(value);
  }
}

export function getIncomeLabel(bracket) {
  const map = {
    below_50k: 'Below ₹50,000 / year',
    '50k_1l': '₹50,000 – ₹1,00,000 / year',
    '1l_2l': '₹1,00,000 – ₹2,00,000 / year',
    '2l_3l': '₹2,00,000 – ₹3,00,000 / year',
    '3l_5l': '₹3,00,000 – ₹5,00,000 / year',
    above_5l: 'Above ₹5,00,000 / year',
  };
  return map[bracket] || bracket || '—';
}

export function downloadAssessmentReport(assessment) {
  if (!assessment) return;
  const p = assessment.profileSnapshot || {};
  const lines = [
    'ELIGIFY AI — WELFARE ELIGIBILITY SUMMARY REPORT',
    'B.Tech Community Service Project (Vedullanarava, Duvvada, Visakhapatnam)',
    '======================================================================',
    `Date: ${formatDate(assessment.createdAt || Date.now())}`,
    `Language: ${assessment.language || 'en'}`,
    `Assessment Engine: ${assessment.aiProvider === 'gemini' ? 'Gemini AI + Rule Engine' : 'Rule Engine'}`,
    '',
    'CITIZEN PROFILE SUMMARY',
    '-----------------------',
    `Age: ${p.age ?? '—'} | Gender: ${p.gender || '—'} | Category: ${p.category || '—'}`,
    `Location: ${p.habitation || '—'}, ${p.state || '—'}`,
    `Occupation: ${(p.occupation || '—').replace('_', ' ')}`,
    `Annual Income Bracket: ${getIncomeLabel(p.incomeBracket)}`,
    `Flags: ${[
      p.isStudent && 'Student',
      p.isFarmer && 'Farmer',
      p.isSenior && 'Senior Citizen',
      p.isWidow && 'Widow/Single Woman',
      p.hasDisability && 'Disability',
      p.hasBplCard && 'BPL/Rice Card',
    ]
      .filter(Boolean)
      .join(', ') || 'None'}`,
    '',
    'AI / ENGINE SUMMARY',
    '-------------------',
    assessment.aiSummary || 'No summary generated.',
    '',
    `MATCHED SCHEMES (${(assessment.matchedSchemes || []).length})`,
    '-------------------',
  ];

  (assessment.matchedSchemes || []).forEach((m, i) => {
    lines.push(
      '',
      `${i + 1}. ${m.title} (${(m.level || '').toUpperCase()})`,
      `   Status: ${(m.status || '').replace('_', ' ').toUpperCase()} | Confidence: ${m.aiConfidence ?? m.ruleScore}%`,
      `   Benefit: ${m.benefitSummary || '—'}`,
      `   Why you qualify:`,
      ...(m.whyYouQualify || []).map((r) => `     - ${r}`),
      `   What to verify:`,
      ...(m.whatToVerify || []).map((r) => `     - ${r}`),
      `   Missing documents: ${(m.missingDocuments || []).length ? m.missingDocuments.join(', ') : 'None listed'}`,
      `   Official Portal: ${m.officialUrl || '—'}`
    );
  });

  lines.push(
    '',
    'DISCLAIMER',
    '----------',
    'This summary is for educational and community guidance only. Final eligibility,',
    'benefit amounts, and deadlines must be verified on official government portals',
    'or at your nearest Village/Ward Secretariat (Grama/Ward Sachivalayam).'
  );

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `eligify-ai-summary-${new Date().toISOString().slice(0, 10)}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
