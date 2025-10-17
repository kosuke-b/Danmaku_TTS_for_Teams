import { Page } from 'playwright';
import { VoicevoxTTS } from './tts';
import { DanmakuOverlay, Mode } from './overlay';

export class ChatObserver {
  private page: Page;
  private tts: VoicevoxTTS;
  private processedMessages = new Set<string>();
  private overlay: DanmakuOverlay | null;
  private mode: Mode;

  constructor(page: Page, tts: VoicevoxTTS, overlay?: DanmakuOverlay | null, mode: Mode = 'both') {
    this.page = page;
    this.tts = tts;
    this.overlay = overlay || null;
    this.mode = mode;
  }

  async start(): Promise<void> {
    console.log('[Observer] Starting chat monitor...');
    
    await this.page.evaluate(() => {
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === 1) {
              const element = node as HTMLElement;
              console.log('[Observer] Node added:', element.tagName, element.className, element.getAttribute('role'));
              
              // Only consider nodes that contain a recognizable message body element
              const messageEl = element.querySelector('[data-tid="messageBodyContent"]') ||
                               element.querySelector('[class*="message-body"]') ||
                               element.querySelector('[class*="content"]') ||
                               element.querySelector('p');

              if (messageEl) {
                const rawMessage = (messageEl.textContent || '').trim();
                // Skip if message looks like CSS or highlight artifacts
                const looksLikeCSS = /@media|::highlight|\{\s*[^}]*\}|;\s*$/m.test(rawMessage);
                if (rawMessage && rawMessage.length > 1 && !looksLikeCSS) {
                  const senderEl = element.querySelector('[data-tid="message-author-name"]') ||
                                  element.querySelector('[class*="author"]') ||
                                  element.querySelector('[class*="sender"]') ||
                                  element.querySelector('[class*="displayName"]');
                  const sender = (senderEl?.textContent || 'Unknown').trim();
                  const messageId = element.getAttribute('id') || `msg-${Date.now()}`;

                  (window as any).__newTeamsMessage = {
                    id: messageId,
                    sender: sender,
                    message: rawMessage,
                    timestamp: Date.now()
                  };
                  console.log('[Observer] New message detected:', sender, rawMessage.substring(0, 30));
                }
              }
            }
          });
        });
      });

      // Find chat pane container
      const chatPane = document.querySelector('#message-pane-layout-a11y');
      
      if (chatPane) {
        observer.observe(chatPane, {
          childList: true,
          subtree: true
        });
        console.log('[Observer] MutationObserver attached to chat pane');
        console.log('[Observer] Current messages in pane:', chatPane.querySelectorAll('*').length, 'elements');
      } else {
        console.error('[Observer] Chat pane #message-pane-layout-a11y not found');
      }
    });

    // Poll for new messages
    this.pollMessages();
  }

  private async pollMessages(): Promise<void> {
    setInterval(async () => {
      try {
        const newMessage = await this.page.evaluate(() => {
          const msg = (window as any).__newTeamsMessage;
          if (msg) {
            delete (window as any).__newTeamsMessage;
            return msg;
          }
          return null;
        });

        if (newMessage && !this.processedMessages.has(newMessage.id)) {
          this.processedMessages.add(newMessage.id);
          console.log(`[Observer] New message from ${newMessage.sender}: ${newMessage.message.substring(0, 50)}...`);
          const composed = `${newMessage.sender}：${newMessage.message}`;

          if (this.mode === 'tts' || this.mode === 'both') {
            const textToSpeak = `${newMessage.sender}さん。${newMessage.message}`;
            await this.tts.speak(textToSpeak);
          }
          if ((this.mode === 'overlay' || this.mode === 'both') && this.overlay) {
            await this.overlay.show(composed);
          }
        }
      } catch (error) {
        console.error('[Observer] Polling error:', error);
      }
    }, 500);
  }
}
