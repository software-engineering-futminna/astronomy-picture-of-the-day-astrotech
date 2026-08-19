// ---- NASA API Key ----
const NASA_API_KEY = '34w19JWVxuaHZRoZVvcG7jXIMV9CldtMouzzxgaF';

// ---- Grab elements ----
const dateInput = document.getElementById('dateInput');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const mediaFrame = document.getElementById('mediaFrame');
const cardBody = document.getElementById('cardBody');
const entryDate = document.getElementById('entryDate');
const entryTitle = document.getElementById('entryTitle');
const entryExplanation = document.getElementById('entryExplanation');
const saveBtn = document.getElementById('saveBtn');
const favoritesContainer = document.getElementById('favoritesContainer');

// ---- Setup ----
const FIRST_APOD_DATE = '1995-06-16'; // APOD's very first entry
let currentEntry = null; 

function getTodayString() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

dateInput.min = FIRST_APOD_DATE;
dateInput.max = getTodayString();
dateInput.value = getTodayString();

// ---- FEAT-02: Date navigation ----
function changeDateByOneDay(direction) {
  const current = new Date(dateInput.value + 'T00:00:00');

  current.setDate(current.getDate() + direction);

  const year = current.getFullYear();
  const month = String(current.getMonth() + 1).padStart(2, '0');
  const day = String(current.getDate()).padStart(2, '0');

  const newDate = `${year}-${month}-${day}`;

  // Don't go before the first APOD or after today
  if (newDate < FIRST_APOD_DATE || newDate > getTodayString()) {
    return;
  }

  dateInput.value = newDate;
  fetchApod(newDate);
}

prevBtn.addEventListener('click', () => changeDateByOneDay(-1));
nextBtn.addEventListener('click', () => changeDateByOneDay(1));

dateInput.addEventListener('change', () => {
  fetchApod(dateInput.value);
});

// ---- FEAT-03: Live API fetch ----
async function fetchApod(date) {
  mediaFrame.innerHTML = '<p class="status-message">Loading...</p>';
  cardBody.style.display = 'none';

  const key = NASA_API_KEY;
  const url = `https://api.nasa.gov/planetary/apod?api_key=${key}&date=${date}`;

  try {
    const response = await fetch(url);

    // ---- FEAT-04: Edge-case handling ----
    if (!response.ok) {
      throw new Error(
        'Unable to load this APOD. Please check your API key, API limit, or selected date.'
      );
    }

    const data = await response.json();

    currentEntry = data;
    showEntry(data);

  } catch (error) {
    currentEntry = null;

    mediaFrame.innerHTML = `
      <p class="status-message error">${error.message}</p>
    `;
  }
}

function showEntry(data) {
  // Show either an image or a video, depending on media_type
  if (data.media_type === 'image') {
    mediaFrame.innerHTML = `
      <img src="${data.url}" alt="${data.title}">
    `;
  } else if (data.media_type === 'video') {
    mediaFrame.innerHTML = `
    <p class="status-message error">
        This APOD entry contains a video instead of an image.
        Please select another date.
      </p>
      <iframe src="${data.url}" allowfullscreen></iframe>
    `;
  } else {
    mediaFrame.innerHTML = `
      <p class="status-message">
        This entry has no image to display.
      </p>
    `;
  }

  entryDate.textContent = data.date;
  entryTitle.textContent = data.title;
  entryExplanation.textContent = data.explanation;

  cardBody.style.display = 'block';

  updateSaveButton();
}

// ---- FEAT-05: Favorites persistence (localStorage) ----
function getFavorites() {
  const stored = localStorage.getItem('apodFavorites');

  return stored ? JSON.parse(stored) : [];
}

function saveFavorites(list) {
  localStorage.setItem('apodFavorites', JSON.stringify(list));
}

function isSaved(date) {
  return getFavorites().some(fav => fav.date === date);
}

function toggleSaveFavorite() {
  if (!currentEntry) return;

  let favorites = getFavorites();

  if (isSaved(currentEntry.date)) {
    // Remove it
    favorites = favorites.filter(
      fav => fav.date !== currentEntry.date
    );
  } else {
    // Add it
    favorites.unshift({
      date: currentEntry.date,
      title: currentEntry.title,
      image: currentEntry.media_type === 'image'
        ? currentEntry.url
        : null
    });
  }

  saveFavorites(favorites);
  updateSaveButton();
  renderFavorites();
}

saveBtn.addEventListener('click', toggleSaveFavorite);

function updateSaveButton() {
  if (!currentEntry) return;

  const saved = isSaved(currentEntry.date);

  saveBtn.textContent = saved
    ? '\u2605 Saved to Favorites'
    : '\u2606 Save to Favorites';

  saveBtn.classList.toggle('saved', saved);
}

function renderFavorites() {
  const favorites = getFavorites();

  if (favorites.length === 0) {
    favoritesContainer.innerHTML =
      '<p class="empty-message">No favorites saved yet.</p>';

    return;
  }

  let html = '<div class="favorites-grid">';

  favorites.forEach(fav => {
    html += `
      <div class="favorite-item" data-date="${fav.date}">
        ${fav.image
          ? `<img src="${fav.image}" alt="${fav.title}">`
          : ''
        }

        <div class="fav-info">
          <div class="fav-date">${fav.date}</div>
          <div>${fav.title}</div>
        </div>
      </div>
    `;
  });

  html += '</div>';

  favoritesContainer.innerHTML = html;

  // Clicking a favorite jumps back to that date
  document.querySelectorAll('.favorite-item').forEach(item => {
    item.addEventListener('click', () => {
      const date = item.getAttribute('data-date');

      dateInput.value = date;
      fetchApod(date);

      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    });
  });
}

// ---- FEAT-01: Daily auto-load ----
fetchApod(dateInput.value);
renderFavorites();