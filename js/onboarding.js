import { CITY_OPTIONS, findCity } from './cities.js';
import { Store } from './store.js';
import { THEMES, applyTheme, compressImage, populateThemeGrid } from './utils.js';

const steps = ['welcome', 'current', 'home', 'return', 'personalize'];
const state = {
  index: 0,
  selectedCurrent: null,
  selectedHome: null,
  reason: 'Family',
  theme: 'cosmic',
  avatar: null,
  returnDate: '',
  name: ''
};

const stage = document.getElementById('setup-stage');
const dots = document.getElementById('progress-dots');
const backButton = document.getElementById('back-step');
const nextButton = document.getElementById('next-step');
const skipButton = document.getElementById('skip-home');

if (Store.get('user')?.onboardingComplete) {
  skipButton.classList.remove('hidden');
  skipButton.addEventListener('click', () => location.href = './index.html');
}

function paintDots() {
  dots.innerHTML = steps.map((_, index) => `<span class="${index <= state.index ? 'active' : ''}"></span>`).join('');
  backButton.disabled = state.index === 0;
  nextButton.textContent = state.index === steps.length - 1 ? 'Finish' : 'Next';
}

function setHueByContinent(continent) {
  const colors = {
    Europe: 'rgba(99, 179, 237, 0.12)',
    Asia: 'rgba(245, 166, 35, 0.16)',
    Americas: 'rgba(72, 187, 120, 0.12)',
    Africa: 'rgba(252, 129, 129, 0.11)',
    Oceania: 'rgba(0, 212, 255, 0.12)'
  };
  document.body.style.backgroundImage = `radial-gradient(circle at top left, ${colors[continent] || 'rgba(255,255,255,0.05)'}, transparent 35%), linear-gradient(180deg, var(--bg-deep), var(--bg-mid))`;
}

function bindCityTemplate(kind, title, description) {
  const template = document.getElementById('location-template');
  stage.innerHTML = template.innerHTML;
  stage.querySelector('[data-step-title]').textContent = kind === 'current' ? 'Step 2' : 'Step 3';
  stage.querySelector('[data-title]').textContent = title;
  stage.querySelector('[data-description]').textContent = description;
  const list = stage.querySelector('#city-list');
  list.innerHTML = CITY_OPTIONS.map((city) => `<option value="${city.city}, ${city.country}"></option>`).join('');
  const input = stage.querySelector('#city-input');
  const preview = stage.querySelector('#city-preview');
  const existing = kind === 'current' ? state.selectedCurrent : state.selectedHome;
  if (existing) input.value = `${existing.city}, ${existing.country}`;
  const update = () => {
    const city = findCity(input.value);
    if (kind === 'current') state.selectedCurrent = city;
    else state.selectedHome = city;
    if (!city) {
      preview.textContent = 'Choose a city from the list to fill in coordinates, country, and time zone.';
      return;
    }
    setHueByContinent(city.continent);
    preview.innerHTML = `<strong>${city.flag} ${city.city}, ${city.country}</strong><span>${city.tz}</span>`;
  };
  input.addEventListener('input', update);
  update();
}

function bindReturnTemplate() {
  stage.innerHTML = document.getElementById('return-template').innerHTML;
  const reasons = ['Family', 'Work', 'Graduation', 'Holiday', 'For good', 'Other'];
  const grid = stage.querySelector('#reason-grid');
  const [savedDate, savedTime] = state.returnDate ? state.returnDate.split('T') : ['', '18:00'];
  stage.querySelector('#date-input').value = savedDate || '';
  stage.querySelector('#time-input').value = savedTime || '18:00';
  grid.innerHTML = reasons.map((reason) => `<button class="pill-option ${reason === state.reason ? 'active' : ''}" type="button" data-reason="${reason}">${reason}</button>`).join('');
  grid.querySelectorAll('[data-reason]').forEach((button) => {
    button.addEventListener('click', () => {
      state.reason = button.dataset.reason;
      bindReturnTemplate();
    });
  });
}

function bindPersonalizeTemplate() {
  stage.innerHTML = document.getElementById('personalize-template').innerHTML;
  stage.querySelector('#name-input').value = state.name || Store.get('user')?.name || '';
  populateThemeGrid(stage.querySelector('#theme-grid'), state.theme, (theme) => {
    state.theme = theme;
    applyTheme({ theme });
    bindPersonalizeTemplate();
  });
  stage.querySelector('#photo-input').addEventListener('change', async (event) => {
    const [file] = event.target.files;
    if (!file) return;
    state.avatar = await compressImage(file);
    stage.querySelector('#photo-note').textContent = `${Math.round(file.size / 1024)}KB source compressed and ready.`;
  });
}

function renderStep() {
  paintDots();
  const currentStep = steps[state.index];
  if (currentStep === 'welcome') stage.innerHTML = document.getElementById('welcome-template').innerHTML;
  if (currentStep === 'current') bindCityTemplate('current', 'Where are you now?', 'Choose the city you are living in today.');
  if (currentStep === 'home') bindCityTemplate('home', 'Where is home?', 'Choose the place that this countdown points toward.');
  if (currentStep === 'return') bindReturnTemplate();
  if (currentStep === 'personalize') bindPersonalizeTemplate();
}

function validateStep() {
  const currentStep = steps[state.index];
  if (currentStep === 'current') return Boolean(state.selectedCurrent);
  if (currentStep === 'home') return Boolean(state.selectedHome);
  if (currentStep === 'return') {
    const date = stage.querySelector('#date-input').value;
    const time = stage.querySelector('#time-input').value;
    return Boolean(date && time && new Date(`${date}T${time}`).getTime());
  }
  if (currentStep === 'personalize') return Boolean(stage.querySelector('#name-input').value.trim());
  return true;
}

function finalize() {
  const name = stage.querySelector('#name-input').value.trim();
  Store.ensureDefaults();
  Store.set('user', {
    name,
    avatar: state.avatar,
    currentCity: state.selectedCurrent.city,
    currentCountry: state.selectedCurrent.country,
    currentLat: state.selectedCurrent.lat,
    currentLng: state.selectedCurrent.lng,
    currentFlag: state.selectedCurrent.flag,
    currentTimeZone: state.selectedCurrent.tz,
    homeCity: state.selectedHome.city,
    homeCountry: state.selectedHome.country,
    homeLat: state.selectedHome.lat,
    homeLng: state.selectedHome.lng,
    homeFlag: state.selectedHome.flag,
    homeTimeZone: state.selectedHome.tz,
    returnDate: state.returnDate,
    reason: state.reason,
    theme: state.theme,
    soundEnabled: true,
    volume: 0.04,
    onboardingComplete: true,
    createdAt: new Date().toISOString()
  });
  location.href = './index.html';
}

nextButton.addEventListener('click', () => {
  const currentStep = steps[state.index];
  if (currentStep === 'return') {
    state.returnDate = `${stage.querySelector('#date-input').value}T${stage.querySelector('#time-input').value}`;
  }
  if (currentStep === 'personalize') {
    state.name = stage.querySelector('#name-input').value.trim();
  }
  if (!validateStep()) return;
  if (state.index === steps.length - 1) {
    finalize();
    return;
  }
  state.index += 1;
  renderStep();
});

backButton.addEventListener('click', () => {
  state.index = Math.max(0, state.index - 1);
  renderStep();
});

renderStep();
