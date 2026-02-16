'use client';

import React, { useState, useCallback } from 'react';
import { 
  Download, 
  Loader2, 
  CheckCircle2, 
  XCircle,
  Volume2,
  FileAudio,
  Clock,
  HardDrive,
  Settings
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Label } from '@/components/ui/label';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DialogueSegment } from '@/lib/dialogue-parser';
import { VoiceSettings } from '@/lib/voice-types';

interface AudioGeneratorProps {
  segments: DialogueSegment[];
  settings: VoiceSettings;
  onGenerate: (format: 'wav' | 'mp3', bitrate?: string) => Promise<void>;
  isGenerating: boolean;
  progress: {
    current: number;
    total: number;
    status: string;
  };
  result?: {
    filename: string;
    path: string;
    size: number;
    duration: { seconds: number; formatted: string };
    format?: string;
    bitrate?: string;
  } | null;
  error?: string | null;
}

export function AudioGenerator({
  segments,
  settings,
  onGenerate,
  isGenerating,
  progress,
  result,
  error,
}: AudioGeneratorProps) {
  const [outputFormat, setOutputFormat] = useState<'wav' | 'mp3'>('mp3');
  const [bitrate, setBitrate] = useState<'128k' | '192k' | '256k' | '320k'>('192k');

  const progressPercent = progress.total > 0 
    ? Math.round((progress.current / progress.total) * 100) 
    : 0;

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleDownload = useCallback(async () => {
    if (!result) return;
    
    try {
      const link = document.createElement('a');
      link.href = `/api/download-audio?file=${encodeURIComponent(result.filename)}`;
      link.download = result.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (downloadError) {
      console.error('Download error:', downloadError);
    }
  }, [result]);

  const handleGenerate = useCallback(() => {
    onGenerate(outputFormat, bitrate);
  }, [onGenerate, outputFormat, bitrate]);

  const totalWords = segments.reduce(
    (sum, seg) => sum + seg.text.split(/\s+/).filter(w => w.length > 0).length,
    0
  );

  const estimatedDuration = Math.round(totalWords / 150);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <FileAudio className="w-5 h-5" />
            Résumé de la génération
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Segments</p>
              <p className="text-xl font-bold">{segments.length}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Mots</p>
              <p className="text-xl font-bold">{totalWords}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Durée estimée</p>
              <p className="text-xl font-bold">{estimatedDuration} min</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Vitesse</p>
              <p className="text-xl font-bold">{settings.speed.toFixed(1)}x</p>
            </div>
          </div>
          
          <div className="mt-4 pt-4 border-t">
            <p className="text-sm text-muted-foreground mb-2">Voix sélectionnées :</p>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">
                Homme: {settings.maleVoice}
              </Badge>
              <Badge variant="secondary">
                Femme: {settings.femaleVoice}
              </Badge>
              <Badge variant="secondary">
                Narrateur: {settings.narratorVoice}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Paramètres de sortie
          </CardTitle>
          <CardDescription>
            Choisissez le format et la qualité
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Format de sortie</Label>
              <Select
                value={outputFormat}
                onValueChange={(v) => setOutputFormat(v as 'wav' | 'mp3')}
                disabled={isGenerating}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mp3">
                    <div className="flex items-center gap-2">
                      <span>🎵</span>
                      <span>MP3 (recommandé)</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="wav">
                    <div className="flex items-center gap-2">
                      <span>🔊</span>
                      <span>WAV (haute qualité)</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {outputFormat === 'mp3' && (
              <div className="space-y-2">
                <Label>Qualité (bitrate)</Label>
                <Select
                  value={bitrate}
                  onValueChange={(v) => setBitrate(v as typeof bitrate)}
                  disabled={isGenerating}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="128k">128 kbps</SelectItem>
                    <SelectItem value="192k">192 kbps</SelectItem>
                    <SelectItem value="256k">256 kbps</SelectItem>
                    <SelectItem value="320k">320 kbps</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Génération du livre audio</CardTitle>
          <CardDescription>
            Cliquez pour générer votre livre audio
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!isGenerating && !result && !error && (
            <Button 
              onClick={handleGenerate}
              size="lg"
              className="w-full sm:w-auto"
            >
              <Volume2 className="w-5 h-5 mr-2" />
              Générer le livre audio ({outputFormat.toUpperCase()})
            </Button>
          )}

          {isGenerating && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                <span className="text-sm">{progress.status}</span>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Progression</span>
                  <span>{progress.current} / {progress.total}</span>
                </div>
                <Progress value={progressPercent} className="h-2" />
              </div>
              
              <Alert>
                <AlertDescription>
                  Veuillez patienter pendant la génération...
                </AlertDescription>
              </Alert>
            </div>
          )}

          {error && (
            <Alert variant="destructive">
              <XCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {result && (
            <div className="space-y-6">
              <Alert className="border-green-200 bg-green-50 text-green-800">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertDescription>
                  Le livre audio a été généré avec succès !
                </AlertDescription>
              </Alert>
              
              <div className="grid sm:grid-cols-3 gap-4">
                <Card className="bg-muted/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <Clock className="w-5 h-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-muted-foreground">Durée</p>
                        <p className="font-bold">{result.duration.formatted}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="bg-muted/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <HardDrive className="w-5 h-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-muted-foreground">Taille</p>
                        <p className="font-bold">{formatFileSize(result.size)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="bg-muted/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <FileAudio className="w-5 h-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-muted-foreground">Format</p>
                        <p className="font-bold uppercase">{result.format || 'wav'}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              <Button 
                onClick={handleDownload}
                size="lg"
                className="w-full"
              >
                <Download className="w-5 h-5 mr-2" />
                Télécharger le fichier {result.format?.toUpperCase() || 'WAV'}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
