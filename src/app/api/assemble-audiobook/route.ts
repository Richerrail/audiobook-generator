import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir, readFile, unlink } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

const OUTPUT_DIR = './download';
const TEMP_DIR = './temp';

interface AudioChunk {
  segmentId: string;
  segmentIndex: number;
  chunkIndex: number;
  text: string;
  voice: string;
  audioBase64: string;
}

interface AssembleRequest {
  audioChunks: AudioChunk[];
  filename?: string;
  format?: 'wav' | 'mp3';
  bitrate?: '128k' | '192k' | '256k' | '320k';
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function getAudioDuration(filePath: string): Promise<number> {
  try {
    const { stderr } = await execAsync(`ffprobe -i "${filePath}" -show_entries format=duration -v quiet -of csv="p=0"`);
    return parseFloat(stderr.trim()) || 0;
  } catch {
    return 0;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: AssembleRequest = await request.json();
    const { audioChunks, filename, format = 'mp3', bitrate = '192k' } = body;
    
    if (!audioChunks || !Array.isArray(audioChunks) || audioChunks.length === 0) {
      return NextResponse.json(
        { error: 'Chunks audio requis' },
        { status: 400 }
      );
    }
    
    // Ensure directories exist
    if (!existsSync(OUTPUT_DIR)) {
      await mkdir(OUTPUT_DIR, { recursive: true });
    }
    if (!existsSync(TEMP_DIR)) {
      await mkdir(TEMP_DIR, { recursive: true });
    }
    
    // Sort chunks by segment index and chunk index
    const sortedChunks = [...audioChunks].sort((a, b) => {
      if (a.segmentIndex !== b.segmentIndex) {
        return a.segmentIndex - b.segmentIndex;
      }
      return a.chunkIndex - b.chunkIndex;
    });
    
    // Write all MP3 chunks to temp files and create concat list
    const tempFiles: string[] = [];
    const concatListPath = path.join(TEMP_DIR, `concat_${Date.now()}.txt`);
    let concatList = '';
    
    for (let i = 0; i < sortedChunks.length; i++) {
      const chunk = sortedChunks[i];
      const tempFile = path.join(TEMP_DIR, `chunk_${Date.now()}_${i}.mp3`);
      
      try {
        const buffer = Buffer.from(chunk.audioBase64, 'base64');
        await writeFile(tempFile, buffer);
        tempFiles.push(tempFile);
        concatList += `file '${path.resolve(tempFile)}'\n`;
      } catch (decodeError) {
        console.error('Error decoding audio chunk:', decodeError);
      }
    }
    
    if (tempFiles.length === 0) {
      return NextResponse.json(
        { error: 'Aucun audio valide à assembler' },
        { status: 400 }
      );
    }
    
    // Write concat list file
    await writeFile(concatListPath, concatList);
    
    // Generate output filename
    const timestamp = Date.now();
    const outputFilename = filename?.replace(/\.(wav|mp3)$/i, `.${format}`) || `audiobook_${timestamp}.${format}`;
    const outputPath = path.join(OUTPUT_DIR, outputFilename);
    
    // Use FFmpeg to concatenate and convert
    const bitrateFlag = format === 'mp3' ? `-b:a ${bitrate}` : '';
    
    try {
      await execAsync(
        `ffmpeg -y -f concat -safe 0 -i "${concatListPath}" -c:a ${format === 'mp3' ? 'libmp3lame' : 'pcm_s16le'} ${bitrateFlag} "${outputPath}" 2>&1`
      );
    } catch (ffmpegError) {
      console.error('FFmpeg error:', ffmpegError);
      // Fallback: just copy the first file if concat fails
      if (tempFiles.length === 1) {
        await writeFile(outputPath, await readFile(tempFiles[0]));
      } else {
        throw new Error('Erreur lors de l\'assemblage audio avec FFmpeg');
      }
    }
    
    // Get duration
    const duration = await getAudioDuration(outputPath);
    
    // Get file size
    const outputBuffer = await readFile(outputPath);
    const finalSize = outputBuffer.length;
    
    // Cleanup temp files
    try {
      await unlink(concatListPath);
      for (const tempFile of tempFiles) {
        try {
          await unlink(tempFile);
        } catch {
          // Ignore cleanup errors
        }
      }
    } catch {
      // Ignore cleanup errors
    }
    
    const durationFormatted = `${Math.floor(duration / 60)}:${Math.round(duration % 60).toString().padStart(2, '0')}`;
    
    return NextResponse.json({
      success: true,
      filename: outputFilename,
      path: `/download/${outputFilename}`,
      size: finalSize,
      sizeFormatted: formatFileSize(finalSize),
      format: format,
      bitrate: format === 'mp3' ? bitrate : undefined,
      duration: {
        seconds: Math.round(duration),
        formatted: durationFormatted,
      },
      stats: {
        totalChunks: audioChunks.length,
        voicesUsed: [...new Set(audioChunks.map(c => c.voice))],
      },
    });
    
  } catch (error) {
    console.error('Assemble audiobook error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de l\'assemblage du livre audio' },
      { status: 500 }
    );
  }
}
