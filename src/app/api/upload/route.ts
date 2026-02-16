import { NextRequest, NextResponse } from 'next/server';
import pdfParse from 'pdf-parse';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    
    if (!file) {
      return NextResponse.json(
        { error: 'Aucun fichier fourni' },
        { status: 400 }
      );
    }
    
    const allowedTypes = ['text/plain', 'application/pdf'];
    const fileName = file.name.toLowerCase();
    
    if (!allowedTypes.includes(file.type) && 
        !fileName.endsWith('.txt') && 
        !fileName.endsWith('.pdf')) {
      return NextResponse.json(
        { error: 'Format de fichier non supporté. Utilisez .txt ou .pdf' },
        { status: 400 }
      );
    }
    
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'Fichier trop volumineux. Maximum 10MB' },
        { status: 400 }
      );
    }
    
    let text = '';
    
    if (fileName.endsWith('.pdf')) {
      const buffer = await file.arrayBuffer();
      const pdfBuffer = Buffer.from(buffer);
      
      try {
        const pdfData = await pdfParse(pdfBuffer);
        text = pdfData.text;
      } catch (pdfError) {
        console.error('PDF parsing error:', pdfError);
        return NextResponse.json(
          { error: 'Erreur lors de l\'extraction du PDF' },
          { status: 400 }
        );
      }
    } else {
      text = await file.text();
    }
    
    text = text
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    
    if (!text || text.length < 10) {
      return NextResponse.json(
        { error: 'Le fichier ne contient pas suffisamment de texte' },
        { status: 400 }
      );
    }
    
    const wordCount = text.split(/\s+/).filter(w => w.length > 0).length;
    
    return NextResponse.json({
      success: true,
      text,
      fileName: file.name,
      fileSize: file.size,
      wordCount,
    });
    
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Erreur lors du traitement du fichier' },
      { status: 500 }
    );
  }
}
