const services = [
  { name: 'Primary care', specialty: 'General practitioner (GP)', image: 'gp' },
  { name: 'Skin', specialty: 'Dermatologist', image: 'skin', keywords: 'dermatology' },
  { name: 'Psychiatry', specialty: 'Psychiatrist', image: 'psychiatry' },
  { name: 'Psychology', specialty: 'Psychologist', image: 'psychology' },
  { name: 'Eye health', specialty: 'Optometrist', image: 'eyes', keywords: 'optometry' },
  { name: 'Heart health', specialty: 'Cardiologist', image: 'heart', keywords: 'cardiology' },
  { name: 'Children’s health', specialty: 'Paediatrician', image: 'children', keywords: 'pediatrician pediatrics paediatrics' },
  { name: 'Ear, nose and throat', specialty: 'ENT specialist', image: 'ent', keywords: 'otolaryngologist' },
  { name: 'Brain and nerves', specialty: 'Neurologist', image: 'brain', keywords: 'neurology' },
  { name: 'Bones and joints', specialty: 'Orthopaedic specialist', image: 'joints', keywords: 'orthopedic orthopaedics orthopedics' },
];
const profiles = [
  ['Dr Aisha Bennett', 4.9, 100],
  ['Dr Ravi Mehta', 4.8, 140],
  ['Dr Marcus Okafor', 4.9, 180],
  ['Dr Emi Tanaka', 4.8, 120],
  ['Priya Malik', 4.8, 90],
  ['Dr Maya Williams', 4.9, 180],
  ['Dr Naomi Ellis', 4.9, 120],
  ['Dr Daniel Park', 4.8, 140],
  ['Dr Anika Rao', 4.9, 180],
  ['Dr Samir Haddad', 4.8, 160],
];
const doctors = services.map((service, index) => ({
  ...service, doctor: profiles[index][0], rating: profiles[index][1], hourly: profiles[index][2] * 100,
}));
const duration = 30;
const priceFor = doctor => Math.round(doctor.hourly * duration / 60);
const gbp = amount => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(amount / 100);

document.querySelectorAll('[data-doctors]').forEach(list => {
  const section = list.parentElement;
  const search = section.querySelector('[data-doctor-search]');
  const results = section.querySelector('[data-doctor-results]');
  doctors.slice(0, Number(list.dataset.limit) || doctors.length).forEach(doctor => {
    const item = document.createElement('article');
    item.className = 'doctor-profile';
    item.innerHTML = '<img alt="" loading="lazy"><div><h2></h2><p data-specialty></p><p data-rating></p><p data-rate></p><button type="button">Book video visit ↗</button></div>';
    item.querySelector('img').src = doctor.image + '.jpg?v=2';
    item.querySelector('h2').textContent = doctor.doctor;
    item.querySelector('[data-specialty]').textContent = doctor.specialty;
    item.querySelector('[data-rating]').textContent = '★ ' + doctor.rating.toFixed(1) + ' out of 5';
    item.querySelector('[data-rate]').textContent = gbp(doctor.hourly) + ' / hour';
    item.querySelector('button').dataset.book = doctor.name;
    item.querySelector('button').setAttribute('aria-label', 'Book a video visit with ' + doctor.doctor);
    list.append(item);
  });
  search?.addEventListener('input', () => {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    [...list.children].forEach((item, index) => {
      const doctor = doctors[index];
      const text = [doctor.doctor, doctor.name, doctor.specialty, doctor.keywords].join(' ').toLowerCase();
      item.hidden = !terms.every(term => text.includes(term));
    });
    const count = list.querySelectorAll('article:not([hidden])').length;
    results.textContent = search.value.trim() ? count + (count === 1 ? ' clinician found.' : ' clinicians found.') : '';
  });
});

const legacyServices = ['Skin care', 'Mental wellbeing', 'Family care'];
const storageKey = 'xpertmed-visits';
const previousStorageKey = 'carewell-demo-visits';
let visits = [];
try {
  const stored = JSON.parse(localStorage.getItem(storageKey) ?? localStorage.getItem(previousStorageKey) ?? '[]');
  if (Array.isArray(stored)) visits = stored.filter(visit =>
    typeof visit?.id === 'string' && (services.some(service => service.name === visit.service) || legacyServices.includes(visit.service))
    && Number.isFinite(visit.time));
} catch {}
const timeLabel = time => new Intl.DateTimeFormat(undefined, {
  weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
}).format(time);
const dialog = document.createElement('dialog');
dialog.setAttribute('aria-labelledby', 'dialog-title');
document.body.append(dialog);

function renderVisits() {
  visits.sort((a, b) => a.time - b.time);
  document.querySelectorAll('[data-visits]').forEach(list => {
    list.replaceChildren();
    const upcoming = visits.filter(visit => visit.time > Date.now());
    if (!upcoming.length) {
      list.innerHTML = '<article class="visit"><h3>No upcoming visits</h3><p>Your bookings will appear here.</p><button data-book>Find a time ↗</button></article>';
    }
    upcoming.slice(0, Number(list.dataset.limit) || upcoming.length).forEach(visit => {
      const card = document.createElement('article');
      card.className = 'visit';
      card.innerHTML = '<h3></h3><p></p><button data-detail class="secondary">View visit →</button>';
      card.querySelector('h3').textContent = doctors.find(item => item.name === visit.service)?.doctor ?? visit.service;
      card.querySelector('p').textContent = timeLabel(visit.time) + ' · Video visit' + (visit.testPaid ? ' · Payment confirmation' : '');
      card.querySelector('[data-detail]').addEventListener('click', () => visitDetails(visit));
      list.append(card);
    });
  });
}

function saveVisits(next) {
  visits = next;
  try { localStorage.setItem(storageKey, JSON.stringify(visits)); } catch {}
  renderVisits();
}

function showDialog(content) {
  dialog.innerHTML = '<button class="close secondary" type="button" aria-label="Close" data-close>×</button>' + content;
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('[data-close]').focus();
}

function paymentMethods() {
  return '<fieldset class="payment-methods"><legend>Payment method</legend>' +
    ['Card', 'Apple Pay', 'Google Pay'].map((method, index) =>
      '<label><input type="radio" name="paymentMethod" value="' + method + '"' +
      (index === 0 ? ' checked' : '') + '> ' + method + '</label>'
    ).join('') + '</fieldset>';
}

function checkout(id) {
  const visit = visits.find(item => item.id === id);
  if (!visit || visit.testPaid || visit.time <= Date.now() || !Number.isSafeInteger(visit.fee) || visit.fee <= 0) return;
  const doctor = doctors.find(item => item.name === visit.service);
  if (!doctor) return;
  if (document.querySelector('.app')) {
    dialog.close();
    location.hash = 'payment/' + encodeURIComponent(id);
    return;
  }
  showDialog('<h2 id="dialog-title">Payment</h2><p data-summary></p><p>No payment details are collected and no money will be charged.</p>' + paymentMethods() + '<div class="dialog-actions"><button type="button" data-test-pay>Confirm payment</button><button class="secondary" type="button" data-back>Back to visit</button></div>');
  dialog.querySelector('[data-summary]').textContent = doctor.doctor + ' · ' + timeLabel(visit.time) + ' · ' + duration + ' minutes · ' + gbp(visit.fee);
  dialog.querySelector('[data-back]').addEventListener('click', () => visitDetails(visit));
  dialog.querySelector('[data-test-pay]').addEventListener('click', event => {
    event.currentTarget.disabled = true;
    const paymentMethod = dialog.querySelector('[name=paymentMethod]:checked').value;
    const updated = { ...visit, testPaid: true, paymentMethod };
    saveVisits(visits.map(item => item.id === id ? updated : item));
    visitDetails(updated, false, 'Payment confirmation');
  });
}

function visitDetails(visit, booked = false, heading) {
  const doctor = doctors.find(item => item.name === visit.service);
  const canPay = !visit.testPaid && visit.time > Date.now() && Number.isSafeInteger(visit.fee) && visit.fee > 0 && doctor;
  const showConfirmation = visit.testPaid && document.querySelector('.app');
  const payment = showConfirmation ? '<button type="button" data-confirmation>View confirmation</button>' : canPay ? '<button type="button" data-pay>Continue to payment</button>' : '';

  showDialog('<div class="eyebrow">VIDEO APPOINTMENT</div><h2 id="dialog-title"></h2><p data-when></p><p data-payment-status></p><p>Saved on this device. No clinician has been notified.</p><div class="dialog-actions">' + payment + '<button type="button" class="secondary" data-close>Done</button>' +
    (booked ? '<a class="secondary" href="app.html#visits">Open my visits ↗</a>' : '<button type="button" class="secondary" data-cancel>Cancel visit</button>') + '</div>');
  dialog.querySelector('h2').textContent = heading ?? (booked ? 'Visit saved' : (doctor?.doctor ?? visit.service));
  dialog.querySelector('[data-when]').textContent = (booked ? (doctor?.doctor ?? visit.service) + ' · ' : '') + timeLabel(visit.time);
  dialog.querySelector('[data-payment-status]').textContent = visit.testPaid ? 'No charge · ' + gbp(visit.fee) + (visit.paymentMethod ? ' · ' + visit.paymentMethod : '') : canPay ? duration + ' minutes · ' + gbp(visit.fee) : '';
  dialog.querySelector('[data-pay]')?.addEventListener('click', () => checkout(visit.id));
  dialog.querySelector('[data-confirmation]')?.addEventListener('click', () => { dialog.close(); location.hash = 'confirmation/' + encodeURIComponent(visit.id); });
  dialog.querySelector('[data-cancel]')?.addEventListener('click', () => {
    showDialog('<h2 id="dialog-title">Cancel this visit?</h2><p>This removes the appointment from My visits.</p><div class="dialog-actions"><button type="button" data-confirm>Cancel visit</button><button type="button" class="secondary" data-close>Keep visit</button></div>');
    dialog.querySelector('[data-confirm]').addEventListener('click', () => {
      saveVisits(visits.filter(item => item.id !== visit.id));
      showDialog('<h2 id="dialog-title">Visit cancelled</h2><button type="button" data-close>Done</button>');
    });
  });
}

function book(service) {
  showDialog('<div class="eyebrow">VIDEO VISIT</div><h2 id="dialog-title">Book a visit</h2><p>Choose a clinician and an appointment time. Appointments are saved on this device.</p><form><label>Clinician<select name="service" required></select></label><label>Appointment time<select name="time" required></select></label><p data-visit-price></p><button type="submit">Save visit ↗</button></form>');
  const form = dialog.querySelector('form');
  doctors.forEach(item => form.elements.service.add(new Option(item.doctor + ' · ' + item.specialty, item.name, false, item.name === service)));
  const updatePrice = () => {
    const doctor = doctors.find(item => item.name === form.elements.service.value);
    form.querySelector('[data-visit-price]').textContent = duration + ' minutes · ' + gbp(priceFor(doctor));
  };
  form.elements.service.addEventListener('change', updatePrice);
  updatePrice();
  const times = form.elements.time;
  times.add(new Option('Choose a time', '', true, true));
  times.options[0].disabled = true;
  for (let day = 1; day <= 5; day++) {
    for (const hour of [9, 12, 16]) {
      const date = new Date();
      date.setDate(date.getDate() + day);
      date.setHours(hour, 0, 0, 0);
      if (!visits.some(visit => visit.time === Number(date))) times.add(new Option(timeLabel(date), Number(date)));
    }
  }
  if (times.options.length === 1) {
    times.options[0].text = 'All listed times are booked';
    form.querySelector('button').disabled = true;
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const doctor = doctors.find(item => item.name === form.elements.service.value);
    const visit = { id: crypto.randomUUID(), service: doctor.name, time: Number(times.value), fee: priceFor(doctor) };
    saveVisits([...visits, visit]);
    visitDetails(visit, true);
  });
}

document.querySelectorAll('[data-gallery]').forEach(gallery => {
  services.forEach(service => {
    const item = document.createElement('button');
    item.className = 'specialty';
    item.dataset.book = service.name;
    item.dataset.searchText = [service.name, service.specialty, service.keywords].join(' ').toLowerCase();
    item.innerHTML = '<img alt="" width="500" height="500" loading="lazy"><span class="specialty-name"></span><span class="specialty-doctor"></span><span class="specialty-arrow" aria-hidden="true">↗</span>';
    item.querySelector('img').src = service.image + '.jpg?v=2';
    item.querySelector('.specialty-name').textContent = service.name;
    item.querySelector('.specialty-doctor').textContent = service.specialty;
    gallery.append(item);
  });
});

const websiteGallery = document.querySelector('#care [data-gallery]');
if (websiteGallery) {
  const arrows = [...document.querySelectorAll('[data-scroll]')];
  function syncArrows() {
    const remaining = websiteGallery.scrollWidth - websiteGallery.clientWidth - websiteGallery.scrollLeft;
    arrows[0].disabled = websiteGallery.scrollLeft < 2;
    arrows[1].disabled = remaining < 2;
  }
  arrows.forEach(button => {
    button.addEventListener('click', () => {
      const tile = websiteGallery.querySelector('.specialty:not([hidden])');
      if (!tile) return;
      const reduceMotion = document.documentElement.hasAttribute('data-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
      websiteGallery.scrollBy({
        left: Number(button.dataset.scroll) * (tile.offsetWidth + 16),
        behavior: reduceMotion ? 'instant' : 'smooth',
      });
    });
  });
  websiteGallery.addEventListener('scroll', syncArrows, { passive: true });
  new ResizeObserver(syncArrows).observe(websiteGallery);
  websiteGallery.addEventListener('gallery-filter', syncArrows);
  syncArrows();
}

function showTab() {
  if (!document.querySelector('.app')) return;
  const requested = location.hash.slice(1).split('/')[0];
  const tab = ['home', 'care', 'doctors', 'visits', 'activity', 'profile', 'signup', 'signin', 'payment', 'confirmation', 'welcome'].includes(requested) ? requested : 'home';
  document.querySelectorAll('[data-screen]').forEach(screen => {
    screen.hidden = screen.dataset.screen !== tab;
  });
  document.querySelectorAll('.app-nav [data-tab]').forEach(button => {
    if (button.dataset.tab === tab) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  renderVisits();
  document.dispatchEvent(new CustomEvent('xpertmed-tab', { detail: tab }));
  window.scrollTo(0, 0);
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-book')) book(button.dataset.book);
  if (button.hasAttribute('data-close')) dialog.close();
  if (button.dataset.tab) location.hash = button.dataset.tab;
});
window.addEventListener('hashchange', showTab);
window.addEventListener('storage', () => location.reload());
showTab();

