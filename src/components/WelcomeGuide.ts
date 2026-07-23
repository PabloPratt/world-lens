import { setTrustedHtml, trustedHtml } from '@/utils/dom-utils';

const STORAGE_KEY = 'worldmonitor-welcome-guide-v1';

/** A short, local-only orientation shown once on a new browser profile. */
export function mountWelcomeGuide(): void {
  try {
    if (localStorage.getItem(STORAGE_KEY) || document.querySelector('.welcome-guide')) return;
  } catch {
    // If storage is unavailable, still show the guide for this page load.
  }

  const dialog = document.createElement('div');
  dialog.className = 'welcome-guide';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'welcomeGuideTitle');
  setTrustedHtml(dialog, trustedHtml(`
    <div class="welcome-guide-card">
      <p class="welcome-guide-kicker">WELCOME</p>
      <h2 id="welcomeGuideTitle">Your dashboard, at a glance</h2>
      <p class="welcome-guide-intro">Start with the map and the panels below it. Everything is optional—use only the parts that help you.</p>
      <ol class="welcome-guide-steps">
        <li><span class="welcome-guide-number">1</span><div><strong>Search</strong><p>Use the magnifying glass in the top bar to quickly find a country, event, or panel.</p></div></li>
        <li><span class="welcome-guide-number">2</span><div><strong>Explore the map</strong><p>Turn data layers on or off in Settings, then click markers for live details.</p></div></li>
        <li><span class="welcome-guide-number">3</span><div><strong>Use panels</strong><p>Each card below the map focuses on one topic. Open Settings → Panels to choose what stays on your dashboard.</p></div></li>
        <li><span class="welcome-guide-number">4</span><div><strong>Plan a trip</strong><p>Open Travel Desk for the flight planner, route shortcuts, and airport operations.</p></div></li>
      </ol>
      <div class="welcome-guide-actions">
        <button type="button" class="welcome-guide-dismiss">Got it—show me the dashboard</button>
      </div>
    </div>
  `, 'static local welcome guide'));

  const dismiss = () => {
    try { localStorage.setItem(STORAGE_KEY, 'done'); } catch { /* storage is optional */ }
    dialog.classList.add('welcome-guide-closing');
    window.setTimeout(() => dialog.remove(), 180);
  };

  dialog.querySelector('.welcome-guide-dismiss')?.addEventListener('click', dismiss);
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dismiss(); });
  document.addEventListener('keydown', function onKeydown(event) {
    if (event.key !== 'Escape') return;
    document.removeEventListener('keydown', onKeydown);
    dismiss();
  });

  document.body.appendChild(dialog);
}
