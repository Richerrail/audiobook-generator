import { exec } from 'child_process';
import { promisify } from 'util';
import { readFile, writeFile, unlink } from 'fs/promises';
import { existsSync } from 'fs';
import { mkdir } from 'fs/promises';
import path from 'path';

const execAsync = promisify(exec);

const TEMP_DIR = './temp';
const OUTPUT_DIR = './download';

export interface ConversionOptions {
  format: 'mp3' | 'wav';
  bitrate?: '128k' | '192k' | '256k' | '320k';
  sampleRate?: 22050 | 24000 | 44100 | 48000;
}

export interface ConversionResult {
  buffer: Buffer;
  format: string;
  size: number;
  duration: number;
}

async function ensureTempDir(): Promise<void> {
  if (!existsSync(TEMP_DIR)) {
    await mkdir(TEMP_DIR, { recursive: true });
  }
  if (!existsSync(OUTPUT_DIR)) {
    await mkdir(OUTPUT_DIR, { recursive: true });
  }
}

export async function convertToMp3(
  wavBuffer: Buffer,
  options: ConversionOptions = { format: 'mp3', bitrate: '192k' }
): Promise<ConversionResult> {
  await ensureTempDir();
  
  const tempWavPath = path.join(TEMP_DIR, `temp_${Date.now()}.wav`);
  const tempMp3Path = path.join(TEMP_DIR, `temp_${Date.now()}.mp3`);
  
  try {
    await writeFile(tempWavPath, wavBuffer);
    
    const bitrate = options.bitrate || '192k';
    const sampleRate = options.sampleRate || 24000;
    
    const { stderr } = await execAsync(
      `ffmpeg -y -i "${tempWavPath}" -ar ${sampleRate} -ac 1 -b:a ${bitrate} "${tempMp3Path}" 2>&1`
    );
    
    const mp3Buffer = await readFile(tempMp3Path);
    
    const durationMatch = stderr.match(/Duration: (\d{2}):(\d{2}):(\d{2})\.(\d{2})/);
    let duration = 0;
    if (durationMatch) {
      const hours = parseInt(durationMatch[1], 10);
      const minutes = parseInt(durationMatch[2], 10);
      const seconds = parseInt(durationMatch[3], 10);
      const ms = parseInt(durationMatch[4], 10);
      duration = hours * 3600 + minutes * 60 + seconds + ms / 100;
    }
    
    return {
      buffer: mp3Buffer,
      format: 'mp3',
      size: mp3Buffer.length,
      duration: Math.round(duration),
    };
  } finally {
    try {
      if (existsSync(tempWavPath)) await unlink(tempWavPath);
      if (existsSync(tempMp3Path)) await unlink(tempMp3Path);
    } catch {
      // Ignore cleanup errors
    }
  }
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
