function normalizeDoc(doc) {
  return String(doc || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function userHasDocument(ownedDocs, requiredDoc) {
  const reqNorm = normalizeDoc(requiredDoc);
  return ownedDocs.some((owned) => {
    const ownedNorm = normalizeDoc(owned);
    return ownedNorm && (reqNorm.includes(ownedNorm) || ownedNorm.includes(reqNorm));
  });
}

export function evaluateProfileAgainstSchemes(profile, schemes) {
  const results = [];
  const isSeniorComputed = Boolean(profile.isSenior || profile.age >= 60);
  const isStudentComputed = Boolean(profile.isStudent || profile.occupation === 'student');
  const isFarmerComputed = Boolean(profile.isFarmer || profile.occupation === 'farmer');

  for (const scheme of schemes) {
    const rules = scheme.eligibilityRules || {};
    let score = 50;
    let hardFail = false;
    const matchedCriteria = [];
    const verificationPoints = [];

    // 1. State check for state-level schemes
    if (scheme.level === 'state' && scheme.state && scheme.state.toLowerCase() !== 'all india') {
      if (profile.state.toLowerCase() !== scheme.state.toLowerCase()) {
        continue; // Skip schemes belonging to another state
      }
      score += 10;
      matchedCriteria.push(`Resident of ${scheme.state}`);
    } else {
      matchedCriteria.push('Available nationwide (Central scheme)');
    }

    // 2. Age rules
    if (typeof rules.minAge === 'number' && profile.age < rules.minAge) {
      hardFail = true;
    } else if (typeof rules.minAge === 'number') {
      score += 4;
    }

    if (typeof rules.maxAge === 'number' && profile.age > rules.maxAge) {
      hardFail = true;
    } else if (typeof rules.maxAge === 'number') {
      score += 4;
    }

    // 3. Gender rules
    const allowedGenders = rules.allowedGenders || ['all'];
    if (!allowedGenders.includes('all') && !allowedGenders.includes(profile.gender)) {
      hardFail = true;
    } else if (!allowedGenders.includes('all')) {
      score += 10;
      matchedCriteria.push(`Matches targeted gender group (${profile.gender})`);
    }

    // 4. Category rules
    const allowedCategories = rules.allowedCategories || ['All'];
    if (!allowedCategories.includes('All') && !allowedCategories.includes(profile.category)) {
      hardFail = true;
    } else if (!allowedCategories.includes('All')) {
      score += 10;
      matchedCriteria.push(`Matches social category (${profile.category})`);
    }

    // 5. Hard special flags
    if (rules.requireFarmer) {
      if (!isFarmerComputed) hardFail = true;
      else {
        score += 15;
        matchedCriteria.push('Farmer / agricultural worker profile matches');
      }
    }
    if (rules.requireStudent) {
      if (!isStudentComputed) hardFail = true;
      else {
        score += 15;
        matchedCriteria.push('Student status matches');
      }
    }
    if (rules.requireSenior) {
      if (!isSeniorComputed) hardFail = true;
      else {
        score += 15;
        matchedCriteria.push('Senior citizen criteria (60+) met');
      }
    }
    if (rules.requireWidow) {
      if (!profile.isWidow) hardFail = true;
      else {
        score += 15;
        matchedCriteria.push('Widow / single woman support criteria met');
      }
    }
    if (rules.requireDisability) {
      if (!profile.hasDisability) hardFail = true;
      else {
        score += 18;
        matchedCriteria.push('Disability assistance flag matched');
      }
    }

    if (hardFail) continue;

    // 6. Income ceiling check (soft near-boundary tolerance)
    if (typeof rules.maxIncome === 'number') {
      if (profile.maxIncomeValue <= rules.maxIncome) {
        score += 12;
        matchedCriteria.push(
          `Estimated annual income fits within ₹${rules.maxIncome.toLocaleString('en-IN')} ceiling`
        );
      } else if (profile.maxIncomeValue <= rules.maxIncome * 1.25) {
        score -= 10;
        verificationPoints.push(
          `Verify exact annual household income against the ₹${rules.maxIncome.toLocaleString('en-IN')} limit`
        );
      } else {
        continue;
      }
    }

    // 7. Occupation alignment
    const requiredOcc = rules.requiredOccupations || [];
    if (requiredOcc.length > 0) {
      const occMatch =
        requiredOcc.includes(profile.occupation) ||
        (isStudentComputed && requiredOcc.includes('student')) ||
        (isFarmerComputed && requiredOcc.includes('farmer'));
      if (occMatch) {
        score += 10;
        matchedCriteria.push(`Occupation (${profile.occupation.replace('_', ' ')}) aligns with scheme`);
      } else {
        score -= 8;
        verificationPoints.push('Confirm whether your occupation qualifies under secondary categories.');
      }
    }

    // 8. BPL / Ration card preference
    if (rules.requireBpl) {
      if (profile.hasBplCard) {
        score += 10;
        matchedCriteria.push('BPL / White Ration (Rice) Card confirmed');
      } else {
        score -= 14;
        verificationPoints.push('Requires BPL / White Ration (Rice) Card or SECC eligibility verification');
      }
    }

    // Special bonus for NTR Bharosa multi-category AP pension
    if (scheme.slug === 'ap-ntr-bharosa-pension') {
      if (isSeniorComputed || profile.isWidow || profile.hasDisability) {
        score += 15;
        matchedCriteria.push('Matches priority pension group (Senior / Widow / PwD)');
      } else {
        score -= 20;
        verificationPoints.push('Usually applies to senior citizens (60+), widows, single women, or PwDs.');
      }
    }

    // Special note for disability/income verification
    if (rules.customNotes) {
      verificationPoints.push(rules.customNotes);
    }

    // 9. Missing documents checklist
    const requiredDocs = scheme.requiredDocuments || [];
    const missingDocuments = requiredDocs.filter(
      (doc) => !userHasDocument(profile.ownedDocuments || [], doc)
    );

    if (missingDocuments.length === 0 && requiredDocs.length > 0) {
      score += 5;
      matchedCriteria.push('All core listed documents appear ready');
    } else if (missingDocuments.length > 0) {
      verificationPoints.push(`Prepare ${missingDocuments.length} missing document(s) before applying.`);
    }

    const clampedScore = Math.max(25, Math.min(98, Math.round(score)));
    const status =
      clampedScore >= 78 && missingDocuments.length <= 2
        ? 'likely_eligible'
        : clampedScore >= 58
          ? 'needs_verification'
          : 'partial_match';

    results.push({
      scheme,
      ruleScore: clampedScore,
      status,
      whyYouQualify: matchedCriteria.slice(0, 5),
      whatToVerify: [...new Set(verificationPoints)].slice(0, 4),
      missingDocuments,
    });
  }

  return results
    .sort((a, b) => b.ruleScore - a.ruleScore)
    .slice(0, 10);
}
