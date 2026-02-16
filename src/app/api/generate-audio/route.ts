import { NextRequest, NextResponse } from 'next/server';
import { generateTTS, getVoiceConfig, VoiceSettings, VoiceId } from '@/lib/tts-service';
import { DialogueSegment, splitTextForTTS } from '@/lib/dialogue-parser';

interface GenerateAudioRequest {
  segments: DialogueSegment[];
  settings: VoiceSettings;
  startIndex?: number;
  endIndex?: number;
}

export async function POST(request: NextRequest) {
  try {
    const body: GenerateAudioRequest = await request.json();
    const { segments, settings, startIndex = 0, endIndex } = body;
    
    if (!segments || !Array.isArray(segments)) {
      return NextResponse.json(
        { error: 'Segments requis' },
        { status: 400 }
      );
    }
    
    if (!settings) {
      return NextResponse.json(
        { error: 'Paramètres vocaux requis' },
        { status: 400 }
      );
    }
    
    const end = endIndex ?? segments.length;
    const segmentsToProcess = segments.slice(startIndex, end);
    
    interface AudioChunk {
      segmentId: string;
      segmentIndex: number;
      chunkIndex: number;
      text: string;
      voice: string;
      audioBase64: string;
    }
    
    const audioChunks: AudioChunk[] = [];
    
    for (let i = 0; i < segmentsToProcess.length; i++) {
      const segment = segmentsToProcess[i];
      const actualIndex = startIndex + i;
      
      if (segment.type === 'sound_effect') {
        continue;
      }
      
      // Determine voice based on segment type and gender
      let voiceId: VoiceId;
      
      if (segment.type === 'dialogue') {
        if (segment.gender === 'male') {
          voiceId = settings.maleVoice;
        } else if (segment.gender === 'female') {
          voiceId = settings.femaleVoice;
        } else {
          voiceId = settings.narratorVoice;
        }
      } else {
        voiceId = settings.narratorVoice;
      }
      
      // Get Edge TTS voice
      const lang = settings.language === 'unknown' ? 'french' : settings.language;
      
      // Split text if needed
      const textChunks = splitTextForTTS(segment.text, 500);
      
      for (let j = 0; j < textChunks.length; j++) {
        const chunk = textChunks[j];
        
        if (!chunk.trim()) continue;
        
        try {
          const result = await generateTTS(chunk, {
            voice: voiceId,
            speed: settings.speed,
          }, lang);
          
          audioChunks.push({
            segmentId: segment.id,
            segmentIndex: actualIndex,
            chunkIndex: j,
            text: chunk,
            voice: result.voice,
            audioBase64: result.audioBuffer.toString('base64'),
          });
        } catch (ttsError) {
          console.error(`TTS error for segment ${segment.id}:`, ttsError);
        }
      }
    }
    
    return NextResponse.json({
      success: true,
      audioChunks,
      settings: {
        speed: settings.speed,
        language: settings.language,
        maleVoice: settings.maleVoice,
        femaleVoice: settings.femaleVoice,
        narratorVoice: settings.narratorVoice,
      },
    });
    
  } catch (error) {
    console.error('Generate audio error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la génération audio' },
      { status: 500 }
    );
  }
}
