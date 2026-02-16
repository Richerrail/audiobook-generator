'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Volume2, Play, User, Users, BookOpen } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { VoiceSettings, VoiceId, VOICE_OPTIONS } from '@/lib/voice-types';

interface VoiceSelectorProps {
  settings: VoiceSettings;
  onSettingsChange: (settings: VoiceSettings) => void;
  // ✅ langue ajoutée à la signature
  onPreview: (voice: VoiceId, text: string, language: 'french' | 'english') => void;
  isPreviewLoading: boolean;
}

const PREVIEW_TEXTS = {
  male: "Bonjour, je suis ravi de vous rencontrer aujourd'hui.",
  female: "Bonjour, je suis ravie de vous rencontrer aujourd'hui.",
  narrator: "Il était une fois, dans un royaume lointain...", // ✅ encodage corrigé
};

export function VoiceSelector({
  settings,
  onSettingsChange,
  onPreview,
  isPreviewLoading,
}: VoiceSelectorProps) {
  const [previewingVoice, setPreviewingVoice] = useState<VoiceId | null>(null);

  // ✅ Sync previewingVoice avec isPreviewLoading plutôt qu'un timeout arbitraire
  useEffect(() => {
    if (!isPreviewLoading) {
      setPreviewingVoice(null);
    }
  }, [isPreviewLoading]);

  const handleVoiceChange = useCallback(
    (type: 'maleVoice' | 'femaleVoice' | 'narratorVoice', voice: string) => {
      onSettingsChange({ ...settings, [type]: voice as VoiceId });
    },
    [settings, onSettingsChange]
  );

  const handleSpeedChange = useCallback(
    (value: number[]) => {
      onSettingsChange({ ...settings, speed: value[0] });
    },
    [settings, onSettingsChange]
  );

  const handleLanguageChange = useCallback(
    (language: string) => {
      onSettingsChange({ ...settings, language: language as 'french' | 'english' });
    },
    [settings, onSettingsChange]
  );

  const handlePreview = useCallback(
    (voice: VoiceId, type: 'male' | 'female' | 'narrator') => {
      if (isPreviewLoading) return;
      setPreviewingVoice(voice);
      const text = PREVIEW_TEXTS[type];
      const lang = settings.language === 'unknown' ? 'french' : settings.language;
      // ✅ langue transmise au handler parent
      onPreview(voice, text, lang);
    },
    [onPreview, settings.language, isPreviewLoading]
  );

  const getVoiceName = (voiceId: VoiceId) =>
    VOICE_OPTIONS.find(v => v.id === voiceId)?.name ?? voiceId;

  const maleVoices = VOICE_OPTIONS.filter(v => v.gender === 'male');
  const femaleVoices = VOICE_OPTIONS.filter(v => v.gender === 'female');

  // ✅ Helper pour éviter la confusion spinner multi-sections
  const isVoicePreviewing = (voice: VoiceId) =>
    previewingVoice === voice && isPreviewLoading;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Volume2 className="w-5 h-5" />
            Langue du livre audio
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <Label className="min-w-[100px]">Langue :</Label>
            <Select value={settings.language} onValueChange={handleLanguageChange}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {/* ✅ emojis encodés correctement */}
                <SelectItem value="french">🇫🇷 Français</SelectItem>
                <SelectItem value="english">🇬🇧 English</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-3 gap-4">
        {/* Voix masculine */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <User className="w-4 h-4 text-blue-500" />
                Voix masculine
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handlePreview(settings.maleVoice, 'male')}
                disabled={isPreviewLoading}
              >
                {isVoicePreviewing(settings.maleVoice) ? (
                  <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
              </Button>
            </div>
            <CardDescription>Pour les dialogues masculins</CardDescription>
          </CardHeader>
          <CardContent>
            <Select
              value={settings.maleVoice}
              onValueChange={(v) => handleVoiceChange('maleVoice', v)}
            >
              <SelectTrigger>
                <SelectValue>{getVoiceName(settings.maleVoice)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {maleVoices.map((voice) => (
                  <SelectItem key={voice.id} value={voice.id}>
                    <div className="flex flex-col">
                      <span>{voice.name}</span>
                      <span className="text-xs text-muted-foreground">{voice.description}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Voix féminine */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="w-4 h-4 text-pink-500" />
                Voix féminine {/* ✅ encodage corrigé */}
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handlePreview(settings.femaleVoice, 'female')}
                disabled={isPreviewLoading}
              >
                {isVoicePreviewing(settings.femaleVoice) ? (
                  <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
              </Button>
            </div>
            <CardDescription>Pour les dialogues féminins</CardDescription> {/* ✅ */}
          </CardHeader>
          <CardContent>
            <Select
              value={settings.femaleVoice}
              onValueChange={(v) => handleVoiceChange('femaleVoice', v)}
            >
              <SelectTrigger>
                <SelectValue>{getVoiceName(settings.femaleVoice)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {femaleVoices.map((voice) => (
                  <SelectItem key={voice.id} value={voice.id}>
                    <div className="flex flex-col">
                      <span>{voice.name}</span>
                      <span className="text-xs text-muted-foreground">{voice.description}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Narrateur */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-purple-500" />
                Voix du narrateur
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handlePreview(settings.narratorVoice, 'narrator')}
                disabled={isPreviewLoading}
              >
                {isVoicePreviewing(settings.narratorVoice) ? (
                  <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
              </Button>
            </div>
            <CardDescription>Pour la narration</CardDescription>
          </CardHeader>
          <CardContent>
            <Select
              value={settings.narratorVoice}
              onValueChange={(v) => handleVoiceChange('narratorVoice', v)}
            >
              <SelectTrigger>
                <SelectValue>{getVoiceName(settings.narratorVoice)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {VOICE_OPTIONS.map((voice) => (
                  <SelectItem key={voice.id} value={voice.id}>
                    <div className="flex flex-col">
                      <span>{voice.name}</span>
                      <span className="text-xs text-muted-foreground">{voice.description}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Vitesse de lecture</CardTitle>
          <CardDescription>Ajustez la vitesse de narration</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Lent</span>
              <span className="text-2xl font-bold">{settings.speed.toFixed(1)}x</span>
              <span className="text-sm text-muted-foreground">Rapide</span>
            </div>
            <Slider
              value={[settings.speed]}
              onValueChange={handleSpeedChange}
              min={0.5}
              max={2.0}
              step={0.1}
              className="w-full"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}