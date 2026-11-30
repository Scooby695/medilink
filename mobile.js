const appRoot = document.querySelector('.app');
const visitRange = appRoot.querySelector('[data-visit-range]');
const activity = appRoot.querySelector('[data-activity]');
const mobileNav = appRoot.querySelector('.app-nav');

function drawActivity() {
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

function drawDates() {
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

function updateMobileLayout(tab) {
  mobileNav.hidden = tab === 'welcome';
  if (tab === 'visits') drawDates();
  if (tab === 'activity') drawActivity();
  if (tab === 'home') {
    try { localStorage.setItem('xpertmed-welcome-seen', 'true'); } catch {}
  }
}
document.addEventListener('xpertmed-tab', event => updateMobileLayout(event.detail));

appRoot.querySelectorAll('.doctor-profile button').forEach(button => {
  const doctor = doctors.find(item => item.name === button.dataset.book);
  delete button.dataset.book;
  button.textContent = 'View profile →';
  button.setAttribute('aria-label', 'View profile for ' + doctor.doctor);
  button.addEventListener('click', () => {
    showDialog('<img class="profile-portrait" alt=""><h2 id="dialog-title"></h2><p data-type></p><dl class="profile-summary"><div><dt>Rating</dt><dd data-score></dd></div><div><dt>Hourly rate</dt><dd data-hourly></dd></div></dl><p data-price></p><button class="profile-book" type="button">Book video visit</button>');
    dialog.querySelector('img').src = doctor.image + '.jpg?v=2';
    dialog.querySelector('h2').textContent = doctor.doctor;
    dialog.querySelector('[data-type]').textContent = doctor.specialty;
    dialog.querySelector('[data-score]').textContent = doctor.rating.toFixed(1) + ' / 5';
    dialog.querySelector('[data-hourly]').textContent = gbp(doctor.hourly);
    dialog.querySelector('[data-price]').textContent = duration + ' minute video visit · ' + gbp(priceFor(doctor));
    dialog.querySelector('.profile-book').addEventListener('click', () => book(doctor.name));
  });
});

let shouldWelcome = false;
try { shouldWelcome = !location.hash && !localStorage.getItem('xpertmed-welcome-seen'); } catch {}
if (shouldWelcome) {
  history.replaceState(null, '', '#welcome');
  showTab();
} else {
  updateMobileLayout(document.querySelector('[data-screen]:not([hidden])').dataset.screen);
}

const localProfileBox = appRoot.querySelector('[data-local-profile]');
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
      localProfileBox.querySelector('[data-tab="signin"]').focus();
    });
    localProfileBox.append(name, email, signout);
    return;
  }
  localProfileBox.insertAdjacentHTML('beforeend', '<p>Access your profile on this device.</p><div class="dialog-actions"><button type="button" data-tab="signin">Sign in</button><button type="button" class="secondary" data-tab="signup">Sign up</button></div>');
}
drawLocalProfile();

const signup = appRoot.querySelector('[data-signup]');
const signin = appRoot.querySelector('[data-signin]');
signup.addEventListener('submit', event => {
  event.preventDefault();
  const status = signup.querySelector('[role="status"]');
  const name = signup.elements.displayName.value.trim();
  if (!name) {
    status.textContent = 'Enter your name.';
    return;
  }
  if (localProfile) {
    status.textContent = 'A profile already exists in this browser. Use Sign in from Settings.';
    return;
  }
  const profile = { name, email: signup.elements.email.value.trim().toLowerCase() };
  try { localStorage.setItem(profileKey, JSON.stringify(profile)); }
  catch {
    status.textContent = 'Browser storage is unavailable. The profile could not be saved.';
    return;
  }
  localProfile = profile;
  setProfileOpen(true);
  signup.reset();
  drawLocalProfile();
  location.hash = 'profile';
});
signin.addEventListener('submit', event => {
  event.preventDefault();
  const email = signin.elements.email.value.trim().toLowerCase();
  if (!localProfile || email !== localProfile.email) {
    signin.querySelector('[role="status"]').textContent = 'No matching profile was found in this browser.';
    return;
  }
  setProfileOpen(true);
  signin.querySelector('[role="status"]').textContent = '';
  signin.reset();
  drawLocalProfile();
  location.hash = 'profile';
});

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
document.addEventListener('xpertmed-tab', event => drawCheckoutPage(event.detail));
drawCheckoutPage(document.querySelector('[data-screen]:not([hidden])').dataset.screen);
