'use client';

import React, { useState, useCallback } from 'react';
import { 
  Upload, 
  MessageSquare, 
  Volume2, 
  Download,
  ChevronRight,
  ChevronLeft,
  BookOpen,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';

import { FileUploader } from '@/components/audiobook/FileUploader';
import { DialogueEditor } from '@/components/audiobook/DialogueEditor';
import { VoiceSelector } from '@/components/audiobook/VoiceSelector';
import { AudioGenerator } from '@/components/audiobook/AudioGenerator';
import { ProgressBar } from '@/components/audiobook/ProgressBar';

import { DialogueSegment, ParsedContent } from '@/lib/dialogue-parser';
import { VoiceSettings, DEFAULT_VOICE_SETTINGS, VoiceId } from '@/lib/voice-types';
import { Gender } from '@/lib/gender-detector';

const STEPS = [
  { id: 1, title: 'Import', description: 'Charger votre fichier' },
  { id: 2, title: 'Dialogues', description: 'Analyser et modifier' },
  { id: 3, title: 'Voix', description: 'Sélectionner les voix' },
  { id: 4, title: 'Génération', description: 'Créer le livre audio' },
];

interface AppState {
  uploadedText: string | null;
  fileName: string | null;
  wordCount: number;
  parsedContent: ParsedContent | null;
  segments: DialogueSegment[];
  stats: {
    totalSegments: number;
    dialoguesByGender: { male: number; female: number; unknown: number };
    totalWords: number;
  };
  voiceSettings: VoiceSettings;
  isGenerating: boolean;
  generationProgress: {
    current: number;
    total: number;
    status: string;
  };
  generationResult: {
    filename: string;
    path: string;
    size: number;
    duration: { seconds: number; formatted: string };
  } | null;
  generationError: string | null;
}

export default function AudiobookGenerator() {
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  
  const [state, setState] = useState<AppState>({
    uploadedText: null,
    fileName: null,
    wordCount: 0,
    parsedContent: null,
    segments: [],
    stats: {
      totalSegments: 0,
      dialoguesByGender: { male: 0, female: 0, unknown: 0 },
      totalWords: 0,
    },
    voiceSettings: DEFAULT_VOICE_SETTINGS,
    isGenerating: false,
    generationProgress: { current: 0, total: 0, status: '' },
    generationResult: null,
    generationError: null,
  });

  const handleFileUpload = useCallback(async (file: File) => {
    setIsUploading(true);
    setUploadError(null);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Erreur lors du chargement du fichier');
      }
      
      setState(prev => ({
        ...prev,
        uploadedText: data.text,
        fileName: data.fileName,
        wordCount: data.wordCount,
      }));
      
      setCompletedSteps(prev => [...prev.filter(s => s !== 1), 1]);
      setCurrentStep(2);
      
      await parseDialogues(data.text);
      
    } catch (error) {
      console.error('Upload error:', error);
      setUploadError(error instanceof Error ? error.message : 'Erreur inconnue');
    } finally {
      setIsUploading(false);
    }
  }, []);

  const handleTextUpload = useCallback(async (text: string, fileName: string) => {
    setIsUploading(true);
    setUploadError(null);
    
    try {
      const wordCount = text.split(/\s+/).filter(w => w.length > 0).length;
      
      setState(prev => ({
        ...prev,
        uploadedText: text,
        fileName: fileName,
        wordCount: wordCount,
      }));
      
      setCompletedSteps(prev => [...prev.filter(s => s !== 1), 1]);
      setCurrentStep(2);
      
      await parseDialogues(text);
      
    } catch (error) {
      console.error('Text upload error:', error);
      setUploadError(error instanceof Error ? error.message : 'Erreur inconnue');
    } finally {
      setIsUploading(false);
    }
  }, []);

  const parseDialogues = useCallback(async (text: string) => {
    setIsParsing(true);
    
    try {
      const response = await fetch('/api/parse-dialogues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Erreur lors de l\'analyse des dialogues');
      }
      
      setState(prev => ({
        ...prev,
        parsedContent: data.parsedContent,
        segments: data.parsedContent.segments,
        stats: data.stats,
      }));
      
      setCompletedSteps(prev => [...prev.filter(s => s !== 2), 2]);
      
    } catch (error) {
      console.error('Parse error:', error);
    } finally {
      setIsParsing(false);
    }
  }, []);

  const handleGenderChange = useCallback((segmentId: string, gender: Gender) => {
    setState(prev => ({
      ...prev,
      segments: prev.segments.map(seg =>
        seg.id === segmentId ? { ...seg, gender, confidence: 1.0 } : seg
      ),
    }));
  }, []);

  const handleVoiceSettingsChange = useCallback((settings: VoiceSettings) => {
    setState(prev => ({
      ...prev,
      voiceSettings: settings,
    }));
  }, []);

  const handleVoicePreview = useCallback(async (voice: VoiceId, text: string) => {
    setIsPreviewLoading(true);
    
    try {
      const response = await fetch('/api/generate-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          segments: [{
            id: 'preview',
            type: 'dialogue',
            text: text.substring(0, 200),
            gender: 'unknown',
            confidence: 0,
            language: state.voiceSettings.language,
          }],
          settings: {
            ...state.voiceSettings,
            narratorVoice: voice,
          },
        }),
      });
      
      const data = await response.json();
      
      if (data.success && data.audioChunks?.[0]?.audioBase64) {
        const binaryString = atob(data.audioChunks[0].audioBase64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: 'audio/wav' });
        const url = URL.createObjectURL(blob);
        
        const audio = new Audio(url);

        await new Promise<void>((resolve) => {
          audio.onended = () => {
            URL.revokeObjectURL(url);
            resolve();
          };
          audio.onerror = () => {
            URL.revokeObjectURL(url);
            resolve();
          };
          audio.play().catch(resolve);
        });
        
      }
    } catch (error) {
      console.error('Preview error:', error);
    } finally {
      setIsPreviewLoading(false);
    }
  }, [state.voiceSettings.language]);

  const handleGenerate = useCallback(async (format: 'wav' | 'mp3' = 'mp3', bitrate: string = '192k') => {
    setState(prev => ({
      ...prev,
      isGenerating: true,
      generationProgress: { current: 0, total: prev.segments.length, status: 'Initialisation...' },
      generationResult: null,
      generationError: null,
    }));
    
    try {
      setState(prev => ({
        ...prev,
        generationProgress: { ...prev.generationProgress, status: 'Génération audio...' },
      }));
      
      const audioResponse = await fetch('/api/generate-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          segments: state.segments,
          settings: state.voiceSettings,
        }),
      });
      
      const audioData = await audioResponse.json();
      
      if (!audioData.success) {
        throw new Error(audioData.error || 'Erreur lors de la génération audio');
      }
      
      setState(prev => ({
        ...prev,
        generationProgress: { 
          ...prev.generationProgress, 
          current: prev.segments.length,
          status: `Assemblage du fichier ${format.toUpperCase()}...` 
        },
      }));
      
      const assembleResponse = await fetch('/api/assemble-audiobook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioChunks: audioData.audioChunks,
          format: format,
          bitrate: bitrate,
        }),
      });
      
      const assembleData = await assembleResponse.json();
      
      if (!assembleData.success) {
        throw new Error(assembleData.error || 'Erreur lors de l\'assemblage');
      }
      
      setState(prev => ({
        ...prev,
        isGenerating: false,
        generationResult: assembleData,
        generationProgress: { 
          ...prev.generationProgress, 
          status: 'Terminé !' 
        },
      }));
      
      setCompletedSteps(prev => [...prev.filter(s => s !== 4), 4]);
      
    } catch (error) {
      console.error('Generation error:', error);
      setState(prev => ({
        ...prev,
        isGenerating: false,
        generationError: error instanceof Error ? error.message : 'Erreur inconnue',
      }));
    }
  }, [state.segments, state.voiceSettings]);

  const goToNextStep = useCallback(() => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  }, [currentStep]);

  const goToPrevStep = useCallback(() => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  }, [currentStep]);

  const canProceed = useCallback(() => {
    switch (currentStep) {
      case 1:
        return state.uploadedText !== null;
      case 2:
        return state.segments.length > 0;
      case 3:
        return true;
      case 4:
        return state.generationResult !== null;
      default:
        return false;
    }
  }, [currentStep, state.uploadedText, state.segments.length, state.generationResult]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
      <header className="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <BookOpen className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Générateur de Livre Audio</h1>
              <p className="text-sm text-muted-foreground">
                Convertissez vos textes en livres audio professionnels
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <ProgressBar 
            steps={STEPS} 
            currentStep={currentStep} 
            completedSteps={completedSteps}
          />
        </div>

        <div className="max-w-4xl mx-auto">
          {currentStep === 1 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="w-5 h-5" />
                  Étape 1 : Importer votre fichier
                </CardTitle>
                <CardDescription>
                  Téléchargez un fichier .txt/.pdf ou collez votre texte directement
                </CardDescription>
              </CardHeader>
              <CardContent>
                <FileUploader 
                  onFileUpload={handleFileUpload}
                  onTextUpload={handleTextUpload}
                  isLoading={isUploading || isParsing}
                  error={uploadError}
                />
              </CardContent>
            </Card>
          )}

          {currentStep === 2 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5" />
                  Étape 2 : Analyser les dialogues
                </CardTitle>
                <CardDescription>
                  Vérifiez et modifiez la détection des personnages
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isParsing ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
                      <p>Analyse des dialogues en cours...</p>
                    </div>
                  </div>
                ) : state.segments.length > 0 ? (
                  <DialogueEditor 
                    segments={state.segments}
                    onGenderChange={handleGenderChange}
                    stats={state.stats}
                  />
                ) : (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Aucun dialogue détecté. Vérifiez votre fichier.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          )}

          {currentStep === 3 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Volume2 className="w-5 h-5" />
                  Étape 3 : Sélectionner les voix
                </CardTitle>
                <CardDescription>
                  Choisissez les voix pour chaque type de personnage
                </CardDescription>
              </CardHeader>
              <CardContent>
                <VoiceSelector 
                  settings={state.voiceSettings}
                  onSettingsChange={handleVoiceSettingsChange}
                  onPreview={handleVoicePreview}
                  isPreviewLoading={isPreviewLoading}
                />
              </CardContent>
            </Card>
          )}

          {currentStep === 4 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Download className="w-5 h-5" />
                  Étape 4 : Générer et télécharger
                </CardTitle>
                <CardDescription>
                  Créez votre livre audio et téléchargez-le
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AudioGenerator 
                  segments={state.segments}
                  settings={state.voiceSettings}
                  onGenerate={handleGenerate}
                  isGenerating={state.isGenerating}
                  progress={state.generationProgress}
                  result={state.generationResult}
                  error={state.generationError}
                />
              </CardContent>
            </Card>
          )}

          <div className="flex justify-between mt-6">
            <Button
              variant="outline"
              onClick={goToPrevStep}
              disabled={currentStep === 1 || isUploading || isParsing || state.isGenerating}
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Précédent
            </Button>
            
            {currentStep < 4 ? (
              <Button
                onClick={goToNextStep}
                disabled={!canProceed() || isUploading || isParsing}
              >
                Suivant
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            ) : state.generationResult ? (
              <Button onClick={() => {
                setState({
                  uploadedText: null,
                  fileName: null,
                  wordCount: 0,
                  parsedContent: null,
                  segments: [],
                  stats: {
                    totalSegments: 0,
                    dialoguesByGender: { male: 0, female: 0, unknown: 0 },
                    totalWords: 0,
                  },
                  voiceSettings: DEFAULT_VOICE_SETTINGS,
                  isGenerating: false,
                  generationProgress: { current: 0, total: 0, status: '' },
                  generationResult: null,
                  generationError: null,
                });
                setCompletedSteps([]);
                setCurrentStep(1);
              }}>
                Nouveau projet
              </Button>
            ) : null}
          </div>
        </div>
      </main>

      <footer className="border-t mt-auto py-6">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          Générateur de Livre Audio - Propulsé par l&apos;IA
        </div>
      </footer>
    </div>
  );
}
