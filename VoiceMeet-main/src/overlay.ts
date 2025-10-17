import { Page } from 'playwright';

export type Mode = 'tts' | 'overlay' | 'both';

export class DanmakuOverlay {
  private page: Page;
  private initialized = false;

  constructor(page: Page) {
    this.page = page;
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    await this.page.evaluate(() => {
      const id = 'danmaku-overlay-container';
      if (document.getElementById(id)) return;

      const style = document.createElement('style');
      style.id = 'danmaku-overlay-style';
      style.textContent = `
        #${id} {
          position: fixed;
          left: 0;
          top: 10vh;
          width: 100vw;
          height: 60vh;
          pointer-events: none;
          z-index: 999999;
          overflow: hidden;
        }
        .danmaku-item {
          position: absolute;
          white-space: nowrap;
          font-size: 24px;
          font-weight: 700;
          color: #fff;
          text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
          will-change: transform;
          animation-timing-function: linear;
        }
        @keyframes danmaku-move {
          from { transform: translateX(100vw); }
          to { transform: translateX(-100%); }
        }
      `;
      document.head.appendChild(style);

      const container = document.createElement('div');
      container.id = id;
      document.body.appendChild(container);

      (window as any).__danmakuLines = 10;
      (window as any).__danmakuNextLine = 0;

      (window as any).__addDanmaku = (text: string) => {
        try {
          const cont = document.getElementById(id);
          if (!cont) return;
          const totalLines = (window as any).__danmakuLines || 10;
          const line = (window as any).__danmakuNextLine || 0;
          (window as any).__danmakuNextLine = (line + 1) % totalLines;

          const el = document.createElement('span');
          el.className = 'danmaku-item';
          el.textContent = text;
          const lineHeight = cont.clientHeight / totalLines;
          const top = Math.max(0, Math.min(cont.clientHeight - lineHeight, Math.floor(line * lineHeight)));

          const baseDuration = 8; // seconds
          const lenFactor = Math.min(2.5, Math.max(1, text.length / 20));
          const duration = baseDuration * lenFactor;
          el.style.top = `${top + (lineHeight * 0.15)}px`;
          el.style.animation = `danmaku-move ${duration}s linear 0s 1 both`;

          el.addEventListener('animationend', () => {
            el.remove();
          });

          cont.appendChild(el);
        } catch (e) {
          console.error('[Overlay] addDanmaku error', e);
        }
      };
    });
    this.initialized = true;
  }

  async show(text: string): Promise<void> {
    if (!this.initialized) await this.init();
    await this.page.evaluate((t) => {
      (window as any).__addDanmaku && (window as any).__addDanmaku(t);
    }, text);
  }
}

