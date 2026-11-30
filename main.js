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

const mobileQuery = window.matchMedia('(max-width: 767px)');
const viewKey = 'medilink-view';
const isMobile = () => mobileQuery.matches || document.documentElement.dataset.view === 'mobile';

function setViewMode(mode) {
  const nextMobile = mode === 'mobile' || mobileQuery.matches;
  if (mode === 'mobile') {
    try { sessionStorage.setItem(viewKey, 'mobile'); } catch {}
  } else if (mode === 'desktop') {
    try { sessionStorage.removeItem(viewKey); } catch {}
  }
  if (nextMobile) {
    document.documentElement.dataset.view = 'mobile';
  } else {
    delete document.documentElement.dataset.view;
  }
  if (mode === 'mobile') {
    let seen = false;
    try { seen = Boolean(localStorage.getItem('xpertmed-welcome-seen')); } catch {}
    location.hash = seen ? 'home' : 'welcome';
  } else if (mode === 'desktop') {
    const hash = location.hash.slice(1).split('/')[0];
    if (['app', 'welcome', 'home', 'signup', 'signin', 'payment', 'confirmation'].includes(hash)) {
      history.replaceState(null, '', location.pathname + location.search);
    }
    window.scrollTo(0, 0);
  }
  syncDoctorButtons();
  showTab();
}

const appRoot = document.querySelector('.app');
const visitRange = appRoot.querySelector('[data-visit-range]');
const activity = appRoot.querySelector('[data-activity]');
const mobileNav = appRoot.querySelector('.app-nav');
const localProfileBox = appRoot.querySelector('[data-local-profile]');

const dialog = document.createElement('dialog');
dialog.setAttribute('aria-labelledby', 'dialog-title');
document.body.append(dialog);

function showDialog(content) {
  dialog.innerHTML = '<button class="close secondary" type="button" aria-label="Close" data-close>×</button>' + content;
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('[data-close]').focus();
}

function openDoctorProfile(doctor) {
  showDialog('<img class="profile-portrait" alt=""><h2 id="dialog-title"></h2><p data-type></p><dl class="profile-summary"><div><dt>Rating</dt><dd data-score></dd></div><div><dt>Hourly rate</dt><dd data-hourly></dd></div></dl><p data-price></p><button class="profile-book" type="button">Book video visit</button>');
  dialog.querySelector('img').src = doctor.image + '.jpg?v=2';
  dialog.querySelector('h2').textContent = doctor.doctor;
  dialog.querySelector('[data-type]').textContent = doctor.specialty;
  dialog.querySelector('[data-score]').textContent = doctor.rating.toFixed(1) + ' / 5';
  dialog.querySelector('[data-hourly]').textContent = gbp(doctor.hourly);
  dialog.querySelector('[data-price]').textContent = duration + ' minute video visit · ' + gbp(priceFor(doctor));
  dialog.querySelector('.profile-book').addEventListener('click', () => book(doctor.name));
}

const doctorButtons = [];
function syncDoctorButtons() {
  const mobile = isMobile();
  doctorButtons.forEach(({ button, doctor }) => {
    button.textContent = mobile ? 'View profile →' : 'Book video visit ↗';
    button.setAttribute('aria-label', (mobile ? 'View profile for ' : 'Book a video visit with ') + doctor.doctor);
  });
}

document.querySelectorAll('[data-doctors]').forEach(list => {
  const section = list.parentElement;
  const search = section.querySelector('[data-doctor-search]');
  const results = section.querySelector('[data-doctor-results]');
  doctors.slice(0, Number(list.dataset.limit) || doctors.length).forEach(doctor => {
    const item = document.createElement('article');
    item.className = 'doctor-profile';
    item.innerHTML = '<img alt="" loading="lazy"><div><h2></h2><p data-specialty></p><p data-rating></p><p data-rate></p><button type="button"></button></div>';
    item.querySelector('img').src = doctor.image + '.jpg?v=2';
    item.querySelector('h2').textContent = doctor.doctor;
    item.querySelector('[data-specialty]').textContent = doctor.specialty;
    item.querySelector('[data-rating]').textContent = '★ ' + doctor.rating.toFixed(1) + ' out of 5';
    item.querySelector('[data-rate]').textContent = gbp(doctor.hourly) + ' / hour';
    const button = item.querySelector('button');
    button.addEventListener('click', () => (isMobile() ? openDoctorProfile(doctor) : book(doctor.name)));
    doctorButtons.push({ button, doctor });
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
syncDoctorButtons();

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

function drawDates() {
  if (!visitRange) return;
  visitRange.replaceChildren();
  const dayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });
  for (let offset = 1; offset <= 5; offset++) {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    date.setHours(0, 0, 0, 0);
    const next = new Date(date);
    next.setDate(date.getDate() + 1);
    const chip = document.createElement('div');
    chip.className = 'visit-date';
    chip.innerHTML = '<span></span><strong></strong>';
    chip.querySelector('span').textContent = dayFormat.format(date);
    chip.querySelector('strong').textContent = date.getDate();
    if (visits.some(visit => visit.time >= +date && visit.time < +next)) {
      chip.classList.add('has-visit');
      chip.setAttribute('aria-label', timeLabel(date) + ', appointment scheduled');
    }
    visitRange.append(chip);
  }
}

function drawActivity() {
  if (!activity) return;
  activity.replaceChildren();
  if (!visits.length) {
    activity.innerHTML = '<div class="app-empty"><h2>No appointment updates</h2><p>Saved visits and checkout updates appear here.</p></div>';
    return;
  }
  for (const visit of [...visits].reverse()) {
    const item = document.createElement('article');
    const name = doctors.find(doctor => doctor.name === visit.service)?.doctor ?? visit.service;
    item.innerHTML = '<h2></h2><p></p>';
    item.querySelector('h2').textContent = visit.testPaid ? 'Payment confirmation' : 'Appointment saved';
    item.querySelector('p').textContent = name + ' · ' + timeLabel(visit.time);
    activity.append(item);
  }
}

function renderVisits() {
  visits.sort((a, b) => a.time - b.time);
  document.querySelectorAll('[data-visits]').forEach(list => {
    list.replaceChildren();
    const upcoming = visits.filter(visit => visit.time > Date.now());
    if (!upcoming.length) {
      list.innerHTML = '<article class="visit"><h3>No upcoming visits</h3><p>Your bookings will appear here.</p><button type="button" data-book>Find a time ↗</button></article>';
    }
    upcoming.slice(0, Number(list.dataset.limit) || upcoming.length).forEach(visit => {
      const card = document.createElement('article');
      card.className = 'visit';
      card.innerHTML = '<h3></h3><p></p><button type="button" data-detail class="secondary">View visit →</button>';
      card.querySelector('h3').textContent = doctors.find(item => item.name === visit.service)?.doctor ?? visit.service;
      card.querySelector('p').textContent = timeLabel(visit.time) + ' · Video visit' + (visit.testPaid ? ' · Payment confirmation' : '');
      card.querySelector('[data-detail]').addEventListener('click', () => visitDetails(visit));
      list.append(card);
    });
  });
  drawDates();
  drawActivity();
}

function saveVisits(next) {
  visits = next;
  try { localStorage.setItem(storageKey, JSON.stringify(visits)); } catch {}
  renderVisits();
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
  if (isMobile()) {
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
  const showConfirmation = visit.testPaid && isMobile();
  const payment = showConfirmation
    ? '<button type="button" data-confirmation>View confirmation</button>'
    : canPay ? '<button type="button" data-pay>Continue to payment</button>' : '';

  showDialog('<div class="eyebrow">VIDEO APPOINTMENT</div><h2 id="dialog-title"></h2><p data-when></p><p data-payment-status></p><p>Saved on this device. No clinician has been notified.</p><div class="dialog-actions">' + payment + '<button type="button" class="secondary" data-close>Done</button>' +
    (booked ? '<button type="button" class="secondary" data-open-visits>Open my visits ↗</button>' : '<button type="button" class="secondary" data-cancel>Cancel visit</button>') + '</div>');
  dialog.querySelector('h2').textContent = heading ?? (booked ? 'Visit saved' : (doctor?.doctor ?? visit.service));
  dialog.querySelector('[data-when]').textContent = (booked ? (doctor?.doctor ?? visit.service) + ' · ' : '') + timeLabel(visit.time);
  dialog.querySelector('[data-payment-status]').textContent = visit.testPaid ? 'No charge · ' + gbp(visit.fee) + (visit.paymentMethod ? ' · ' + visit.paymentMethod : '') : canPay ? duration + ' minutes · ' + gbp(visit.fee) : '';
  dialog.querySelector('[data-pay]')?.addEventListener('click', () => checkout(visit.id));
  dialog.querySelector('[data-confirmation]')?.addEventListener('click', () => { dialog.close(); location.hash = 'confirmation/' + encodeURIComponent(visit.id); });
  dialog.querySelector('[data-open-visits]')?.addEventListener('click', () => {
    dialog.close();
    if (isMobile()) location.hash = 'visits';
    else document.getElementById('visits')?.scrollIntoView({ behavior: document.documentElement.hasAttribute('data-motion') ? 'auto' : 'smooth' });
  });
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
    item.type = 'button';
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

const profileKey = 'medilink-local-profile';
const sessionKey = 'medilink-profile-open';
let localProfile = null;
let profileOpen = false;
try {
  localProfile = JSON.parse(localStorage.getItem(profileKey));
  profileOpen = sessionStorage.getItem(sessionKey) === 'yes';
} catch {}

function setProfileOpen(open) {
  profileOpen = open;
  try { sessionStorage.setItem(sessionKey, open ? 'yes' : 'no'); } catch {}
}

function drawLocalProfile() {
  if (!localProfileBox) return;
  localProfileBox.innerHTML = '<h2>Profile</h2>';
  if (localProfile && profileOpen) {
    const name = document.createElement('p');
    const email = document.createElement('p');
    name.textContent = localProfile.name;
    email.textContent = localProfile.email;
    const signout = document.createElement('button');
    signout.className = 'secondary';
    signout.type = 'button';
    signout.textContent = 'Sign out';
    signout.addEventListener('click', () => {
      setProfileOpen(false);
      drawLocalProfile();
      localProfileBox.querySelector('[data-auth="signin"]').focus();
    });
    localProfileBox.append(name, email, signout);
    return;
  }
  localProfileBox.insertAdjacentHTML('beforeend', '<p>Access your profile on this device.</p><div class="dialog-actions"><button type="button" data-auth="signin">Sign in</button><button type="button" class="secondary" data-auth="signup">Sign up</button></div>');
}

function bindSignupForm(form, onSuccess) {
  form.addEventListener('submit', event => {
    event.preventDefault();
    const status = form.querySelector('[role="status"]');
    const name = form.elements.displayName.value.trim();
    if (!name) {
      status.textContent = 'Enter your name.';
      return;
    }
    if (localProfile) {
      status.textContent = 'A profile already exists in this browser. Use Sign in from Settings.';
      return;
    }
    const profile = { name, email: form.elements.email.value.trim().toLowerCase() };
    try { localStorage.setItem(profileKey, JSON.stringify(profile)); }
    catch {
      status.textContent = 'Browser storage is unavailable. The profile could not be saved.';
      return;
    }
    localProfile = profile;
    setProfileOpen(true);
    form.reset();
    drawLocalProfile();
    onSuccess();
  });
}

function bindSigninForm(form, onSuccess) {
  form.addEventListener('submit', event => {
    event.preventDefault();
    const status = form.querySelector('[role="status"]');
    const email = form.elements.email.value.trim().toLowerCase();
    if (!localProfile || email !== localProfile.email) {
      status.textContent = 'No matching profile was found in this browser.';
      return;
    }
    setProfileOpen(true);
    status.textContent = '';
    form.reset();
    drawLocalProfile();
    onSuccess();
  });
}

function openAuthDialog(mode) {
  if (mode === 'signup') {
    showDialog('<h2 id="dialog-title">Create a profile</h2><p>This profile stays in this browser. Use details you are comfortable storing on this device.</p><form class="account-form" data-dialog-signup><label>Name<input type="text" name="displayName" autocomplete="name" required maxlength="80"></label><label>Email<input name="email" type="email" autocomplete="email" required maxlength="254"></label><button type="submit">Create local profile</button><p role="status"></p></form>');
    bindSignupForm(dialog.querySelector('[data-dialog-signup]'), () => dialog.close());
  } else {
    showDialog('<h2 id="dialog-title">Sign in</h2><p>Enter the email for your local profile. This opens the profile in this browser.</p><form class="account-form" data-dialog-signin><label>Email<input name="email" type="email" autocomplete="email" required maxlength="254"></label><button type="submit">Open local profile</button><p role="status"></p></form>');
    bindSigninForm(dialog.querySelector('[data-dialog-signin]'), () => dialog.close());
  }
}

const mobileSignup = appRoot.querySelector('[data-signup]');
const mobileSignin = appRoot.querySelector('[data-signin]');
if (mobileSignup) bindSignupForm(mobileSignup, () => { location.hash = 'profile'; });
if (mobileSignin) bindSigninForm(mobileSignin, () => { location.hash = 'profile'; });
drawLocalProfile();

function drawCheckoutPage(tab) {
  if (!['payment', 'confirmation'].includes(tab)) return;
  const box = appRoot.querySelector(tab === 'payment' ? '[data-app-payment]' : '[data-app-confirmation]');
  const id = location.hash.slice(1).split('/')[1];
  const visit = visits.find(item => encodeURIComponent(item.id) === id);
  if (tab === 'payment' && visit?.testPaid) {
    location.replace('#confirmation/' + id);
    return;
  }
  const available = tab === 'payment'
    ? visit && !visit.testPaid && visit.time > Date.now() && Number.isSafeInteger(visit.fee) && visit.fee > 0
    : visit?.testPaid;
  if (!available) {
    box.textContent = tab === 'payment' ? 'This appointment is unavailable for payment.' : 'No payment confirmation was found for this appointment.';
    return;
  }
  const doctor = doctors.find(item => item.name === visit.service);
  box.innerHTML = '<h2></h2><p data-date></p><p class="app-total"></p><p data-message></p>';
  box.querySelector('h2').textContent = doctor?.doctor ?? visit.service;
  box.querySelector('[data-date]').textContent = timeLabel(visit.time) + ' · ' + duration + ' minute video visit';
  box.querySelector('.app-total').textContent = gbp(visit.fee);
  box.querySelector('[data-message]').textContent = tab === 'payment'
    ? 'No payment details are collected and no money will be charged.'
    : (visit.paymentMethod ? visit.paymentMethod + ' selected. ' : '') + 'No money was charged. Your appointment was saved on this device. No clinician has been notified.';
  if (tab === 'payment') {
    box.insertAdjacentHTML('beforeend', paymentMethods());
    const pay = document.createElement('button');
    pay.type = 'button';
    pay.className = 'app-full';
    pay.textContent = 'Confirm payment';
    pay.addEventListener('click', () => {
      pay.disabled = true;
      const paymentMethod = box.querySelector('[name=paymentMethod]:checked').value;
      saveVisits(visits.map(item => item.id === visit.id ? { ...item, testPaid: true, paymentMethod } : item));
      location.replace('#confirmation/' + id);
    });
    box.append(pay);
  }
}

const mobileTabs = ['home', 'care', 'doctors', 'visits', 'activity', 'profile', 'signup', 'signin', 'payment', 'confirmation', 'welcome'];

function showTab() {
  const requested = location.hash.slice(1).split('/')[0];
  renderVisits();

  if (!isMobile()) {
    document.querySelectorAll('[data-screen]').forEach(screen => screen.classList.remove('is-active'));
    if (mobileNav) mobileNav.hidden = true;
    return;
  }

  const tab = mobileTabs.includes(requested) ? requested : 'home';
  document.querySelectorAll('[data-screen]').forEach(screen => {
    screen.classList.toggle('is-active', screen.dataset.screen === tab);
  });
  document.querySelectorAll('.app-nav [data-tab]').forEach(button => {
    if (button.dataset.tab === tab) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (mobileNav) mobileNav.hidden = tab === 'welcome';
  if (tab === 'home') {
    try { localStorage.setItem('xpertmed-welcome-seen', 'true'); } catch {}
  }
  drawCheckoutPage(tab);
  document.dispatchEvent(new CustomEvent('xpertmed-tab', { detail: tab }));
  window.scrollTo(0, 0);
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-book')) book(button.dataset.book);
  if (button.hasAttribute('data-close')) dialog.close();
  if (button.dataset.tab) location.hash = button.dataset.tab;
  if (button.dataset.viewToggle) setViewMode(button.dataset.viewToggle);
  if (button.dataset.auth) {
    if (isMobile()) location.hash = button.dataset.auth;
    else openAuthDialog(button.dataset.auth);
  }
});

let shouldWelcome = false;
try { shouldWelcome = isMobile() && (!location.hash || location.hash === '#app') && !localStorage.getItem('xpertmed-welcome-seen'); } catch {}
if (shouldWelcome) history.replaceState(null, '', '#welcome');

window.addEventListener('hashchange', () => {
  const hash = location.hash.slice(1).split('/')[0];
  if (['app', 'welcome', 'signup', 'signin', 'payment', 'confirmation'].includes(hash) && !isMobile()) {
    try { sessionStorage.setItem(viewKey, 'mobile'); } catch {}
    document.documentElement.dataset.view = 'mobile';
    syncDoctorButtons();
  }
  showTab();
});
window.addEventListener('storage', () => location.reload());
mobileQuery.addEventListener('change', () => {
  let pref = '';
  try { pref = sessionStorage.getItem(viewKey) || ''; } catch {}
  if (mobileQuery.matches || pref === 'mobile') {
    document.documentElement.dataset.view = 'mobile';
  } else {
    delete document.documentElement.dataset.view;
  }
  syncDoctorButtons();
  showTab();
});
showTab();
