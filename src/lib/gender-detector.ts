export type Gender = 'male' | 'female' | 'unknown';

interface GenderIndicator {
  patterns: RegExp[];
  gender: Gender;
  weight: number;
}

const frenchFemaleIndicators: GenderIndicator = {
  patterns: [
    /\bdit-elle\b/i,
    /\brépondit-elle\b/i,
    /\bdemanda-t-elle\b/i,
    /\bmurmura-t-elle\b/i,
    /\bchuchota-t-elle\b/i,
    /\bs'écria-t-elle\b/i,
    /\bexclama-t-elle\b/i,
    /\bajouta-t-elle\b/i,
    /\breprit-elle\b/i,
    /\bexpliqua-t-elle\b/i,
    /\bcontinua-t-elle\b/i,
    /\brépéta-t-elle\b/i,
    /\bsoupira-t-elle\b/i,
    /\bria-t-elle\b/i,
    /\bpleura-t-elle\b/i,
    /\bprotesta-t-elle\b/i,
    /\baffirma-t-elle\b/i,
    /\belle murmura\b/i,
    /\belle chuchota\b/i,
    /\belle s'écria\b/i,
    /\belle demanda\b/i,
    /\belle répondit\b/i,
    /\belle dit\b/i,
    /\belle ajouta\b/i,
    /\belle reprit\b/i,
    /\bMadame\b/i,
    /\bMademoiselle\b/i,
    /\bMme\b/i,
    /\bMlle\b/i,
    /\bDame\b/i,
    /\bDemoiselle\b/i,
    /\bma sœur\b/i,
    /\bma fille\b/i,
    /\bma mère\b/i,
    /\bma femme\b/i,
    /\bsa sœur\b/i,
    /\bsa fille\b/i,
    /\bsa mère\b/i,
    /\bsa femme\b/i,
    /\bla rassura\b/i,
  ],
  gender: 'female',
  weight: 1.0,
};

const frenchMaleIndicators: GenderIndicator = {
  patterns: [
    /\bdit-il\b/i,
    /\brépondit-il\b/i,
    /\bdemanda-t-il\b/i,
    /\bmurmura-t-il\b/i,
    /\bchuchota-t-il\b/i,
    /\bs'écria-t-il\b/i,
    /\bexclama-t-il\b/i,
    /\bajouta-t-il\b/i,
    /\breprit-il\b/i,
    /\bexpliqua-t-il\b/i,
    /\bcontinua-t-il\b/i,
    /\brépéta-t-il\b/i,
    /\bsoupira-t-il\b/i,
    /\bria-t-il\b/i,
    /\bpleura-t-il\b/i,
    /\bprotesta-t-il\b/i,
    /\baffirma-t-il\b/i,
    /\bil murmura\b/i,
    /\bil chuchota\b/i,
    /\bil s'écria\b/i,
    /\bil demanda\b/i,
    /\bil répondit\b/i,
    /\bil dit\b/i,
    /\bil ajouta\b/i,
    /\bil reprit\b/i,
    /\bMonsieur\b/i,
    /\bM\.\s*[A-Z]/,
    /\bM\.\s*[a-z]/,
    /\bMonsieur\s+[A-Z]/,
    /\bSeigneur\b/i,
    /\bmon frère\b/i,
    /\bmon fils\b/i,
    /\bmon père\b/i,
    /\bmon mari\b/i,
    /\bson frère\b/i,
    /\bson fils\b/i,
    /\bson père\b/i,
    /\bson mari\b/i,
  ],
  gender: 'male',
  weight: 1.0,
};

const englishFemaleIndicators: GenderIndicator = {
  patterns: [
    /\bshe said\b/i,
    /\bshe whispered\b/i,
    /\bshe murmured\b/i,
    /\bshe exclaimed\b/i,
    /\bshe asked\b/i,
    /\bshe replied\b/i,
    /\bshe responded\b/i,
    /\bshe added\b/i,
    /\bshe continued\b/i,
    /\bher voice\b/i,
    /\bMrs\.\s*[A-Z]/,
    /\bMrs\.\s*[a-z]/,
    /\bMiss\s+[A-Z]/,
    /\bMs\.\s*[A-Z]/,
    /\bMs\.\s*[a-z]/,
    /\bLady\s+[A-Z]/,
    /\bMadam\b/i,
    /\bmy sister\b/i,
    /\bmy daughter\b/i,
    /\bmy mother\b/i,
    /\bmy wife\b/i,
    /\bher sister\b/i,
    /\bher daughter\b/i,
    /\bher mother\b/i,
  ],
  gender: 'female',
  weight: 1.0,
};

const englishMaleIndicators: GenderIndicator = {
  patterns: [
    /\bhe said\b/i,
    /\bhe whispered\b/i,
    /\bhe murmured\b/i,
    /\bhe exclaimed\b/i,
    /\bhe asked\b/i,
    /\bhe replied\b/i,
    /\bhe responded\b/i,
    /\bhe added\b/i,
    /\bhe continued\b/i,
    /\bhis voice\b/i,
    /\bMr\.\s*[A-Z]/,
    /\bMr\.\s*[a-z]/,
    /\bSir\s+[A-Z]/,
    /\bLord\s+[A-Z]/,
    /\bGentleman\b/i,
    /\bmy brother\b/i,
    /\bmy son\b/i,
    /\bmy father\b/i,
    /\bmy husband\b/i,
    /\bhis brother\b/i,
    /\bhis son\b/i,
    /\bhis father\b/i,
    /\bhis wife\b/i,
  ],
  gender: 'male',
  weight: 1.0,
};

const allIndicators: GenderIndicator[] = [
  frenchFemaleIndicators,
  frenchMaleIndicators,
  englishFemaleIndicators,
  englishMaleIndicators,
];

export function detectGender(context: string): { gender: Gender; confidence: number } {
  if (!context || context.trim().length === 0) {
    return { gender: 'unknown', confidence: 0 };
  }

  let femaleScore = 0;
  let maleScore = 0;

  for (const indicator of allIndicators) {
    for (const pattern of indicator.patterns) {
      const matches = context.match(pattern);
      if (matches) {
        if (indicator.gender === 'female') {
          femaleScore += indicator.weight * matches.length;
        } else if (indicator.gender === 'male') {
          maleScore += indicator.weight * matches.length;
        }
      }
    }
  }

  const totalScore = femaleScore + maleScore;
  
  if (totalScore === 0) {
    return { gender: 'unknown', confidence: 0 };
  }

  if (femaleScore > maleScore) {
    return { 
      gender: 'female', 
      confidence: femaleScore / (femaleScore + maleScore) 
    };
  } else if (maleScore > femaleScore) {
    return { 
      gender: 'male', 
      confidence: maleScore / (femaleScore + maleScore) 
    };
  }

  return { gender: 'unknown', confidence: 0.5 };
}

export function detectLanguage(text: string): 'french' | 'english' | 'unknown' {
  if (!text || text.trim().length === 0) {
    return 'unknown';
  }

  const frenchPatterns = [
    /\ble\b/i, /\bla\b/i, /\bles\b/i, /\bun\b/i, /\bune\b/i,
    /\bet\b/i, /\bou\b/i, /\bmais\b/i, /\bdonc\b/i,
    /\bce\b/i, /\bcette\b/i, /\bces\b/i,
    /\bqui\b/i, /\bque\b/i, /\bquoi\b/i,
    /\bje\b/i, /\btu\b/i, /\bil\b/i, /\belle\b/i,
    /\bnous\b/i, /\bvous\b/i, /\bils\b/i, /\belles\b/i,
    /\best\b/i, /\bsont\b/i, /\ba\b/i, /\bont\b/i,
  ];

  const englishPatterns = [
    /\bthe\b/i, /\ba\b/i, /\ban\b/i,
    /\band\b/i, /\bor\b/i, /\bbut\b/i,
    /\bthis\b/i, /\bthat\b/i, /\bthese\b/i, /\bthose\b/i,
    /\bwho\b/i, /\bwhat\b/i, /\bwhere\b/i, /\bwhen\b/i,
    /\bi\b/i, /\byou\b/i, /\bhe\b/i, /\bshe\b/i,
    /\bwe\b/i, /\bthey\b/i,
    /\bis\b/i, /\bare\b/i, /\bwas\b/i, /\bwere\b/i,
    /\bhave\b/i, /\bhas\b/i, /\bhad\b/i,
  ];

  let frenchCount = 0;
  let englishCount = 0;

  for (const pattern of frenchPatterns) {
    const matches = text.match(pattern);
    if (matches) frenchCount += matches.length;
  }

  for (const pattern of englishPatterns) {
    const matches = text.match(pattern);
    if (matches) englishCount += matches.length;
  }

  const total = frenchCount + englishCount;
  
  if (total === 0) {
    return 'unknown';
  }

  if (frenchCount > englishCount * 1.2) {
    return 'french';
  } else if (englishCount > frenchCount * 1.2) {
    return 'english';
  }

  return 'english';
}

export function getGenderColor(gender: Gender): string {
  switch (gender) {
    case 'female':
      return 'bg-pink-100 text-pink-800 border-pink-300';
    case 'male':
      return 'bg-blue-100 text-blue-800 border-blue-300';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-300';
  }
}

export function getGenderLabel(gender: Gender): string {
  switch (gender) {
    case 'female':
      return 'Féminin';
    case 'male':
      return 'Masculin';
    default:
      return 'Inconnu';
  }
}
