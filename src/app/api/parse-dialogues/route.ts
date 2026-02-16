import { NextRequest, NextResponse } from 'next/server';
import { parseDialogues, ParsedContent } from '@/lib/dialogue-parser';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { text } = body;
    
    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: 'Texte requis pour l\'analyse' },
        { status: 400 }
      );
    }
    
    const parsedContent: ParsedContent = parseDialogues(text);
    
    const dialoguesByGender = {
      male: parsedContent.segments.filter(s => s.type === 'dialogue' && s.gender === 'male').length,
      female: parsedContent.segments.filter(s => s.type === 'dialogue' && s.gender === 'female').length,
      unknown: parsedContent.segments.filter(s => s.type === 'dialogue' && s.gender === 'unknown').length,
    };
    
    const totalWords = parsedContent.segments.reduce(
      (sum, seg) => sum + seg.text.split(/\s+/).filter(w => w.length > 0).length,
      0
    );
    
    return NextResponse.json({
      success: true,
      parsedContent: {
        segments: parsedContent.segments,
        language: parsedContent.language,
        totalDialogues: parsedContent.totalDialogues,
        totalNarration: parsedContent.totalNarration,
      },
      stats: {
        totalSegments: parsedContent.segments.length,
        dialoguesByGender,
        totalWords,
      },
    });
    
  } catch (error) {
    console.error('Parse dialogues error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de l\'analyse des dialogues' },
      { status: 500 }
    );
  }
}
