import { detectLanguage, Gender } from './gender-detector';

export interface DialogueSegment {
  id: string;
  type: 'dialogue' | 'narration' | 'sound_effect';
  text: string;
  context?: string;
  gender: Gender;
  confidence: number;
  language: 'french' | 'english' | 'unknown';
  speaker?: string;
}

export interface ParsedContent {
  segments: DialogueSegment[];
  language: 'french' | 'english' | 'unknown';
  totalDialogues: number;
  totalNarration: number;
}

function generateId(): string {
  return `seg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function isSoundEffect(text: string): boolean {
  const lower = text.toLowerCase().trim();
  
  if (/^\s*\[[^\]]*\]\s*$/.test(text)) return true;
  if (/^\s*\([^)]*\)\s*$/.test(text)) return true;
  
  const onomatopoeia = /^(coa[- ]?)+|^(croâ[- ]?)+|^(ribit[- ]?)+$/i;
  if (onomatopoeia.test(lower) && lower.length < 20) return true;
  
  return false;
}

function extractSoundEffect(text: string): string | null {
  const match = text.match(/^\s*[\[\(]([^\]\)]*)[\]\)]\s*$/);
  if (match) return match[1].trim();
  return text.trim();
}

function extractGenderFromAttribution(fullText: string, language: 'french' | 'english'): { gender: Gender; confidence: number } {
  if (!fullText || fullText.trim().length === 0) {
    return { gender: 'unknown', confidence: 0 };
  }
  
  const lower = fullText.toLowerCase();
  
  // HIGH CONFIDENCE - Pronouns
  if (/-t-elle\b/.test(lower)) return { gender: 'female', confidence: 0.95 };
  if (/-t-il\b/.test(lower)) return { gender: 'male', confidence: 0.95 };
  if (/-elle\b/.test(lower)) return { gender: 'female', confidence: 0.9 };
  if (/-il\b/.test(lower)) return { gender: 'male', confidence: 0.9 };
  
  // CHARACTER NAMES - handle accented chars properly
  if (/croâ(?:\s|[,.;!?:]|$)/i.test(fullText)) return { gender: 'male', confidence: 0.85 };
  if (/\bcrapauds?\b/i.test(fullText)) return { gender: 'male', confidence: 0.8 };
  if (/\blibellule\b/i.test(fullText)) return { gender: 'female', confidence: 0.8 };
  if (/\bgrenouilles?\b/i.test(fullText)) return { gender: 'female', confidence: 0.5 };
  
  // English patterns
  if (language === 'english') {
    if (/\bshe\s+(said|asked|replied|whispered|murmured|exclaimed)/i.test(fullText)) return { gender: 'female', confidence: 0.9 };
    if (/\bhe\s+(said|asked|replied|whispered|murmured|exclaimed)/i.test(fullText)) return { gender: 'male', confidence: 0.9 };
  }
  
  // French: "elle/il dit" etc
  if (/\belle\s+(dit|demanda|r[ée]pondit|murmura|chuchota)/i.test(fullText)) return { gender: 'female', confidence: 0.85 };
  if (/\bil\s+(dit|demanda|r[ée]pondit|murmura|chuchota)/i.test(fullText)) return { gender: 'male', confidence: 0.85 };
  
  // TITLES
  if (/madame|mlle|mademoiselle|dame\b/i.test(fullText)) return { gender: 'female', confidence: 0.9 };
  if (/monsieur|m\.\s|seigneur\b/i.test(fullText)) return { gender: 'male', confidence: 0.9 };
  
  return { gender: 'unknown', confidence: 0 };
}

const SPEECH_VERBS_FR = 'dit|demanda|r[ée]pondit|murmura|chuchota|s\'?[ée]cria|exclama|ajouta|reprit|continua|soupira|ria|pleura|protesta|affirma|expliqua|cria|lança|pensa|remarqua|soupirait|chuchotait|murmurait|demandait|r[ée]pondait';
const SPEECH_VERBS_EN = 'said|asked|replied|whispered|murmured|exclaimed|shouted|added|continued|sighed|laughed|cried|remarked|declared';

function parseDashLine(
  line: string,
  language: 'french' | 'english' | 'unknown'
): { dialogue: string; gender: Gender; confidence: number } {
  const text = line.replace(/^[—–-]+\s*/, '');
  const verbs = language === 'english' ? SPEECH_VERBS_EN : SPEECH_VERBS_FR;
  
  const verbPronounPattern = new RegExp(`(${verbs})-?(?:t-)?(il|elle)?\\b`, 'i');
  const match = text.match(verbPronounPattern);
  
  if (match) {
    const verbStart = match.index!;
    let dialogue = text.substring(0, verbStart).trim().replace(/[,;]?\s*$/, '');
    const attribution = text.substring(verbStart).trim();
    const { gender, confidence } = extractGenderFromAttribution(attribution, language as 'french' | 'english');
    return { dialogue, gender, confidence };
  }
  
  const { gender, confidence } = extractGenderFromAttribution(text, language as 'french' | 'english');
  return { dialogue: text, gender, confidence };
}

function parseFrenchQuotes(
  line: string,
  language: 'french' | 'english' | 'unknown'
): Array<{ text: string; type: 'dialogue' | 'narration'; gender: Gender; confidence: number }> {
  const results: Array<{ text: string; type: 'dialogue' | 'narration'; gender: Gender; confidence: number }> = [];
  
  const pattern = /«\s*([^»]+?)\s*»\s*(.{0,100}?)$/g;
  let match;
  let lastIndex = 0;
  
  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      const before = line.substring(lastIndex, match.index).trim();
      if (before && !/^[:\s]*$/.test(before)) {
        results.push({ text: before, type: 'narration', gender: 'unknown', confidence: 0 });
      }
    }
    
    const dialogueText = match[1].trim();
    const attribution = match[2].trim();
    const { gender, confidence } = extractGenderFromAttribution(attribution, language as 'french' || 'french');
    
    results.push({ text: dialogueText, type: 'dialogue', gender, confidence });
    lastIndex = match.index + match[0].length;
  }
  
  if (lastIndex < line.length) {
    const remaining = line.substring(lastIndex).trim();
    if (remaining) {
      results.push({ text: remaining, type: 'narration', gender: 'unknown', confidence: 0 });
    }
  }
  
  return results;
}

export function parseDialogues(text: string): ParsedContent {
  const segments: DialogueSegment[] = [];
  const language = detectLanguage(text);
  
  const normalized = text
    .replace(/\r\n/g, '\n')
    .replace(/–/g, '—')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  
  const lines = normalized.split('\n');
  
  let lastSpeaker: Gender = 'unknown';
  let lastWasDialogue = false;
  let previousNarration = '';
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    
    // Sound effect
    if (isSoundEffect(trimmed)) {
      const soundText = extractSoundEffect(trimmed);
      if (soundText) {
        segments.push({
          id: generateId(),
          type: 'sound_effect',
          text: soundText,
          gender: 'unknown',
          confidence: 0,
          language,
        });
        lastWasDialogue = false;
        previousNarration = '';
        continue;
      }
    }
    
    // Em-dash dialogue
    if (/^[—–-]/.test(trimmed)) {
      const result = parseDashLine(trimmed, language);
      
      let finalGender = result.gender;
      let finalConfidence = result.confidence;
      
      // Check previous narration for context
      if (finalGender === 'unknown' && previousNarration) {
        const { gender, confidence } = extractGenderFromAttribution(previousNarration, language as 'french' | 'english');
        if (gender !== 'unknown') {
          finalGender = gender;
          finalConfidence = Math.max(confidence * 0.85, 0.6);
        }
      }
      
      // Continue same speaker
      if (finalGender === 'unknown' && lastWasDialogue && lastSpeaker !== 'unknown') {
        finalGender = lastSpeaker;
        finalConfidence = 0.7;
      }
      
      if (finalGender !== 'unknown') lastSpeaker = finalGender;
      lastWasDialogue = true;
      previousNarration = '';
      
      segments.push({
        id: generateId(),
        type: 'dialogue',
        text: result.dialogue,
        gender: finalGender,
        confidence: finalConfidence,
        language,
      });
      continue;
    }
    
    // French guillemets
    if (trimmed.includes('«') && trimmed.includes('»')) {
      const parsed = parseFrenchQuotes(trimmed, language);
      
      for (const p of parsed) {
        if (p.type === 'dialogue') {
          let finalGender = p.gender;
          let finalConfidence = p.confidence;
          
          // Check previous narration
          if (finalGender === 'unknown' && previousNarration) {
            const { gender, confidence } = extractGenderFromAttribution(previousNarration, language as 'french' || 'french');
            if (gender !== 'unknown') {
              finalGender = gender;
              finalConfidence = Math.max(confidence * 0.85, 0.6);
            }
          }
          
          // Continue same speaker
          if (finalGender === 'unknown' && lastWasDialogue && lastSpeaker !== 'unknown') {
            finalGender = lastSpeaker;
            finalConfidence = 0.7;
          }
          
          if (finalGender !== 'unknown') lastSpeaker = finalGender;
          lastWasDialogue = true;
          previousNarration = '';
          
          segments.push({
            id: generateId(),
            type: p.type,
            text: p.text,
            gender: finalGender,
            confidence: finalConfidence,
            language,
          });
        } else {
          lastWasDialogue = false;
          previousNarration = p.text;
          
          segments.push({
            id: generateId(),
            type: p.type,
            text: p.text,
            gender: p.gender,
            confidence: p.confidence,
            language,
          });
        }
      }
      continue;
    }
    
    // Regular narration
    const sentences = trimmed.split(/(?<=[.!?])\s+(?=[A-ZÀÂÄÉÈÊËÏÎÔÖÙÛÜÇ])/);
    for (const s of sentences) {
      if (s.trim()) {
        segments.push({
          id: generateId(),
          type: 'narration',
          text: s.trim(),
          gender: 'unknown',
          confidence: 0,
          language,
        });
        previousNarration = s.trim();
      }
    }
    lastWasDialogue = false;
  }
  
  const totalDialogues = segments.filter(s => s.type === 'dialogue').length;
  const totalNarration = segments.filter(s => s.type === 'narration').length;
  
  return { segments, language, totalDialogues, totalNarration };
}

export function updateSegmentGender(
  segments: DialogueSegment[], 
  segmentId: string, 
  gender: Gender
): DialogueSegment[] {
  return segments.map(segment => 
    segment.id === segmentId 
      ? { ...segment, gender, confidence: 1.0 }
      : segment
  );
}

export function splitTextForTTS(text: string, maxLength: number = 500): string[] {
  if (text.length <= maxLength) return [text];
  
  const chunks: string[] = [];
  const sentences = text.split(/(?<=[.!?])\s+/);
  let currentChunk = '';
  
  for (const sentence of sentences) {
    if (currentChunk.length + sentence.length + 1 <= maxLength) {
      currentChunk += (currentChunk ? ' ' : '') + sentence;
    } else {
      if (currentChunk) chunks.push(currentChunk.trim());
      currentChunk = sentence;
    }
  }
  
  if (currentChunk) chunks.push(currentChunk.trim());
  return chunks;
}
