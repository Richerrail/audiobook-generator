export type VoiceId = 'tongtong' | 'chuichui' | 'xiaochen' | 'jam' | 'kazi' | 'douji' | 'luodo';

export interface VoiceOption {
  id: VoiceId;
  name: string;
  gender: 'male' | 'female';
  language: 'french' | 'english' | 'both';
  description: string;
}

export const VOICE_OPTIONS: VoiceOption[] = [
  { id: 'tongtong', name: 'Tongtong', gender: 'female', language: 'both', description: 'Voix féminine douce' },
  { id: 'chuichui', name: 'Chuichui', gender: 'female', language: 'both', description: 'Voix féminine claire' },
  { id: 'xiaochen', name: 'Xiaochen', gender: 'female', language: 'both', description: 'Voix féminine élégante' },
  { id: 'jam', name: 'Jam', gender: 'male', language: 'both', description: 'Voix masculine profonde' },
  { id: 'kazi', name: 'Kazi', gender: 'male', language: 'both', description: 'Voix masculine chaleureuse' },
  { id: 'douji', name: 'Douji', gender: 'male', language: 'both', description: 'Voix masculine grave' },
  { id: 'luodo', name: 'Luodo', gender: 'male', language: 'both', description: 'Voix masculine posée' },
];

export const VOICE_MAP: Record<string, Record<string, VoiceId[]>> = {
  french: {
    male: ['jam', 'kazi', 'douji', 'luodo'],
    female: ['tongtong', 'chuichui', 'xiaochen'],
    narrator: ['jam', 'kazi'],
  },
  english: {
    male: ['jam', 'kazi', 'douji', 'luodo'],
    female: ['tongtong', 'chuichui', 'xiaochen'],
    narrator: ['jam', 'kazi'],
  },
};

export interface VoiceSettings {
  maleVoice: VoiceId;
  femaleVoice: VoiceId;
  narratorVoice: VoiceId;
  speed: number;
  language: 'french' | 'english' | 'unknown'; // ← 'unknown' ajouté
}

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  maleVoice: 'jam',
  femaleVoice: 'tongtong',
  narratorVoice: 'jam',
  speed: 1.0,
  language: 'french',
};