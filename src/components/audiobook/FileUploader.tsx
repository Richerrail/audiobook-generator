'use client';

import React, { useCallback, useState } from 'react';
import { Upload, FileText, File, X, AlertCircle, Type, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

interface FileUploaderProps {
  onFileUpload: (file: File) => void;
  onTextUpload?: (text: string, fileName: string) => void;
  isLoading: boolean;
  error?: string | null;
}

const SAMPLE_TEXTS = {
  french: {
    name: 'Exemple Français',
    text: `Le Petit Prince

Chapitre 1

« Dessine-moi un mouton ! » dit le petit prince.

« Comment ? » demanda le pilote, surpris.

« Dessine-moi un mouton », répéta-t-elle avec insistance.

« Mais je ne sais pas dessiner », répondit-il timidement.

« Ce n'est pas grave, dit-elle en souriant. Essaie quand même. »
`,
  },
  english: {
    name: 'English Example',
    text: `Pride and Prejudice

Chapter 1

"My dear Mr. Bennet," said his lady to him one day, "have you heard that Netherfield Park is let at last?"

Mr. Bennet replied that he had not.

"Do you not want to know who has taken it?" cried his wife impatiently.
`,
  },
};

export function FileUploader({ onFileUpload, onTextUpload, isLoading, error }: FileUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState('');

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const validateFile = (file: File): boolean => {
    const allowedTypes = ['text/plain', 'application/pdf'];
    const fileName = file.name.toLowerCase();
    
    return allowedTypes.includes(file.type) || 
           fileName.endsWith('.txt') || 
           fileName.endsWith('.pdf');
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      if (validateFile(file)) {
        setSelectedFile(file);
      }
    }
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (validateFile(file)) {
        setSelectedFile(file);
      }
    }
  }, []);

  const handleUpload = useCallback(() => {
    if (selectedFile) {
      onFileUpload(selectedFile);
    }
  }, [selectedFile, onFileUpload]);

  const handleTextSubmit = useCallback(() => {
    if (pastedText.trim() && onTextUpload) {
      onTextUpload(pastedText.trim(), 'texte_colle.txt');
    }
  }, [pastedText, onTextUpload]);

  const handleSampleText = useCallback((key: keyof typeof SAMPLE_TEXTS) => {
    setPastedText(SAMPLE_TEXTS[key].text);
  }, []);

  const handleClear = useCallback(() => {
    setSelectedFile(null);
  }, []);

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-4">
      <Tabs defaultValue="file" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="file" className="gap-2">
            <Upload className="w-4 h-4" />
            Fichier
          </TabsTrigger>
          <TabsTrigger value="text" className="gap-2">
            <Type className="w-4 h-4" />
            Texte
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="file" className="space-y-4 mt-4">
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`
              relative border-2 border-dashed rounded-xl p-8 transition-all duration-200 cursor-pointer
              ${isDragging 
                ? 'border-primary bg-primary/5 scale-[1.02]' 
                : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30'
              }
            `}
          >
            <input
              type="file"
              accept=".txt,.pdf"
              onChange={handleFileSelect}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              disabled={isLoading}
            />
            
            <div className="flex flex-col items-center justify-center text-center space-y-4">
              <div className={`
                p-4 rounded-full transition-colors
                ${isDragging ? 'bg-primary/20' : 'bg-muted'}
              `}>
                <Upload className={`w-8 h-8 ${isDragging ? 'text-primary' : 'text-muted-foreground'}`} />
              </div>
              
              <div>
                <p className="text-lg font-medium">
                  Glissez-déposez votre fichier ici
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  ou cliquez pour sélectionner
                </p>
              </div>
              
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <FileText className="w-4 h-4" />
                <span>Fichiers supportés : .txt, .pdf</span>
              </div>
            </div>
          </div>

          {selectedFile && (
            <Card className="overflow-hidden">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <File className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{selectedFile.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(selectedFile.size)}
                      </p>
                    </div>
                  </div>
                  
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleClear}
                    disabled={isLoading}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                
                <div className="mt-4 flex justify-end gap-2">
                  <Button
                    onClick={handleUpload}
                    disabled={isLoading}
                    className="min-w-[120px]"
                  >
                    {isLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                        Traitement...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 mr-2" />
                        Analyser
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
        
        <TabsContent value="text" className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label className="text-sm text-muted-foreground">Exemples de test :</Label>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSampleText('french')}
                disabled={isLoading}
                className="gap-2"
              >
                <span>🇫🇷</span>
                {SAMPLE_TEXTS.french.name}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSampleText('english')}
                disabled={isLoading}
                className="gap-2"
              >
                <span>🇬🇧</span>
                {SAMPLE_TEXTS.english.name}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="pasted-text">Collez ou saisissez votre texte ici :</Label>
            <Textarea
              id="pasted-text"
              placeholder="Collez votre texte ici..."
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              disabled={isLoading}
              className="min-h-[300px] font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">
              {pastedText.split(/\s+/).filter(w => w.length > 0).length} mots
            </p>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setPastedText('')}
              disabled={isLoading || !pastedText.trim()}
            >
              Effacer
            </Button>
            <Button
              onClick={handleTextSubmit}
              disabled={isLoading || !pastedText.trim()}
              className="min-w-[120px]"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                  Traitement...
                </>
              ) : (
                <>
                  <BookOpen className="w-4 h-4 mr-2" />
                  Analyser
                </>
              )}
            </Button>
          </div>
        </TabsContent>
      </Tabs>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
