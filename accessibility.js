const root = document.documentElement;
const preferenceKey = 'xpertmed-display';
const toggles = [...document.querySelectorAll('[data-pref]')];

function applyPreferences() {
  let preferences = {};
  try { preferences = JSON.parse(localStorage.getItem(preferenceKey)) || {}; } catch {}
  toggles.forEach(toggle => {
    toggle.checked = preferences[toggle.dataset.pref] === true;
    root.toggleAttribute('data-' + toggle.dataset.pref, toggle.checked);
  });
}

toggles.forEach(toggle => toggle.addEventListener('change', () => {
  toggles.forEach(other => {
    if (other.dataset.pref === toggle.dataset.pref) other.checked = toggle.checked;
  });
  const preferences = Object.fromEntries(toggles.map(input => [input.dataset.pref, input.checked]));
  root.toggleAttribute('data-' + toggle.dataset.pref, toggle.checked);
  try { localStorage.setItem(preferenceKey, JSON.stringify(preferences)); } catch {}
}));
applyPreferences();

const readers = [...document.querySelectorAll('[data-read]')];
const readStatuses = [...document.querySelectorAll('[data-read-status]')];
const speech = window.speechSynthesis;

function setReadingState(pressed, label, message = '') {
  readers.forEach(button => {
    button.setAttribute('aria-pressed', pressed ? 'true' : 'false');
    button.querySelector('span').textContent = label;
  });
  readStatuses.forEach(status => {
    status.textContent = message;
  });
}

function stopReading(message = '') {
  setReadingState(false, 'Read aloud', message);
}

readers.forEach(reader => reader.addEventListener('click', () => {
  if (!speech || !window.SpeechSynthesisUtterance) {
    stopReading('Read aloud is unavailable in this browser.');
    return;
  }
  if (reader.getAttribute('aria-pressed') === 'true') {
    speech.cancel();
    stopReading();
    return;
  }
  const region = document.documentElement.dataset.view === 'mobile'
    ? (document.querySelector('[data-screen].is-active') || document.querySelector('main'))
    : document.querySelector('main');
  const content = [...region.querySelectorAll('h1,h2,h3,p:not(.voice-note):not([role]),.specialty:not([hidden])')]
    .filter(element => element.getClientRects().length)
    .map(element => element.innerText.trim().replace(/\n+/g, '. '))
    .filter(Boolean).join('. ');
  const utterance = new SpeechSynthesisUtterance(content);
  utterance.lang = document.documentElement.lang;
  utterance.rate = 0.9;
  utterance.onend = () => stopReading();
  utterance.onerror = event => stopReading(
    ['canceled', 'interrupted'].includes(event.error) ? '' : 'Unable to read this page aloud.'
  );
  setReadingState(true, 'Stop reading', '');
  speech.speak(utterance);
}));

window.addEventListener('hashchange', () => {
  if (readers.some(reader => reader.getAttribute('aria-pressed') === 'true')) {
    speech.cancel();
    stopReading();
  }
});

document.querySelectorAll('[data-search]').forEach(search => {
  const input = search.querySelector('input');
  const gallery = search.nextElementSibling;
  const button = search.querySelector('[data-voice]');
  const status = search.querySelector('[data-search-status]');
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition;

  function filter() {
    const terms = input.value.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
    const tiles = [...gallery.querySelectorAll('.specialty')];
    tiles.forEach(tile => {
      tile.hidden = !terms.every(term => tile.dataset.searchText.includes(term));
    });
    const count = tiles.filter(tile => !tile.hidden).length;
    status.textContent = terms.length
      ? (count ? count + (count === 1 ? ' specialty found.' : ' specialties found.') : 'No specialties found.')
      : '';
    gallery.scrollLeft = 0;
    gallery.dispatchEvent(new Event('gallery-filter'));
  }

  input.addEventListener('input', filter);
  button.addEventListener('click', () => {
    if (!Recognition) {
      status.textContent = 'Voice typing is unavailable in this browser. You can type in Search specialties.';
      return;
    }
    if (recognition) {
      recognition.stop();
      return;
    }
    recognition = new Recognition();
    recognition.lang = navigator.language || 'en-GB';
    recognition.onresult = event => {
      input.value = event.results[0][0].transcript.trim();
      filter();
      input.focus();
    };
    recognition.onerror = event => {
      status.textContent = event.error === 'not-allowed'
        ? 'Microphone access was declined. You can type in Search specialties.'
        : 'Speech could not be recognised. Try again or type a specialty.';
    };
    recognition.onend = () => {
      recognition = undefined;
      button.setAttribute('aria-pressed', 'false');
      button.querySelector('span').textContent = 'Voice typing';
      if (status.textContent === 'Listening for a specialty name…') status.textContent = 'Voice typing stopped.';
    };
    try {
      recognition.start();
      button.setAttribute('aria-pressed', 'true');
      button.querySelector('span').textContent = 'Stop listening';
      status.textContent = 'Listening for a specialty name…';
    } catch {
      recognition = undefined;
      status.textContent = 'Voice typing could not start. You can type in Search specialties.';
    }
  });
  window.addEventListener('hashchange', () => recognition?.abort());
});
