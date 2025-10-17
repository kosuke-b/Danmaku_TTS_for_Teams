import { chromium, Browser, Page } from 'playwright';

export class BrowserConnector {
  private browser: Browser | null = null;
  private page: Page | null = null;

  async connect(cdpUrl: string): Promise<Page> {
    try {
      console.log(`[Browser] Connecting to CDP: ${cdpUrl}`);
      this.browser = await chromium.connectOverCDP(cdpUrl);
      
      const contexts = this.browser.contexts();
      if (contexts.length === 0) {
        throw new Error('No browser contexts found');
      }
      
      const pages = contexts[0].pages();
      const teamsPage = pages.find(p => p.url().includes('teams.microsoft.com'));
      
      if (!teamsPage) {
        console.warn('[Browser] Teams page not found, using first available page');
        this.page = pages[0];
      } else {
        this.page = teamsPage;
      }
      
      console.log(`[Browser] Connected to: ${this.page.url()}`);
      return this.page;
    } catch (error) {
      console.error('[Browser] Connection failed:', error);
      throw error;
    }
  }

  async navigateToTeams(): Promise<void> {
    if (!this.page) throw new Error('Not connected');
    
    const url = this.page.url();
    if (!url.includes('teams.microsoft.com')) {
      console.log('[Browser] Navigating to Teams...');
      await this.page.goto('https://teams.microsoft.com');
      await this.page.waitForLoadState('networkidle');
    }
  }

  async waitForChatPanel(): Promise<void> {
    if (!this.page) throw new Error('Not connected');
    
    console.log('[Browser] Waiting for chat panel...');
    await this.page.waitForSelector('#message-pane-layout-a11y', { timeout: 30000 });
    console.log('[Browser] Chat panel detected');
  }

  getPage(): Page {
    if (!this.page) throw new Error('Not connected');
    return this.page;
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      console.log('[Browser] Disconnected');
    }
  }
}
