import { config } from 'dotenv';
import { BrowserConnector } from './browser';
import { ChatObserver } from './observer';
import { VoicevoxTTS } from './tts';
import { DanmakuOverlay, Mode } from './overlay';
import readline from 'readline';

config();

const CDP_URL = process.env.CDP_URL || 'http://localhost:9222';
const VOICEVOX_URL = process.env.VOICEVOX_URL;
const VOICEVOX_SPEAKER = process.env.VOICEVOX_SPEAKER;

function normalizeMode(input?: string | null): Mode | null {
  if (!input) return null;
  const v = input.toLowerCase();
  if (v === 'tts' || v === 'overlay' || v === 'both') return v as Mode;
  if (v === '1') return 'tts';
  if (v === '2') return 'overlay';
  if (v === '3') return 'both';
  return null;
}

async function askModeIfNeeded(): Promise<Mode> {
  const envMode = normalizeMode(process.env.MODE || process.env.APP_MODE || null);
  if (envMode) {
    console.log(`[Main] Mode from env: ${envMode}`);
    return envMode;
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const question = (q: string) => new Promise<string>(res => rl.question(q, res));
  const ans = await question('Select mode: 1) TTS only  2) Overlay only  3) Both [default]\n> ');
  rl.close();
  return normalizeMode(ans) || 'both';
}

async function main() {
  console.log('=== Teams Chat TTS Reader ===');
  console.log(`CDP URL: ${CDP_URL}`);
  
  let connector: BrowserConnector | null = null;
  
  try {
    // Initialize TTS
    const tts = new VoicevoxTTS(VOICEVOX_URL, VOICEVOX_SPEAKER ? parseInt(VOICEVOX_SPEAKER) : undefined);
    console.log('[Main] TTS initialized');
    const mode: Mode = await askModeIfNeeded();
    console.log(`[Main] Running in mode: ${mode}`);
    
    // Connect to browser
    connector = new BrowserConnector();
    const page = await connector.connect(CDP_URL);
    
    // Navigate to Teams if needed
    await connector.navigateToTeams();
    
    // Wait for chat panel
    await connector.waitForChatPanel();
    
    // Prepare overlay if needed
    const overlay = new DanmakuOverlay(page);
    if (mode === 'overlay' || mode === 'both') {
      await overlay.init();
      console.log('[Main] Overlay initialized');
    }

    // Start observing
    const observer = new ChatObserver(page, tts, overlay, mode);
    await observer.start();
    
    console.log('[Main] Monitoring started. Press Ctrl+C to exit.');
    
    // Keep alive
    process.on('SIGINT', async () => {
      console.log('\n[Main] Shutting down...');
      if (connector) await connector.close();
      process.exit(0);
    });
    
  } catch (error) {
    console.error('[Main] Fatal error:', error);
    if (connector) await connector.close();
    process.exit(1);
  }
}

main();
