import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

function removeNetlifyBadges(): void {
  const rootEl = document.getElementById('root');
  const candidates = document.querySelectorAll<HTMLElement>('div, iframe, a');

  candidates.forEach((el) => {
    if (el === rootEl || (rootEl && el.contains(rootEl))) {
      return;
    }

    const attrText = [
      el.id,
      typeof el.className === 'string' ? el.className : '',
      el.getAttribute('href') ?? '',
      el.getAttribute('src') ?? '',
      el.getAttribute('title') ?? '',
      el.getAttribute('aria-label') ?? '',
    ].join(' ');

    const text = (el.textContent ?? '').trim();
    const hasNetlifyAttr = /netlify/i.test(attrText);
    const hasPoweredByNetlifyText =
      /powered\s+by\s+netlify/i.test(text) && text.length <= 120;
    const isExternalNetlifyLink =
      el.tagName === 'A' && /netlify/i.test(text) && text.length <= 120;

    if (hasNetlifyAttr || hasPoweredByNetlifyText || isExternalNetlifyLink) {
      el.style.setProperty('display', 'none', 'important');
      el.remove();
    }
  });
}

removeNetlifyBadges();
window.addEventListener('DOMContentLoaded', removeNetlifyBadges);
window.addEventListener('load', removeNetlifyBadges);

const netlifyObserver = new MutationObserver(() => {
  removeNetlifyBadges();
});
netlifyObserver.observe(document.documentElement, {
  childList: true,
  subtree: true,
});

createRoot(document.getElementById('root')!).render(<App />);
