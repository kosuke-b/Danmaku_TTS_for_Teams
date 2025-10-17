import axios from 'axios';
import { spawn } from 'child_process';
import { writeFileSync, unlinkSync } from 'fs';
import { join } from 'path';

export class VoicevoxTTS {
  private baseUrl: string;
  private speaker: number;
  private queue: string[] = [];
  private isProcessing = false;
  private readonly maxChars = 300;

  constructor(baseUrl?: string, speaker?: number) {
    this.baseUrl = baseUrl || process.env.VOICEVOX_URL || 'http://localhost:50021';
    this.speaker = speaker || parseInt(process.env.VOICEVOX_SPEAKER || '1');
    console.log(`[TTS] VOICEVOX URL: ${this.baseUrl}, Speaker: ${this.speaker}`);
  }

  async speak(text: string): Promise<void> {
    const cleaned = this.sanitizeText(text);
    if (!cleaned) {
      console.log('[TTS] Skipped empty/unsupported text');
      return;
    }
    this.queue.push(cleaned);
    if (!this.isProcessing) {
      await this.processQueue();
    }
  }

  private async processQueue(): Promise<void> {
    this.isProcessing = true;
    
    while (this.queue.length > 0) {
      const text = this.queue.shift()!;
      await this.speakNow(text);
    }
    
    this.isProcessing = false;
  }

  private async speakNow(text: string): Promise<void> {
    try {
      console.log(`[TTS] Speaking: ${text.substring(0, 50)}...`);
      
      // 音声合成クエリ作成
      const queryResponse = await axios.post(
        `${this.baseUrl}/audio_query`,
        {},
        {
          params: {
            text: text,
            speaker: this.speaker
          }
        }
      );
      
      // 音声生成
      const synthesisResponse = await axios.post(
        `${this.baseUrl}/synthesis`,
        queryResponse.data,
        {
          params: { speaker: this.speaker },
          responseType: 'arraybuffer'
        }
      );
      
      // 一時ファイルに保存して再生
      const tempFile = join(process.cwd(), `temp_${Date.now()}.wav`);
      writeFileSync(tempFile, Buffer.from(synthesisResponse.data));
      
      await this.playAudio(tempFile);
      
      // 一時ファイル削除
      unlinkSync(tempFile);
      
      console.log('[TTS] Completed');
    } catch (error: any) {
      try {
        if (axios && (axios as any).isAxiosError && (axios as any).isAxiosError(error)) {
          const status = error?.response?.status;
          const data = error?.response?.data;
          console.error(`[TTS] VOICEVOX API Error: ${error?.message}${status ? ` (status ${status})` : ''}`);
          if (status && data) {
            const snippet = typeof data === 'string' ? data.substring(0, 200) : JSON.stringify(data).substring(0, 200);
            console.error(`[TTS] VOICEVOX response: ${snippet}${snippet.length >= 200 ? '...' : ''}`);
          }
          if (error?.code === 'ECONNREFUSED') {
            console.error('[TTS] VOICEVOXが起動していません。VOICEVOXを起動してください。');
          }
        } else {
          console.error('[TTS] Error:', error);
        }
      } catch (e) {
        console.error('[TTS] Error (unknown):', error);
      }
    }
  }

  private sanitizeText(text: string): string {
    let t = `${text}`;
    // Replace URLs with a placeholder
    t = t.replace(/https?:\/\/\S+/g, 'URL');
    // Remove likely CSS/highlight artifacts
    t = t.replace(/@media[\s\S]*?\}/g, '')
         .replace(/::highlight\([^)]*\)/g, '')
         .replace(/[{};]{1,}/g, ' ');
    // Normalize whitespace and newlines to Japanese punctuation pauses
    t = t.replace(/[\r\n]+/g, '。').replace(/\s{2,}/g, ' ');
    // Remove control characters
    t = t.replace(/[\x00-\x1F\x7F]/g, '');
    t = t.trim();
    // Limit length to avoid engine overload
    if (t.length > this.maxChars) {
      t = t.substring(0, this.maxChars) + '。以下省略。';
    }
    // Basic guard: if result looks like code or empty, skip
    const looksLikeCode = /[{}`]|::|;|\/\//.test(t);
    if (!t || t.length === 0 || looksLikeCode && t.replace(/[A-Za-z0-9_\-.:;{}]/g, '').length < 5) {
      return '';
    }
    return t;
  }

  private playAudio(filePath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      let player;
      
      if (process.platform === 'win32') {
        player = spawn('powershell', [
          '-Command',
          `(New-Object Media.SoundPlayer '${filePath}').PlaySync()`
        ]);
      } else if (process.platform === 'darwin') {
        player = spawn('afplay', [filePath]);
      } else {
        player = spawn('aplay', [filePath]);
      }
      
      player.on('error', reject);
      player.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`Player exited with code ${code}`));
      });
    });
  }
}
