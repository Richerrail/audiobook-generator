'use client';

import React, { useCallback, useMemo } from 'react';
import { 
  MessageSquare, 
  BookOpen, 
  VolumeX, 
  User, 
  Users,
  Edit2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DialogueSegment } from '@/lib/dialogue-parser';
import { Gender, getGenderColor, getGenderLabel } from '@/lib/gender-detector';

interface DialogueEditorProps {
  segments: DialogueSegment[];
  onGenderChange: (segmentId: string, gender: Gender) => void;
  stats: {
    totalSegments: number;
    dialoguesByGender: { male: number; female: number; unknown: number };
    totalWords: number;
  };
}

export function DialogueEditor({ segments, onGenderChange, stats }: DialogueEditorProps) {
  const handleGenderSelect = useCallback((segmentId: string, gender: string) => {
    onGenderChange(segmentId, gender as Gender);
  }, [onGenderChange]);

  const displaySegments = useMemo(() => {
    return segments.map(segment => ({
      ...segment,
      displayText: segment.text.length > 200 
        ? segment.text.substring(0, 200) + '...'
        : segment.text,
    }));
  }, [segments]);

  const getSegmentIcon = (type: string) => {
    switch (type) {
      case 'dialogue':
        return <MessageSquare className="w-4 h-4" />;
      case 'narration':
        return <BookOpen className="w-4 h-4" />;
      case 'sound_effect':
        return <VolumeX className="w-4 h-4" />;
      default:
        return <BookOpen className="w-4 h-4" />;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'dialogue':
        return 'Dialogue';
      case 'narration':
        return 'Narration';
      case 'sound_effect':
        return 'Effet sonore';
      default:
        return type;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'dialogue':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'narration':
        return 'bg-gray-100 text-gray-800 border-gray-300';
      case 'sound_effect':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-primary">{stats.totalSegments}</div>
            <div className="text-sm text-muted-foreground">Segments</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center gap-2">
              <User className="w-5 h-5 text-blue-500" />
              <span className="text-2xl font-bold">{stats.dialoguesByGender.male}</span>
            </div>
            <div className="text-sm text-muted-foreground">Hommes</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center gap-2">
              <Users className="w-5 h-5 text-pink-500" />
              <span className="text-2xl font-bold">{stats.dialoguesByGender.female}</span>
            </div>
            <div className="text-sm text-muted-foreground">Femmes</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold">{stats.totalWords}</div>
            <div className="text-sm text-muted-foreground">Mots</div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        <Badge variant="outline" className="gap-1">
          <MessageSquare className="w-3 h-3" />
          Dialogue
        </Badge>
        <Badge variant="outline" className="gap-1">
          <BookOpen className="w-3 h-3" />
          Narration
        </Badge>
        <Badge variant="outline" className="gap-1">
          <VolumeX className="w-3 h-3" />
          Effet sonore (ignoré)
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Edit2 className="w-5 h-5" />
            Modifier les dialogues
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Ajustez le genre des personnages pour chaque dialogue
          </p>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[500px]">
            <div className="divide-y">
              {displaySegments.map((segment, index) => (
                <div
                  key={segment.id}
                  className="p-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
                      {index + 1}
                    </div>
                    
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge 
                          variant="outline" 
                          className={getTypeColor(segment.type)}
                        >
                          {getSegmentIcon(segment.type)}
                          <span className="ml-1">{getTypeLabel(segment.type)}</span>
                        </Badge>
                        
                        {segment.type === 'dialogue' && (
                          <>
                            <Badge 
                              variant="outline"
                              className={getGenderColor(segment.gender)}
                            >
                              {segment.gender === 'female' ? (
                                <Users className="w-3 h-3 mr-1" />
                              ) : segment.gender === 'male' ? (
                                <User className="w-3 h-3 mr-1" />
                              ) : null}
                              {getGenderLabel(segment.gender)}
                            </Badge>
                            
                            {segment.confidence > 0 && (
                              <span className="text-xs text-muted-foreground">
                                Confiance: {Math.round(segment.confidence * 100)}%
                              </span>
                            )}
                          </>
                        )}
                      </div>
                      
                      <p className="text-sm leading-relaxed">
                        {segment.type === 'dialogue' ? (
                          <span className="italic">&ldquo;{segment.displayText}&rdquo;</span>
                        ) : (
                          segment.displayText
                        )}
                      </p>
                      
                      {segment.type === 'dialogue' && (
                        <div className="flex items-center gap-2 pt-1">
                          <span className="text-xs text-muted-foreground">
                            Modifier le genre:
                          </span>
                          <Select
                            value={segment.gender}
                            onValueChange={(value) => handleGenderSelect(segment.id, value)}
                          >
                            <SelectTrigger className="w-32 h-7 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="male">
                                <div className="flex items-center gap-1">
                                  <User className="w-3 h-3 text-blue-500" />
                                  Masculin
                                </div>
                              </SelectItem>
                              <SelectItem value="female">
                                <div className="flex items-center gap-1">
                                  <Users className="w-3 h-3 text-pink-500" />
                                  Féminin
                                </div>
                              </SelectItem>
                              <SelectItem value="unknown">
                                <div className="flex items-center gap-1">
                                  Auto
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
