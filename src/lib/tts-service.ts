// TTS Service using Edge TTS (Microsoft Edge's free TTS)
// Requires: npm install edge-tts

import { exec } from 'child_process';
import { promisify } from 'util';
import { readFile, writeFile, unlink } from 'fs/promises';
import { existsSync, mkdirSync } from 'fs';
import path from 'path';

const execAsync = promisify(exec);

import { 
  VoiceId, 
  VoiceOption, 
  VOICE_OPTIONS, 
  VOICE_MAP, 
  VoiceSettings 
} from './voice-types';
import { Gender } from './gender-detector';

export interface TTSOptions {
  voice: VoiceId;
  speed: number;
}

export interface TTSResult {
  audioBuffer: Buffer;
  voice: VoiceId;
  text: string;
}

// Edge TTS voices mapping
export type EdgeVoiceId = 
  | 'fr-FR-DeniseNeural'
  | 'fr-FR-ClaireNeural'
  | 'fr-FR-EloiseNeural'
  | 'fr-FR-HenriNeural'
  | 'fr-FR-JeanNeural'
  | 'fr-FR-PaulNeural'
  | 'fr-FR-BertiNeural'   // ← ajouté pour luodo
  // English voices
  | 'en-US-JennyNeural'       // Female
  | 'en-US-AnaNeural'         // Female
  | 'en-US-AriaNeural'        // Female
  | 'en-US-GuyNeural'         // Male
  | 'en-US-ChristopherNeural' // Male
  | 'en-US-EricNeural'        // Male
  | 'en-GB-SoniaNeural'       // Female
  | 'en-GB-MiaNeural'         // Female
  | 'en-GB-RyanNeural';       // Male

// Map internal voice IDs to Edge TTS voices
const VOICE_CONFIG: Record<string, { voice: EdgeVoiceId; pitch?: string }> = {
  'jam':      { voice: 'fr-FR-HenriNeural' },
  'luodo':    { voice: 'fr-FR-HenriNeural', pitch: '-15Hz' },
  'kazi':     { voice: 'fr-FR-HenriNeural', pitch: '+20Hz' },
  'douji':    { voice: 'fr-FR-HenriNeural', pitch: '-10Hz' },
  'tongtong': { voice: 'fr-FR-DeniseNeural' },
  'chuichui': { voice: 'fr-FR-DeniseNeural', pitch: '+25Hz' },
  'xiaochen': { voice: 'fr-FR-DeniseNeural', pitch: '+10Hz' },
};

// English voice mapping
const ENGLISH_VOICE_TO_EDGE: Record<string, EdgeVoiceId> = {
  // English Female
  'tongtong': 'en-US-JennyNeural',
  'chuichui': 'en-US-AnaNeural',
  'xiaochen': 'en-US-AriaNeural',
  // English Male
  'jam': 'en-US-GuyNeural',
  'kazi': 'en-US-ChristopherNeural',
  'douji': 'en-US-EricNeural',
  'luodo': 'en-GB-RyanNeural',
};

const TEMP_DIR = './temp';
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

function ensureTempDir(): void {
  if (!existsSync(TEMP_DIR)) {
    mkdirSync(TEMP_DIR, { recursive: true });
  }
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function getVoiceConfig(voice: VoiceId, language: 'french' | 'english'): { voice: EdgeVoiceId; pitch?: string } {
  if (language === 'english') {
    const englishVoice = ENGLISH_VOICE_TO_EDGE[voice] || 'en-US-JennyNeural';
    return { voice: englishVoice };
  }
  return VOICE_CONFIG[voice] || { voice: 'fr-FR-DeniseNeural' };
}

export function getDefaultVoice(gender: Gender, language: 'french' | 'english' | 'unknown'): VoiceId {
  const lang = language === 'unknown' ? 'french' : language;
  const genderKey = gender === 'unknown' ? 'narrator' : gender;
  const voices = VOICE_MAP[lang]?.[genderKey] || VOICE_MAP.french.narrator;
  return voices[0];
}

export function getVoicesForGender(gender: Gender, language: 'french' | 'english' | 'unknown'): VoiceOption[] {
  const lang = language === 'unknown' ? 'french' : language;
  const genderKey = gender === 'unknown' ? 'narrator' : gender;
  const voiceIds = VOICE_MAP[lang]?.[genderKey] || VOICE_MAP.french.narrator;
  
  return VOICE_OPTIONS.filter(v => voiceIds.includes(v.id));
}

export async function generateTTS(
  text: string, 
  options: TTSOptions,
  language: 'french' | 'english' = 'french'
): Promise<TTSResult> {
  if (!text || text.trim().length === 0) {
    throw new Error('Text is required for TTS');
  }

  ensureTempDir();

  const clampedText = text.length > 1000 ? text.substring(0, 1000) : text;
  // Edge TTS uses rate as a percentage: -50% to +100%
  // Our speed is 0.5 to 2.0, so convert: speed 1.0 = 0%, 0.5 = -50%, 2.0 = +100%
  const ratePercent = Math.round((options.speed - 1.0) * 100);
  const rateStr = ratePercent >= 0 ? `+${ratePercent}%` : `${ratePercent}%`;
  
  const voiceConfig = getVoiceConfig(options.voice as VoiceId, language);
  const tempFile = path.join(TEMP_DIR, `tts_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.mp3`);

  let lastError: Error | null = null;
  
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      // Escape text for command line
      const escapedText = clampedText
        .replace(/"/g, '\\"')
        .replace(/'/g, "\\'")
        .replace(/\n/g, ' ')
        .replace(/\r/g, '');
      
      // Use edge-tts CLI
      const pitchStr = voiceConfig.pitch ? ` --pitch="${voiceConfig.pitch}"` : '';
      const command = `edge-tts --voice "${voiceConfig.voice}" --text "${escapedText}"${rateStr ? ` --rate="${rateStr}"` : ''}${pitchStr} --write-media "${tempFile}"`;
      
      await execAsync(command, { timeout: 30000 });
      
      if (!existsSync(tempFile)) {
        throw new Error('Audio file was not created');
      }
      
      const audioBuffer = await readFile(tempFile);
      
      // Clean up temp file
      try {
        await unlink(tempFile);
      } catch {
        // Ignore cleanup errors
      }
      
      if (!audioBuffer || audioBuffer.length === 0) {
        throw new Error('Empty audio buffer received');
      }

      return {
        audioBuffer,
        voice: options.voice,
        text: clampedText,
      };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Unknown TTS error');
      console.error(`TTS generation error (attempt ${attempt}/${MAX_RETRIES}):`, lastError.message);
      
      // Clean up temp file on error
      try {
        if (existsSync(tempFile)) {
          await unlink(tempFile);
        }
      } catch {
        // Ignore cleanup errors
      }
      
      if (attempt < MAX_RETRIES) {
        await delay(RETRY_DELAY_MS * attempt);
      }
    }
  }
  
  throw new Error(`TTS generation failed after ${MAX_RETRIES} attempts: ${lastError?.message || 'Unknown error'}`);
}

export async function generateTTSBatch(
  chunks: string[],
  options: TTSOptions,
  language: 'french' | 'english' = 'french',
  onProgress?: (current: number, total: number) => void
): Promise<TTSResult[]> {
  const results: TTSResult[] = [];
  
  for (let i = 0; i < chunks.length; i++) {
    const result = await generateTTS(chunks[i], options, language);
    results.push(result);
    
    if (onProgress) {
      onProgress(i + 1, chunks.length);
    }
  }
  
  return results;
}

export function validateTextForTTS(text: string): { valid: boolean; error?: string } {
  if (!text || text.trim().length === 0) {
    return { valid: false, error: 'Le texte est vide' };
  }
  
  if (text.length > 10000) {
    return { valid: false, error: 'Le texte est trop long (max 10000 caractères par segment)' };
  }
  
  const words = text.split(/\s+/).filter(w => w.length > 0);
  if (words.length < 1) {
    return { valid: false, error: 'Le texte ne contient pas assez de contenu' };
  }
  
  return { valid: true };
}

export { getVoiceConfig };
export type { VoiceId, VoiceOption, VoiceSettings } from './voice-types';
export { VOICE_OPTIONS, VOICE_MAP, DEFAULT_VOICE_SETTINGS } from './voice-types';
