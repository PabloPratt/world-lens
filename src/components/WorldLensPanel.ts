import { rssProxyUrl } from '@/utils/proxy';
import { escapeHtml, sanitizeUrl } from '@/utils/sanitize';
import { Panel } from './Panel';
import { setTrustedHtml, trustedHtml } from '@/utils/dom-utils';

type Place = {
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone?: string;
};

type Story = { title: string; link: string; source: string };

const STARTERS: Array<Place & { query: string }> = [
  { name: 'Wharton', country: 'United States', latitude: 29.31, longitude: -96.10, timezone: 'America/Chicago', query: 'Wharton Texas' },
  { name: 'Austin', country: 'United States', latitude: 30.27, longitude: -97.74, timezone: 'America/Chicago', query: 'Austin Texas' },
  { name: 'Jerusalem', country: 'Israel', latitude: 31.77, longitude: 35.21, timezone: 'Asia/Jerusalem', query: 'Jerusalem' },
  { name: 'Kyiv', country: 'Ukraine', latitude: 50.45, longitude: 30.52, timezone: 'Europe/Kyiv', query: 'Kyiv Ukraine' },
  { name: 'Taipei', country: 'Taiwan', latitude: 25.03, longitude: 121.57, timezone: 'Asia/Taipei', query: 'Taipei Taiwan' },
];

/** A place-first briefing panel built around free geocoding and public RSS. */
export class WorldLensPanel extends Panel {
  private current: (Place & { query: string }) | null = null;
  private stories: Story[] = [];
  private loading = false;

  constructor(private readonly onNavigate: (place: Place) => void) {
    super({
      id: 'world-lens',
      title: 'World Lens',
      className: 'world-lens-panel',
      defaultRowSpan: 2,
      infoTooltip: 'Search a place to center the map and read the latest public coverage for that location.',
    });
    this.content.classList.add('world-lens-content');
    this.content.addEventListener('click', (event) => this.handleClick(event));
    this.content.addEventListener('submit', (event) => {
      event.preventDefault();
      const input = this.content.querySelector<HTMLInputElement>('[data-world-lens-query]');
      void this.search(input?.value ?? '');
    });
    this.render();
  }

  private handleClick(event: Event): void {
    const target = event.target as HTMLElement;
    const starter = target.closest<HTMLElement>('[data-world-lens-starter]');
    if (starter) {
      const index = Number(starter.dataset.worldLensStarter);
      const place = STARTERS[index];
      if (place) void this.selectPlace(place);
      return;
    }
    if (target.closest('[data-world-lens-search]')) {
      const input = this.content.querySelector<HTMLInputElement>('[data-world-lens-query]');
      void this.search(input?.value ?? '');
    }
  }

  private async search(rawQuery: string): Promise<void> {
    const query = rawQuery.trim();
    if (!query) return;
    this.loading = true;
    this.render();
    try {
      const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`);
      if (!response.ok) throw new Error('Location service unavailable');
      const data = await response.json() as { results?: Array<Place> };
      const result = data.results?.[0];
      if (!result) throw new Error(`No location found for “${query}”`);
      await this.selectPlace({ ...result, query: `${result.name} ${result.country}` });
    } catch (error) {
      this.loading = false;
      this.render(error instanceof Error ? error.message : 'Unable to find that location.');
    }
  }

  private async selectPlace(place: Place & { query: string }): Promise<void> {
    this.current = place;
    this.stories = [];
    this.loading = true;
    this.onNavigate(place);
    this.render();
    try {
      this.stories = await this.fetchStories(place.query);
    } catch {
      // The map result remains useful even when a public feed is temporarily unavailable.
      this.stories = [];
    } finally {
      this.loading = false;
      this.render();
    }
  }

  private async fetchStories(query: string): Promise<Story[]> {
    const feed = `https://news.google.com/rss/search?q=${encodeURIComponent(`${query} when:7d`)}&hl=en-US&gl=US&ceid=US:en`;
    const response = await fetch(rssProxyUrl(feed));
    if (!response.ok) throw new Error('News feed unavailable');
    const xml = await response.text();
    const document = new DOMParser().parseFromString(xml, 'application/xml');
    return Array.from(document.querySelectorAll('item')).slice(0, 4).map((item) => ({
      title: item.querySelector('title')?.textContent?.trim() ?? 'Untitled coverage',
      link: item.querySelector('link')?.textContent?.trim() ?? '',
      source: item.querySelector('source')?.textContent?.trim() ?? 'Google News',
    })).filter((story) => story.link);
  }

  private render(error = ''): void {
    const current = this.current;
    const placeName = current ? `${current.name}, ${current.country}` : 'Pick a place to begin';
    const detail = current
      ? `${current.latitude.toFixed(2)}°, ${current.longitude.toFixed(2)}°${current.timezone ? ` · ${current.timezone}` : ''}`
      : 'Search any city, country, or region. We will center the map and bring back recent public coverage.';
    const news = this.loading
      ? '<div class="world-lens-status">Finding the place and loading recent coverage…</div>'
      : this.stories.length
        ? `<div class="world-lens-stories">${this.stories.map((story) => `<a class="world-lens-story" href="${sanitizeUrl(story.link)}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(story.title)}</span><small>${escapeHtml(story.source)}</small></a>`).join('')}</div>`
        : current
          ? '<div class="world-lens-status">No recent public headlines loaded yet. The map is still centered on your selection.</div>'
          : '<div class="world-lens-status">Start with your area, a destination, or a place you are following.</div>';

    setTrustedHtml(this.content, trustedHtml(`
      <section class="world-lens-hero">
        <p class="world-lens-kicker">PLACE-FIRST WORLD BRIEFING</p>
        <h2>What is happening where you care about?</h2>
        <p>World Lens combines a geographic map view with live, public regional coverage—without turning the home screen into a wall of dashboards.</p>
        <form class="world-lens-search" role="search">
          <input data-world-lens-query type="search" autocomplete="off" placeholder="Search a city, country, or region" aria-label="Search a location" value="${escapeHtml(current?.name ?? '')}" />
          <button type="submit" data-world-lens-search ${this.loading ? 'disabled' : ''}>Explore</button>
        </form>
        <div class="world-lens-starters">${STARTERS.map((place, index) => `<button type="button" data-world-lens-starter="${index}">${escapeHtml(place.name)}</button>`).join('')}</div>
      </section>
      <section class="world-lens-brief" aria-live="polite">
        <div class="world-lens-place"><span class="world-lens-pin">⌖</span><div><strong>${escapeHtml(placeName)}</strong><small>${escapeHtml(detail)}</small></div></div>
        ${error ? `<div class="world-lens-error">${escapeHtml(error)}</div>` : news}
      </section>
    `, 'world lens content'));
  }
}
