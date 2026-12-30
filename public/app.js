const state = { games: [], loans: [], selectedGames: [], gamesLoaded: false, books: [], bookLoans: [], selectedBooks: [], pedagogyBooks: [], pedagogyLoans: [], selectedPedagogy: [], pedagogyLoaded: false, pedagogyLoading: false, scienceEquipment: [], scienceLoans: [], selectedScience: [], equipment: [], digitalLoans: [], selectedEquipment: [], epsEquipment: [], epsLoans: [], selectedEps: [], collection: 'games', month: new Date(), manager: false };
let loansRefreshInFlight = false;
const $ = (selector) => document.querySelector(selector);
const iso = (date) => { const local = new Date(date); local.setMinutes(local.getMinutes() - local.getTimezoneOffset()); return local.toISOString().slice(0, 10); };
const formatDate = (value) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full' }).format(new Date(`${value}T12:00:00`));
const escapeHtml = (value) => String(value ?? '').replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);
const normalizeSearchText = (value) => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('fr-FR');
const sortAlphabetically = (items, field) => [...items].sort((first, second) =>
  String(first[field] ?? '').localeCompare(String(second[field] ?? ''), 'fr', { sensitivity: 'base', numeric: true }));
function filterInventoryRows(inputId, bodyId, emptyId, additionalFilter = () => true) {
  const query = normalizeSearchText($(`#${inputId}`).value);
  let visibleCount = 0;
  document.querySelectorAll(`#${bodyId} tr`).forEach((row) => {
    const matches = normalizeSearchText(row.dataset.searchKey).includes(query) && additionalFilter(row);
    row.hidden = !matches;
    if (matches) visibleCount += 1;
  });
  $(`#${emptyId}`).hidden = visibleCount > 0;
}
function addAlphabeticalSearch(viewId, inputId, bodyId, emptyId, emptyMessage, onInput) {
  const panel = $(`#${viewId} .table-panel`);
  const table = panel.querySelector('.table-wrap');
  const label = document.createElement('label');
  label.className = 'series-search';
  label.htmlFor = inputId;
  label.append('Rechercher par nom (première colonne)');
  const input = document.createElement('input');
  input.id = inputId;
  input.type = 'search';
  input.autocomplete = 'off';
  input.placeholder = 'Saisir un nom';
  label.append(input);
  const empty = document.createElement('p');
  empty.id = emptyId;
  empty.className = 'no-search-results';
  empty.setAttribute('role', 'status');
  empty.textContent = emptyMessage;
  empty.hidden = true;
  table.before(label);
  table.after(empty);
  input.addEventListener('input', onInput || (() => filterInventoryRows(inputId, bodyId, emptyId)));
}
for (const [view, body, text] of [
  ['digital-view', 'digital-body', 'Aucun équipement ne correspond à la recherche.'],
  ['eps-view', 'eps-body', 'Aucun matériel EPS ne correspond à la recherche.'],
  ['pedagogy-view', 'pedagogy-body', 'Aucun livre pédagogique ne correspond à la recherche.'],
  ['science-view', 'science-body', 'Aucun matériel scientifique ne correspond à la recherche.'],
]) {
  const input = `${body}-search`;
  addAlphabeticalSearch(view, input, body, `${body}-no-results`, text,
    view === 'digital-view' ? filterDigitalEquipmentByType : view === 'science-view' ? filterScience : undefined);
}
const pedagogyCard = document.querySelector('.collection-books');
pedagogyCard.href = '#pedagogie';
pedagogyCard.querySelector('b').insertAdjacentHTML('beforebegin', '<small class="collection-note">Pré-réservation soumise à validation des gestionnaires</small>');
document.querySelector('.collection-science').href = '#sciences';
document.querySelector('.collection-science strong').insertAdjacentHTML('beforebegin', '<small class="collection-note">Un seul matériel par réservation</small>');
const scienceAvailability = document.createElement('div');
scienceAvailability.id = 'science-availability';
scienceAvailability.className = 'book-quantity-fields';
scienceAvailability.hidden = true;
$('#loan-form').querySelector('.primary-button').before(scienceAvailability);
$('#science-view thead tr').insertAdjacentHTML('beforeend', [
  ['Domaine', 'Domaine'], ['Sous_categorie', 'Sous-catégorie'],
].map(([name, label]) => `<th scope="col" data-science-header="${name}" aria-sort="none"><div class="science-header"><span>${label}</span><label class="science-filter-control"><span class="science-filter-arrow" aria-hidden="true">▾</span><select data-science-filter="${name}" aria-label="Filtrer par ${label}"><option value="">Toutes les valeurs</option></select></label><button class="science-sort" type="button" data-science-sort="${name}" aria-label="Trier par ${label} de A à Z">A–Z</button></div><span class="science-filter-current" hidden></span></th>`).join(''));
const scienceTableWrap = $('#science-view .table-wrap');
const scienceTopScroll = document.createElement('div');
scienceTopScroll.className = 'science-top-scroll';
scienceTopScroll.tabIndex = 0;
scienceTopScroll.setAttribute('role', 'region');
scienceTopScroll.setAttribute('aria-label', 'Défilement horizontal du tableau Sciences');
const scienceScrollTrack = document.createElement('div');
scienceTopScroll.append(scienceScrollTrack);
scienceTableWrap.before(scienceTopScroll);
scienceTopScroll.addEventListener('scroll', () => { scienceTableWrap.scrollLeft = scienceTopScroll.scrollLeft; });
scienceTableWrap.addEventListener('scroll', () => { scienceTopScroll.scrollLeft = scienceTableWrap.scrollLeft; });
const scienceScrollResize = new ResizeObserver(() => {
  scienceScrollTrack.style.width = `${scienceTableWrap.scrollWidth}px`;
  scienceTopScroll.scrollLeft = scienceTableWrap.scrollLeft;
});
scienceScrollResize.observe(scienceTableWrap);
scienceScrollResize.observe(scienceTableWrap.querySelector('table'));

const seriesFields = [
  ['Cycle_principal', 'Cycle principal'], ['C1', 'Cycle 1'], ['C2', 'Cycle 2'], ['C3', 'Cycle 3'],
  ['Genre_litteraire', 'Genre littéraire'], ['Categorie_Thematique', 'Catégorie / thématique'],
  ['Mots_cles_pistes', 'Mots clés / pistes'],
];
const normalizeSeriesSearchText = (value) => normalizeSearchText(value).replace(/\s+/g, ' ');
const seriesKeywordLabel = document.createElement('label');
seriesKeywordLabel.className = 'series-search';
seriesKeywordLabel.htmlFor = 'series-keyword-search';
seriesKeywordLabel.innerHTML = 'Rechercher par mots-clés<input id="series-keyword-search" type="search" autocomplete="off" placeholder="Un ou plusieurs mots">';
$('#series-author-search').parentElement.after(seriesKeywordLabel);
const seriesKeywordWarning = document.createElement('p');
seriesKeywordWarning.className = 'series-field-warning';
seriesKeywordWarning.setAttribute('role', 'status');
seriesKeywordWarning.hidden = true;
seriesKeywordLabel.after(seriesKeywordWarning);
const seriesCycleFields = [['Cycle_principal', 'Cycle'], ['C1', 'C1'], ['C2', 'C2'], ['C3', 'C3']];
$('#series-view thead tr').insertAdjacentHTML('beforeend', seriesCycleFields.map(([, label]) => `<th scope="col">${label}</th>`).join(''));
$('#series-body .loading').colSpan = 9;
const seriesCycleFilter = document.createElement('fieldset');
seriesCycleFilter.className = 'series-cycle-filter';
seriesCycleFilter.innerHTML = '<legend>Rechercher par cycle</legend><label><input type="checkbox" value="C1"> Cycle 1</label><label><input type="checkbox" value="C2"> Cycle 2</label><label><input type="checkbox" value="C3"> Cycle 3</label>';
seriesKeywordWarning.after(seriesCycleFilter);
const seriesCycleWarning = document.createElement('p');
seriesCycleWarning.className = 'series-field-warning';
seriesCycleWarning.setAttribute('role', 'status');
seriesCycleWarning.hidden = true;
seriesCycleFilter.after(seriesCycleWarning);
seriesCycleFilter.addEventListener('change', filterBooks);

const seriesSuggestions = [
  ['series-title-search', (book) => [book.Titre]],
  ['series-author-search', (book) => [book.Auteur]],
  ['series-keyword-search', (book) => typeof book.Mots_cles_pistes === 'string' ? book.Mots_cles_pistes.split(/[;,]/) : []],
].map(([id, valuesForBook]) => {
  const input = $(`#${id}`);
  const list = document.createElement('div');
  const wrapper = document.createElement('div');
  wrapper.className = 'series-suggestion-wrap';
  wrapper.dataset.field = id;
  list.id = `${id}-suggestions`;
  list.className = 'series-suggestions';
  list.setAttribute('role', 'listbox');
  list.hidden = true;
  const label = input.parentElement;
  label.before(wrapper);
  wrapper.append(label, list);
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-expanded', 'false');
  const suggestion = { input, list, valuesForBook, values: [], matches: [], active: -1 };
  input.addEventListener('focus', () => renderSeriesSuggestions(suggestion));
  input.addEventListener('click', () => { if (list.hidden) renderSeriesSuggestions(suggestion); });
  input.addEventListener('input', () => { if (document.activeElement === input) renderSeriesSuggestions(suggestion); });
  input.addEventListener('blur', () => closeSeriesSuggestions(suggestion));
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeSeriesSuggestions(suggestion);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (list.hidden) renderSeriesSuggestions(suggestion);
      if (!suggestion.matches.length) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      suggestion.active = suggestion.active < 0
        ? (step > 0 ? 0 : suggestion.matches.length - 1)
        : (suggestion.active + step + suggestion.matches.length) % suggestion.matches.length;
      [...list.children].forEach((option, index) => option.setAttribute('aria-selected', String(index === suggestion.active)));
      const active = list.children[suggestion.active];
      input.setAttribute('aria-activedescendant', active.id);
      active.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter' && !list.hidden && suggestion.active >= 0) {
      event.preventDefault();
      selectSeriesSuggestion(suggestion, suggestion.active);
    }
  });
  list.addEventListener('mousedown', (event) => event.preventDefault());
  list.addEventListener('click', (event) => {
    const option = event.target.closest('[role="option"]');
    if (option) {
      event.preventDefault();
      selectSeriesSuggestion(suggestion, Number(option.dataset.index));
    }
  });
  return suggestion;
});

function closeSeriesSuggestions(suggestion) {
  suggestion.list.hidden = true;
  suggestion.input.setAttribute('aria-expanded', 'false');
  suggestion.input.removeAttribute('aria-activedescendant');
  suggestion.active = -1;
}
function renderSeriesSuggestions(suggestion) {
  const query = normalizeSeriesSearchText(suggestion.input.value);
  suggestion.matches = suggestion.values.filter((value) => normalizeSeriesSearchText(value).includes(query));
  suggestion.active = -1;
  suggestion.input.removeAttribute('aria-activedescendant');
  suggestion.list.replaceChildren(...suggestion.matches.map((value, index) => {
    const option = document.createElement('div');
    option.id = `${suggestion.list.id}-${index}`;
    option.dataset.index = index;
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', 'false');
    option.textContent = value;
    return option;
  }));
  suggestion.list.hidden = suggestion.matches.length === 0;
  suggestion.input.setAttribute('aria-expanded', String(!suggestion.list.hidden));
}
function selectSeriesSuggestion(suggestion, index) {
  suggestion.input.value = suggestion.matches[index];
  suggestion.input.dispatchEvent(new Event('input', { bubbles: true }));
  closeSeriesSuggestions(suggestion);
}
function updateSeriesSuggestions() {
  seriesSuggestions.forEach((suggestion) => {
    const wasEmpty = suggestion.values.length === 0;
    const unique = new Map();
    state.books.flatMap(suggestion.valuesForBook).forEach((value) => {
      if (typeof value !== 'string' || !value.trim()) return;
      const text = value.trim().replace(/\s+/g, ' ');
      const key = normalizeSeriesSearchText(text);
      if (!unique.has(key)) unique.set(key, text);
    });
    suggestion.values = [...unique.values()].sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base', numeric: true }));
    if (document.activeElement === suggestion.input && (wasEmpty || !suggestion.list.hidden)) renderSeriesSuggestions(suggestion);
  });
}
function seriesCycleCell(book, name) {
  if (!Object.hasOwn(book, name)) return `<span class="series-field-warning">Colonne ${name} introuvable.</span>`;
  const value = book[name];
  return escapeHtml(value == null || value === '' ? '—' : typeof value === 'object' ? JSON.stringify(value) : value);
}
function updateSeriesCycleCells(book) {
  const row = $(`#series-body tr[data-book-id="${book.id}"]`);
  if (row) seriesCycleFields.forEach(([name]) => { row.querySelector(`[data-book-cycle="${name}"]`).innerHTML = seriesCycleCell(book, name); });
}
const seriesTableWrap = $('#series-view .table-wrap');
const seriesTopScroll = document.createElement('div');
seriesTopScroll.className = 'series-top-scroll';
seriesTopScroll.tabIndex = 0;
seriesTopScroll.setAttribute('role', 'region');
seriesTopScroll.setAttribute('aria-label', 'Défilement horizontal du tableau des séries');
const seriesScrollTrack = document.createElement('div');
seriesTopScroll.append(seriesScrollTrack);
seriesTableWrap.before(seriesTopScroll);
seriesTopScroll.addEventListener('scroll', () => { seriesTableWrap.scrollLeft = seriesTopScroll.scrollLeft; });
seriesTableWrap.addEventListener('scroll', () => { seriesTopScroll.scrollLeft = seriesTableWrap.scrollLeft; });
const seriesScrollResize = new ResizeObserver(() => {
  seriesScrollTrack.style.width = `${seriesTableWrap.scrollWidth}px`;
  seriesTopScroll.scrollLeft = seriesTableWrap.scrollLeft;
});
seriesScrollResize.observe(seriesTableWrap);
seriesScrollResize.observe(seriesTableWrap.querySelector('table'));
for (const id of ['series-title-search', 'series-author-search', 'series-keyword-search']) {
  $(`#${id}`).addEventListener('input', filterBooks);
}
const seriesDetails = document.createElement('div');
seriesDetails.className = 'modal-backdrop';
seriesDetails.hidden = true;
seriesDetails.innerHTML = '<div class="modal series-details-modal" role="dialog" aria-modal="true" aria-labelledby="series-details-title"><button class="modal-close" type="button" aria-label="Fermer">×</button><p class="eyebrow">Inventaire livres albums</p><h2 id="series-details-title"></h2><form><div class="series-details-fields"></div><p class="form-error" role="alert"></p><button class="primary-button" type="submit">Enregistrer les modifications</button></form></div>';
document.body.append(seriesDetails);
seriesDetails.querySelector('.modal-close').addEventListener('click', () => { seriesDetails.hidden = true; });
seriesDetails.addEventListener('click', (event) => { if (event.target === seriesDetails) seriesDetails.hidden = true; });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') seriesDetails.hidden = true; });

function openSeriesDetails(book) {
  const form = seriesDetails.querySelector('form');
  const original = {};
  seriesDetails.querySelector('#series-details-title').textContent = book.Titre;
  seriesDetails.querySelector('.form-error').textContent = '';
  form.querySelector('button[type="submit"]').hidden = !state.manager;
  form.querySelector('.series-details-fields').innerHTML = seriesFields.map(([name, label]) => {
    if (!Object.hasOwn(book, name)) return `<label>${label}<span class="series-field-warning">Colonne Grist introuvable : ${name}</span></label>`;
    const value = book[name];
    original[name] = value;
    if (name === 'Mots_cles_pistes') {
      if (value != null && typeof value !== 'string') return `<label>${label}<span class="series-field-warning">Type Grist incompatible ; modification indisponible.</span></label>`;
      return `<label>${label}<textarea name="${name}" rows="3" ${state.manager ? '' : 'readonly'} placeholder="Mots-clés ou pistes séparés par des virgules">${escapeHtml(value)}</textarea></label>`;
    }
    if (value != null && value !== '' && !['string', 'number', 'boolean'].includes(typeof value)) {
      return `<label>${label}<span class="series-field-warning">Valeur : ${escapeHtml(JSON.stringify(value))}. Type Grist incompatible ; modification indisponible.</span></label>`;
    }
    const choices = [...new Map(state.books.map((item) => item[name])
      .filter((item) => ['string', 'number', 'boolean'].includes(typeof item) && item !== '')
      .map((item) => [JSON.stringify(item), item])).values()]
      .sort((a, b) => String(a).localeCompare(String(b), 'fr'));
    const options = choices.map((item) => `<option value="${escapeHtml(JSON.stringify(item))}" ${JSON.stringify(item) === JSON.stringify(value) ? 'selected' : ''}>${escapeHtml(item)}</option>`).join('');
    return `<label>${label}<select name="${name}" ${state.manager ? '' : 'disabled'}><option value="" ${value == null || value === '' ? 'selected' : ''} disabled>${choices.length ? 'Non renseigné' : 'Aucune valeur dans le catalogue'}</option>${options}</select></label>`;
  }).join('');
  form.onsubmit = async (event) => {
    event.preventDefault();
    const fields = {};
    const previous = {};
    for (const [name] of seriesFields) {
      const control = form.elements.namedItem(name);
      if (!control || control.disabled) continue;
      const value = name === 'Mots_cles_pistes' ? control.value : control.value ? JSON.parse(control.value) : original[name];
      if (JSON.stringify(value) !== JSON.stringify(original[name]) && !(name === 'Mots_cles_pistes' && original[name] == null && value === '')) {
        fields[name] = value;
        previous[name] = original[name];
      }
    }
    if (!Object.keys(fields).length) { seriesDetails.hidden = true; return; }
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    seriesDetails.querySelector('.form-error').textContent = '';
    try {
      const response = await fetch('/api/books', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: book.id, fields, original: previous }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || 'Enregistrement impossible.');
      const current = state.books.find((item) => item.id === book.id);
      if (current) {
        Object.assign(current, fields);
        updateSeriesCycleCells(current);
        updateSeriesSuggestions();
      }
      filterBooks();
      seriesDetails.hidden = true;
      showToast('Fiche enregistrée dans Grist.');
    } catch (error) {
      seriesDetails.querySelector('.form-error').textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  };
  seriesDetails.hidden = false;
  seriesDetails.querySelector('.modal-close').focus();
}

async function loadGames() {
  const [gamesResponse, loansResponse] = await Promise.all([fetch('/api/games'), fetch('/api/loans')]);
  if (!gamesResponse.ok || !loansResponse.ok) throw new Error('Impossible de charger les données Grist.');
  state.games = sortAlphabetically(await gamesResponse.json(), 'Titre');
  state.loans = await loansResponse.json();
  loadSchools();
  for (const [selector, field] of [['#game-category', 'Categorie'], ['#game-subcategory', 'sous_categorie']]) {
    const select = $(selector);
    const selected = select.value;
    const values = [...new Set(state.games.map((game) => game[field]).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'fr'));
    select.innerHTML = select.options[0].outerHTML + values.map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join('');
    select.value = values.includes(selected) ? selected : '';
  }
  $('#games-body').innerHTML = state.games.map((game) => {
    const selected = state.selectedGames.some((item) => item.id === game.id);
    return `<tr data-game-id="${game.id}" data-search-key="${escapeHtml(game.Titre)}" data-category="${escapeHtml(game.Categorie)}" data-subcategory="${escapeHtml(game.sous_categorie)}"${selected ? ' class="selected"' : ''}><td class="selection-cell"><input type="checkbox" aria-label="Sélectionner ${escapeHtml(game.Titre)}"${selected ? ' checked' : ''}></td><td><strong>${escapeHtml(game.Titre)}</strong></td><td>${escapeHtml(game.Categorie) || '—'}</td><td>${escapeHtml(game.sous_categorie) || '—'}</td><td>${escapeHtml(game.Edition) || '—'}</td><td>${escapeHtml(game.Armoire) || '—'}</td></tr>`;
  }).join('');
  document.querySelectorAll('#games-body tr').forEach((row) => { row.addEventListener('click', () => toggleGame(Number(row.dataset.gameId))); const checkbox = row.querySelector('input'); checkbox.addEventListener('click', (event) => event.stopPropagation()); checkbox.addEventListener('change', () => toggleGame(Number(row.dataset.gameId))); });
  state.gamesLoaded = true;
  filterGames();
}
function filterGames() {
  if (!state.gamesLoaded) return;
  const search = normalizeSearchText($('#game-search').value);
  const category = $('#game-category').value;
  const subcategory = $('#game-subcategory').value;
  let visible = 0;
  document.querySelectorAll('#games-body tr[data-game-id]').forEach((row) => {
    row.hidden = !normalizeSearchText(row.dataset.searchKey).includes(search)
      || (category && row.dataset.category !== category)
      || (subcategory && row.dataset.subcategory !== subcategory);
    if (!row.hidden) visible += 1;
  });
  $('#game-count').textContent = `${visible} jeu${visible > 1 ? 'x' : ''}`;
  $('#games-no-results').hidden = visible > 0;
}
$('#game-search').addEventListener('input', filterGames);
$('#game-category').addEventListener('change', filterGames);
$('#game-subcategory').addEventListener('change', filterGames);
function ensureManagerBookingsModal() {
  let modal = $('#manager-bookings-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'manager-bookings-modal';
    modal.className = 'modal-backdrop';
    modal.hidden = true;
    modal.innerHTML = '<div class="modal manage-modal" role="dialog" aria-modal="true"><button class="modal-close" type="button" aria-label="Fermer">×</button><p class="eyebrow">Espace gestionnaire</p><h2>Réservations jeux et livres / albums</h2><label class="digital-type-filter" for="manager-booking-type">Filtrer par type<select id="manager-booking-type"><option value="">Tous les types</option><option value="games">Jeux</option><option value="books">Livres / albums</option></select></label><div id="manager-bookings-list"></div></div>';
    modal.querySelector('.modal-close').addEventListener('click', () => { modal.hidden = true; });
    modal.addEventListener('click', (event) => { if (event.target === modal) modal.hidden = true; });
    modal.querySelector('#manager-booking-type').addEventListener('change', () => {
      const selectedType = modal.querySelector('#manager-booking-type').value;
      const rows = [...modal.querySelectorAll('#manager-bookings-list tbody tr')];
      let visibleCount = 0;
      rows.forEach((row) => {
        row.hidden = selectedType !== '' && row.dataset.collection !== selectedType;
        if (!row.hidden) visibleCount += 1;
      });
      const table = modal.querySelector('#manager-bookings-list table');
      const emptyMessage = modal.querySelector('#manager-bookings-empty');
      if (table) table.closest('.table-wrap').hidden = visibleCount === 0;
      if (emptyMessage) {
        emptyMessage.hidden = visibleCount > 0;
        emptyMessage.textContent = rows.length && selectedType
          ? `Aucune réservation de ${selectedType === 'games' ? 'jeux' : 'livres / albums'}.`
          : 'Aucune réservation de jeu ou de livre / album.';
      }
    });
    document.body.append(modal);
  }
  return modal;
}
async function loadManagerBookings() {
  const updates = [];
  if (!state.games.length) updates.push(loadGames());
  else updates.push(fetch('/api/loans', { cache: 'no-store' }).then(async (response) => {
    if (!response.ok) throw new Error('Impossible de charger les réservations de jeux.');
    state.loans = await response.json();
  }));
  if (!state.books.length) updates.push(loadBooks());
  else updates.push(fetch('/api/book-loans', { cache: 'no-store' }).then(async (response) => {
    if (!response.ok) throw new Error('Impossible de charger les réservations de livres et albums.');
    state.bookLoans = await response.json();
  }));
  await Promise.all(updates);
}
function openManagerBooking(booking) {
  state.collection = booking.collection;
  state.month = new Date(`${booking.loan_date}T12:00:00`);
  state.selectedGames = booking.collection === 'games'
    ? state.games.filter((game) => booking.entries.some((loan) => loan.game_id === Number(game.id)))
    : [];
  state.selectedBooks = booking.collection === 'books'
    ? booking.entries.map((loan) => {
      const book = state.books.find((item) => item.id === loan.book_id);
      return book ? { ...book, requested_quantity: loan.quantity } : null;
    }).filter(Boolean)
    : [];
  const targetHash = booking.collection === 'books' ? '#series' : '#jeux';
  if (location.hash !== targetHash) location.hash = targetHash;
  route();
  if (booking.collection === 'games') {
    document.querySelectorAll('#games-body tr').forEach((row) => {
      const selected = state.selectedGames.some((game) => game.id === Number(row.dataset.gameId));
      row.classList.toggle('selected', selected);
      row.querySelector('input').checked = selected;
    });
    $('#empty-calendar').hidden = !state.selectedGames.length;
    $('#calendar-content').hidden = !state.selectedGames.length;
    if (state.selectedGames.length) {
      $('#selected-game').textContent = state.selectedGames.map((game) => game.Titre).join(' + ');
      renderCalendar();
    }
  } else {
    document.querySelectorAll('#series-body tr').forEach((row) => {
      const selected = state.selectedBooks.some((book) => book.id === Number(row.dataset.bookId));
      row.classList.toggle('selected', selected);
      row.querySelector('input[type="checkbox"]').checked = selected;
      const book = state.selectedBooks.find((item) => item.id === Number(row.dataset.bookId));
      const quantity = row.querySelector('.book-quantity-input');
      if (book && quantity) quantity.value = book.requested_quantity;
    });
    $('#series-empty-calendar').hidden = !state.selectedBooks.length;
    $('#series-calendar-content').hidden = !state.selectedBooks.length;
    if (state.selectedBooks.length) {
      $('#series-selected').textContent = state.selectedBooks.map((book) => book.Titre).join(' + ');
      renderSeriesCalendar();
    }
  }
  const date = booking.loan_date > iso(new Date()) ? booking.loan_date : iso(new Date());
  openManageModal(date, booking.id);
}
async function showManagerBookings() {
  const modal = ensureManagerBookingsModal();
  const list = modal.querySelector('#manager-bookings-list');
  list.innerHTML = '<p class="modal-note">Chargement des réservations…</p>';
  modal.hidden = false;
  try {
    await loadManagerBookings();
    const bookings = [...allBookings('games'), ...allBookings('books')]
      .sort((first, second) => second.loan_date.localeCompare(first.loan_date));
    modal.querySelector('#manager-booking-type').value = '';
    if (!bookings.length) {
      list.innerHTML = '<p class="modal-note" id="manager-bookings-empty">Aucune réservation de jeu ou de livre / album.</p>';
      return;
    }
    list.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Collection</th><th>Ressources</th><th>Emprunteur</th><th>Période</th><th></th></tr></thead><tbody>${bookings.map((booking, index) => {
      const resources = bookingResources(booking).map(escapeHtml).join(', ');
      return `<tr data-collection="${booking.collection}"><td>${booking.collection === 'books' ? 'Livres / albums' : 'Jeux'}</td><td>${resources}</td><td>${escapeHtml(booking.first_name)} ${escapeHtml(booking.name)}</td><td>Du ${formatDate(booking.loan_date)} au ${formatDate(booking.return_date)}</td><td><button class="secondary-button" data-manager-booking="${index}" type="button">Gérer</button></td></tr>`;
    }).join('')}</tbody></table></div><p class="modal-note" id="manager-bookings-empty" hidden></p>`;
    list.querySelectorAll('[data-manager-booking]').forEach((button) => button.addEventListener('click', () => {
      const booking = bookings[Number(button.dataset.managerBooking)];
      if (booking) {
        modal.hidden = true;
        openManagerBooking(booking);
      }
    }));
  } catch (error) {
    list.innerHTML = `<p class="form-error">${escapeHtml(error.message)}</p>`;
  }
}
async function loadDigital() {
  const [inventoryResponse, loansResponse] = await Promise.all([
    fetch('/api/digital-equipment', { cache: 'no-store' }),
    fetch('/api/digital-loans', { cache: 'no-store' }),
  ]);
  if (!inventoryResponse.ok || !loansResponse.ok) {
    const failedResponse = !loansResponse.ok ? loansResponse : inventoryResponse;
    const detail = await failedResponse.json().catch(() => ({}));
    throw new Error(detail.detail || 'Impossible de charger l’inventaire et les pré-réservations numériques.');
  }
  state.equipment = sortAlphabetically(await inventoryResponse.json(), 'Equipement');
  state.digitalLoans = await loansResponse.json();
  updatePendingReservationsButton();
  loadSchools();
  $('#digital-count').textContent = `${state.equipment.length} équipement${state.equipment.length > 1 ? 's' : ''}`;
  const typeFilter = $('#digital-type-filter');
  const selectedType = typeFilter.value;
  const types = [...new Set(state.equipment.map((item) => String(item.Type ?? '').trim()).filter(Boolean))]
    .sort((first, second) => first.localeCompare(second, 'fr'));
  typeFilter.replaceChildren(new Option('Tous les types', ''), ...types.map((type) => new Option(type, type)));
  if (types.includes(selectedType)) typeFilter.value = selectedType;
  if (!typeFilter.dataset.bound) {
    typeFilter.addEventListener('change', filterDigitalEquipmentByType);
    typeFilter.dataset.bound = 'true';
  }
  $('#digital-body').innerHTML = state.equipment.map((item) => `<tr data-equipment-id="${item.id}" data-search-key="${escapeHtml(item.Equipement)}"><td class="selection-cell"><input type="radio" name="digital-equipment" aria-label="Sélectionner ${escapeHtml(item.Equipement)}"></td><td><strong>${escapeHtml(item.Equipement)}</strong></td><td>${escapeHtml(item.Marque) || '—'}</td><td>${escapeHtml(item.Type) || '—'}</td><td>${escapeHtml(item.quantity)}</td><td class="digital-remaining">${escapeHtml(item.available_quantity)}</td></tr>`).join('');
  filterDigitalEquipmentByType();
  document.querySelectorAll('#digital-body tr').forEach((row) => {
    row.addEventListener('click', (event) => { if (!event.target.closest('input')) toggleEquipment(Number(row.dataset.equipmentId)); });
    const radio = row.querySelector('input[type="radio"]');
    radio.addEventListener('click', (event) => event.stopPropagation());
    radio.addEventListener('change', () => toggleEquipment(Number(row.dataset.equipmentId)));
  });
}
function filterDigitalEquipmentByType() {
  const selectedType = $('#digital-type-filter').value;
  const search = normalizeSearchText($('#digital-body-search').value);
  let visibleCount = 0;
  document.querySelectorAll('#digital-body tr').forEach((row) => {
    const matches = (!selectedType || row.children[3].textContent.trim() === selectedType)
      && normalizeSearchText(row.dataset.searchKey).includes(search);
    row.hidden = !matches;
    if (matches) visibleCount += 1;
  });
  $('#digital-body-no-results').hidden = visibleCount > 0;
}
async function refreshDigitalData() {
  const [inventoryResponse, loansResponse] = await Promise.all([
    fetch('/api/digital-equipment', { cache: 'no-store' }),
    fetch('/api/digital-loans', { cache: 'no-store' }),
  ]);
  if (!inventoryResponse.ok || !loansResponse.ok) throw new Error('Impossible d’actualiser le stock numérique.');
  state.equipment = sortAlphabetically(await inventoryResponse.json(), 'Equipement');
  state.digitalLoans = await loansResponse.json();
  updatePendingReservationsButton();
  document.querySelectorAll('#digital-body tr').forEach((row) => {
    const item = state.equipment.find((equipment) => equipment.id === Number(row.dataset.equipmentId));
    if (item) row.querySelector('.digital-remaining').textContent = item.available_quantity;
  });
}
async function loadEPS() {
  const [inventoryResponse, loansResponse] = await Promise.all([
    fetch('/api/eps-equipment', { cache: 'no-store' }),
    fetch('/api/eps-loans', { cache: 'no-store' }),
  ]);
  if (!inventoryResponse.ok || !loansResponse.ok) {
    const failedResponse = !loansResponse.ok ? loansResponse : inventoryResponse;
    const detail = await failedResponse.json().catch(() => ({}));
    throw new Error(detail.detail || 'Impossible de charger l’inventaire et les pré-réservations EPS.');
  }
  state.epsEquipment = sortAlphabetically(await inventoryResponse.json(), 'Equipement');
  state.epsLoans = await loansResponse.json();
  updatePendingEpsButton();
  loadSchools();
  $('#eps-count').textContent = `${state.epsEquipment.length} équipement${state.epsEquipment.length > 1 ? 's' : ''}`;
  $('#eps-body').innerHTML = state.epsEquipment.map((item) => `<tr data-eps-id="${item.id}" data-search-key="${escapeHtml(item.Equipement)}"><td class="selection-cell"><input type="radio" name="eps-equipment" aria-label="Sélectionner ${escapeHtml(item.Equipement)}" ${item.quantity < 1 ? 'disabled' : ''}></td><td><strong>${escapeHtml(item.Equipement)}</strong></td><td>${escapeHtml(item.quantity)}</td><td class="eps-remaining">${escapeHtml(item.available_quantity)}</td></tr>`).join('');
  filterInventoryRows('eps-body-search', 'eps-body', 'eps-body-no-results');
  document.querySelectorAll('#eps-body tr').forEach((row) => {
    row.addEventListener('click', (event) => { if (!event.target.closest('input')) toggleEps(Number(row.dataset.epsId)); });
    const radio = row.querySelector('input[type="radio"]');
    radio.addEventListener('click', (event) => event.stopPropagation());
    radio.addEventListener('change', () => toggleEps(Number(row.dataset.epsId)));
  });
}
async function refreshEPSData() {
  const [inventoryResponse, loansResponse] = await Promise.all([
    fetch('/api/eps-equipment', { cache: 'no-store' }),
    fetch('/api/eps-loans', { cache: 'no-store' }),
  ]);
  if (!inventoryResponse.ok || !loansResponse.ok) throw new Error('Impossible d’actualiser le stock EPS.');
  state.epsEquipment = sortAlphabetically(await inventoryResponse.json(), 'Equipement');
  state.epsLoans = await loansResponse.json();
  updatePendingEpsButton();
  document.querySelectorAll('#eps-body tr').forEach((row) => {
    const item = state.epsEquipment.find((equipment) => equipment.id === Number(row.dataset.epsId));
    if (item) {
      row.querySelector('.eps-remaining').textContent = item.available_quantity;
      row.querySelector('input').disabled = item.quantity < 1;
    }
  });
}
const scienceFields = [['Domaine', 'Domaine'], ['Sous_categorie', 'Sous-catégorie']];
let scienceLoaded = false;
let scienceSort = { field: 'Equipement', direction: 1 };
const scienceEditor = document.createElement('div');
scienceEditor.className = 'modal-backdrop';
scienceEditor.hidden = true;
scienceEditor.innerHTML = '<div class="modal science-edit-modal" role="dialog" aria-modal="true" aria-labelledby="science-edit-title"><button class="modal-close" type="button" aria-label="Fermer">×</button><p class="eyebrow">Inventaire sciences</p><h2 id="science-edit-title"></h2><form><div class="science-edit-fields"></div><p class="form-error" role="alert"></p><button class="primary-button" type="submit">Enregistrer les modifications</button></form></div>';
document.body.append(scienceEditor);
scienceEditor.querySelector('.modal-close').addEventListener('click', () => { scienceEditor.hidden = true; });
scienceEditor.addEventListener('click', (event) => { if (event.target === scienceEditor) scienceEditor.hidden = true; });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') scienceEditor.hidden = true; });

function scienceFieldOptions(name, selected) {
  const choices = [...new Set(state.scienceEquipment.map((equipment) => equipment[name])
    .filter((value) => typeof value === 'string' && value !== ''))]
    .sort((a, b) => a.localeCompare(b, 'fr'));
  const options = choices.map((value) => `<option value="${escapeHtml(value)}" ${value === selected ? 'selected' : ''}>${escapeHtml(value)}</option>`).join('');
  return `<option value="" disabled ${selected == null || selected === '' ? 'selected' : ''}>${choices.length ? 'Non renseigné' : 'Aucune valeur dans le catalogue'}</option>${options}`;
}
function scienceFieldSelect(item, name, label) {
  if (!Object.hasOwn(item, name) || (item[name] != null && typeof item[name] !== 'string')) {
    return `<span class="science-field-error">Colonne ${name} absente ou incompatible.</span>`;
  }
  return `<select class="science-field" data-field="${name}" aria-label="${label} : ${escapeHtml(item.Equipement)}">${scienceFieldOptions(name, item[name])}</select>`;
}
function updateScienceFilters() {
  scienceFields.forEach(([name]) => {
    const select = $(`#science-view select[data-science-filter="${name}"]`);
    const previous = select.value;
    const values = [...new Set(state.scienceEquipment.map((item) => item[name] ?? '')
      .filter((value) => typeof value === 'string'))].sort((a, b) => a.localeCompare(b, 'fr'));
    select.innerHTML = '<option value="">Toutes les valeurs</option>' + values
      .map((value) => `<option value="${escapeHtml(JSON.stringify(value))}">${escapeHtml(value) || 'Non renseigné'}</option>`).join('');
    select.value = [...select.options].some((option) => option.value === previous) ? previous : '';
    const current = select.closest('th').querySelector('.science-filter-current');
    current.hidden = !select.value;
    current.textContent = select.value ? select.selectedOptions[0].textContent : '';
  });
}
function filterScience() {
  if (!scienceLoaded) return;
  const filters = scienceFields.map(([name]) => [name, $(`#science-view select[data-science-filter="${name}"]`).value]);
  const items = new Map(state.scienceEquipment.map((item) => [item.id, item]));
  const body = $('#science-body');
  const rows = [...body.querySelectorAll('tr[data-science-id]')];
  rows.sort((a, b) => {
    const first = items.get(Number(a.dataset.scienceId));
    const second = items.get(Number(b.dataset.scienceId));
    const comparison = String(first?.[scienceSort.field] ?? '').localeCompare(String(second?.[scienceSort.field] ?? ''), 'fr', { sensitivity: 'base', numeric: true });
    return comparison * scienceSort.direction
      || String(first?.Equipement ?? '').localeCompare(String(second?.Equipement ?? ''), 'fr', { sensitivity: 'base', numeric: true })
      || Number(a.dataset.scienceId) - Number(b.dataset.scienceId);
  });
  body.append(...rows);
  filterInventoryRows('science-body-search', 'science-body', 'science-body-no-results', (row) => {
    const item = items.get(Number(row.dataset.scienceId));
    return Boolean(item) && filters.every(([name, value]) => !value || JSON.stringify(item[name] ?? '') === value);
  });
}
document.querySelectorAll('#science-view [data-science-filter]').forEach((select) => select.addEventListener('change', () => {
  const current = select.closest('th').querySelector('.science-filter-current');
  current.hidden = !select.value;
  current.textContent = select.value ? select.selectedOptions[0].textContent : '';
  filterScience();
}));
document.querySelectorAll('#science-view [data-science-sort]').forEach((button) => button.addEventListener('click', () => {
  const name = button.dataset.scienceSort;
  scienceSort = { field: name, direction: scienceSort.field === name ? -scienceSort.direction : 1 };
  scienceFields.forEach(([field, label]) => {
    const header = $(`#science-view [data-science-header="${field}"]`);
    const sortButton = header.querySelector('[data-science-sort]');
    const active = field === name;
    header.setAttribute('aria-sort', active ? (scienceSort.direction === 1 ? 'ascending' : 'descending') : 'none');
    sortButton.textContent = active && scienceSort.direction === 1 ? 'Z–A' : 'A–Z';
    sortButton.setAttribute('aria-label', `Trier par ${label} ${active && scienceSort.direction === 1 ? 'de Z à A' : 'de A à Z'}`);
  });
  filterScience();
}));
function syncScienceEditing() {
  document.querySelectorAll('#science-body .science-edit').forEach((button) => { button.hidden = !state.manager; });
  if (!state.manager) scienceEditor.hidden = true;
}
function openScienceEditor(id) {
  if (!state.manager) return;
  const item = state.scienceEquipment.find((equipment) => equipment.id === id);
  if (!item) return;
  const form = scienceEditor.querySelector('form');
  const button = form.querySelector('button[type="submit"]');
  if (button.disabled) return;
  const original = Object.fromEntries(scienceFields.filter(([name]) => Object.hasOwn(item, name)).map(([name]) => [name, item[name]]));
  scienceEditor.querySelector('#science-edit-title').textContent = item.Equipement;
  form.querySelector('.science-edit-fields').innerHTML = scienceFields.map(([name, label]) => `<label>${label}${scienceFieldSelect(item, name, label)}</label>`).join('');
  const error = form.querySelector('.form-error');
  error.textContent = '';
  form.onsubmit = async (event) => {
    event.preventDefault();
    const fields = {};
    const previous = {};
    for (const select of form.querySelectorAll('.science-field')) {
      const name = select.dataset.field;
      if (select.value !== (original[name] ?? '')) {
        fields[name] = select.value;
        previous[name] = original[name];
      }
    }
    error.textContent = '';
    if (!Object.keys(fields).length) { scienceEditor.hidden = true; return; }
    button.disabled = true;
    try {
      const response = await fetch('/api/science-equipment', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, fields, original: previous }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || 'Enregistrement impossible.');
      Object.assign(item, fields);
      const row = document.querySelector(`#science-body tr[data-science-id="${item.id}"]`);
      if (row) for (const name of Object.keys(fields)) row.querySelector(`[data-science-value="${name}"]`).textContent = item[name] || '—';
      updateScienceFilters();
      filterScience();
      scienceEditor.hidden = true;
      showToast('Matériel enregistré dans Grist.');
    } catch (failure) {
      error.textContent = failure.message;
    } finally {
      button.disabled = false;
    }
  };
  scienceEditor.hidden = false;
  scienceEditor.querySelector('.modal-close').focus();
}
async function loadScience() {
  const [inventoryResponse, loansResponse] = await Promise.all([
    fetch('/api/science-equipment', { cache: 'no-store' }),
    fetch('/api/science-loans', { cache: 'no-store' }),
  ]);
  if (!inventoryResponse.ok || !loansResponse.ok) {
    const failedResponse = !loansResponse.ok ? loansResponse : inventoryResponse;
    const detail = await failedResponse.json().catch(() => ({}));
    throw new Error(detail.detail || 'Impossible de charger l’inventaire et les réservations de matériel scientifique.');
  }
  state.scienceEquipment = sortAlphabetically(await inventoryResponse.json(), 'Equipement');
  state.scienceLoans = await loansResponse.json();
  scienceLoaded = true;
  loadSchools();
  $('#science-count').textContent = `${state.scienceEquipment.length} matériel${state.scienceEquipment.length > 1 ? 's' : ''}`;
  $('#science-body').innerHTML = state.scienceEquipment.map((item) => `<tr data-science-id="${item.id}" data-search-key="${escapeHtml(item.Equipement)}"><td class="selection-cell"><input type="radio" name="science-equipment" aria-label="Sélectionner ${escapeHtml(item.Equipement)}"></td><td><strong>${escapeHtml(item.Equipement)}</strong></td>${scienceFields.map(([name]) => `<td>${Object.hasOwn(item, name) && (item[name] == null || typeof item[name] === 'string') ? `<span data-science-value="${name}">${escapeHtml(item[name]) || '—'}</span>` : `<span class="science-field-error">Colonne ${name} absente ou incompatible.</span>`}${name === 'Sous_categorie' ? `<button class="secondary-button science-edit" type="button" aria-label="Modifier ${escapeHtml(item.Equipement)}" ${state.manager ? '' : 'hidden'}>Modifier</button>` : ''}</td>`).join('')}</tr>`).join('');
  updateScienceFilters();
  filterScience();
  document.querySelectorAll('#science-body tr').forEach((row) => {
    row.addEventListener('click', (event) => { if (!event.target.closest('input, select, button')) toggleScience(Number(row.dataset.scienceId)); });
    const radio = row.querySelector('input[type="radio"]');
    radio.addEventListener('click', (event) => event.stopPropagation());
    radio.addEventListener('change', () => toggleScience(Number(row.dataset.scienceId)));
    row.querySelector('.science-edit').addEventListener('click', () => openScienceEditor(Number(row.dataset.scienceId)));
  });
}
async function refreshScienceData() {
  const response = await fetch('/api/science-loans', { cache: 'no-store' });
  if (!response.ok) throw new Error('Impossible d’actualiser les réservations de matériel scientifique.');
  state.scienceLoans = await response.json();
}
async function loadBooks() {
  const [booksResponse, loansResponse] = await Promise.all([
    fetch('/api/books', { cache: 'no-store' }),
    fetch('/api/book-loans', { cache: 'no-store' }),
  ]);
  if (!booksResponse.ok || !loansResponse.ok) {
    const failedResponse = !loansResponse.ok ? loansResponse : booksResponse;
    const detail = await failedResponse.json().catch(() => ({}));
    throw new Error(detail.detail || 'Impossible de charger l’inventaire et les réservations des livres et albums.');
  }
  state.books = sortAlphabetically(await booksResponse.json(), 'Titre');
  state.bookLoans = await loansResponse.json();
  loadSchools();
  $('#series-count').textContent = `${state.books.length} série${state.books.length > 1 ? 's' : ''}`;
  $('#series-body').innerHTML = state.books.map((book) => `<tr data-book-id="${book.id}" data-title="${escapeHtml(book.Titre)}" data-author="${escapeHtml(book.Auteur)}"><td class="selection-cell"><input type="checkbox" aria-label="Sélectionner ${escapeHtml(book.Titre)}"></td><td><strong>${escapeHtml(book.Titre)}</strong><button class="secondary-button series-details-button" type="button" aria-label="Voir la fiche de ${escapeHtml(book.Titre)}">Fiche</button></td><td>${escapeHtml(book.Auteur) || '—'}</td><td>${escapeHtml(book.Lieu) || '—'}</td><td><div class="book-quantity"><span>${escapeHtml(book.available_quantity)} disponible(s) / ${escapeHtml(book.quantity)} au total</span><input class="book-quantity-input" type="number" min="1" max="${Math.max(1, Number(book.available_quantity) || 1)}" value="1" ${Number(book.available_quantity) > 0 ? '' : 'disabled'} aria-label="Quantité demandée pour ${escapeHtml(book.Titre)}"></div></td>${seriesCycleFields.map(([name]) => `<td data-book-cycle="${name}">${seriesCycleCell(book, name)}</td>`).join('')}</tr>`).join('');
  updateSeriesSuggestions();
  filterBooks();
  document.querySelectorAll('#series-body tr').forEach((row) => {
    row.addEventListener('click', (event) => { if (!event.target.closest('input, button')) toggleBook(Number(row.dataset.bookId)); });
    row.querySelector('.series-details-button').addEventListener('click', () => {
      const book = state.books.find((item) => item.id === Number(row.dataset.bookId));
      if (book) openSeriesDetails(book);
    });
    const checkbox = row.querySelector('input[type="checkbox"]');
    checkbox.addEventListener('click', (event) => event.stopPropagation());
    checkbox.addEventListener('change', () => toggleBook(Number(row.dataset.bookId)));
    row.querySelector('.book-quantity-input').addEventListener('input', () => {
      const book = state.selectedBooks.find((item) => item.id === Number(row.dataset.bookId));
      if (book) {
        book.requested_quantity = Math.max(1, Number(row.querySelector('.book-quantity-input').value) || 1);
        if (state.collection === 'books') renderSeriesCalendar();
      }
    });
  });
}
async function loadPedagogy() {
  const [inventoryResponse, loansResponse] = await Promise.all([
    fetch('/api/pedagogy-books', { cache: 'no-store' }),
    fetch('/api/pedagogy-loans', { cache: 'no-store' }),
  ]);
  if (!inventoryResponse.ok || !loansResponse.ok) {
    const failedResponse = !loansResponse.ok ? loansResponse : inventoryResponse;
    const detail = await failedResponse.json().catch(() => ({}));
    throw new Error(detail.detail || 'Impossible de charger l’inventaire et les réservations des livres pédagogiques.');
  }
  const [inventory, loans] = await Promise.all([inventoryResponse.json(), loansResponse.json()]);
  state.pedagogyBooks = sortAlphabetically(inventory.books, 'Titre');
  state.pedagogyLoans = loans;
  state.pedagogyLoaded = true;
  loadSchools();
  $('#pedagogy-count').textContent = `${state.pedagogyBooks.length} livre${state.pedagogyBooks.length > 1 ? 's' : ''}`;
  $('#pedagogy-body').innerHTML = state.pedagogyBooks.map((book) => `<tr data-pedagogy-id="${book.id}" data-search-key="${escapeHtml(book.Titre)}"><td class="selection-cell"><input type="radio" name="pedagogy-book" aria-label="Sélectionner ${escapeHtml(book.Titre)}"></td><td><strong>${escapeHtml(book.Titre)}</strong></td><td>${escapeHtml(book.Auteur) || '—'}</td><td>${escapeHtml(book.Edition) || '—'}</td></tr>`).join('');
  filterInventoryRows('pedagogy-body-search', 'pedagogy-body', 'pedagogy-body-no-results');
  updatePendingPedagogyButton();
  document.querySelectorAll('#pedagogy-body tr').forEach((row) => {
    row.addEventListener('click', (event) => { if (!event.target.closest('input')) togglePedagogy(Number(row.dataset.pedagogyId)); });
    const radio = row.querySelector('input[type="radio"]');
    radio.addEventListener('click', (event) => event.stopPropagation());
    radio.addEventListener('change', () => togglePedagogy(Number(row.dataset.pedagogyId)));
  });
}
async function refreshPedagogyData() {
  const response = await fetch('/api/pedagogy-loans', { cache: 'no-store' });
  if (!response.ok) throw new Error('Impossible d’actualiser les réservations des livres pédagogiques.');
  state.pedagogyLoans = await response.json();
  updatePendingPedagogyButton();
}
function filterBooks() {
  const titleQuery = normalizeSeriesSearchText($('#series-title-search').value);
  const authorQuery = normalizeSeriesSearchText($('#series-author-search').value);
  const keywordQuery = normalizeSeriesSearchText($('#series-keyword-search').value);
  const keywords = keywordQuery.split(/[\s,;]+/).filter(Boolean);
  const cycles = [...seriesCycleFilter.querySelectorAll('input:checked')].map((input) => input.value);
  const missingKeywords = state.books.some((book) => !Object.hasOwn(book, 'Mots_cles_pistes')
    || (book.Mots_cles_pistes != null && typeof book.Mots_cles_pistes !== 'string'));
  seriesKeywordWarning.hidden = !missingKeywords;
  seriesKeywordWarning.textContent = missingKeywords ? 'La colonne Grist Mots_cles_pistes est absente ou de type incompatible pour certaines séries.' : '';
  const invalidCycles = state.books.some((book) => ['C1', 'C2', 'C3'].some((name) =>
    !Object.hasOwn(book, name) || (book[name] != null && typeof book[name] !== 'string')));
  seriesCycleWarning.hidden = !invalidCycles;
  seriesCycleWarning.textContent = invalidCycles ? 'Une colonne Grist C1, C2 ou C3 est absente ou de type incompatible pour certaines séries.' : '';
  const booksById = new Map(state.books.map((book) => [book.id, book]));
  let visibleCount = 0;
  document.querySelectorAll('#series-body tr').forEach((row) => {
    const book = booksById.get(Number(row.dataset.bookId));
    const text = typeof book?.Mots_cles_pistes === 'string' ? normalizeSeriesSearchText(book.Mots_cles_pistes) : '';
    const matches = normalizeSeriesSearchText(row.dataset.title).includes(titleQuery)
      && normalizeSeriesSearchText(row.dataset.author).includes(authorQuery)
      && keywords.every((word) => text.includes(word))
      && (!cycles.length || cycles.some((name) => typeof book?.[name] === 'string' && book[name].trim() !== ''));
    row.hidden = !matches;
    if (matches) visibleCount += 1;
  });
  $('#series-count').textContent = titleQuery || authorQuery || keywordQuery || cycles.length
    ? `${visibleCount} / ${state.books.length} séries`
    : `${state.books.length} série${state.books.length > 1 ? 's' : ''}`;
  $('#series-no-results').hidden = visibleCount > 0;
}
async function refreshBookData() {
  const selectedQuantities = new Map(state.selectedBooks.map((book) => [book.id, book.requested_quantity]));
  const [booksResponse, loansResponse] = await Promise.all([
    fetch('/api/books', { cache: 'no-store' }),
    fetch('/api/book-loans', { cache: 'no-store' }),
  ]);
  if (!booksResponse.ok || !loansResponse.ok) throw new Error('Impossible d’actualiser le stock des séries.');
  state.books = sortAlphabetically(await booksResponse.json(), 'Titre');
  state.bookLoans = await loansResponse.json();
  updateSeriesSuggestions();
  state.selectedBooks = state.books
    .filter((book) => selectedQuantities.has(book.id))
    .map((book) => ({ ...book, requested_quantity: Math.min(selectedQuantities.get(book.id), Math.max(1, Number(book.available_quantity) || 0)) }));
  document.querySelectorAll('#series-body tr').forEach((row) => {
    const book = state.books.find((item) => item.id === Number(row.dataset.bookId));
    if (!book) return;
    updateSeriesCycleCells(book);
    row.dataset.title = book.Titre ?? '';
    row.dataset.author = book.Auteur ?? '';
    row.cells[1].querySelector('strong').textContent = book.Titre ?? '';
    row.cells[2].textContent = book.Auteur || '—';
    row.cells[3].textContent = book.Lieu || '—';
    row.querySelector('.series-details-button').setAttribute('aria-label', `Voir la fiche de ${book.Titre}`);
    row.querySelector('input[type="checkbox"]').setAttribute('aria-label', `Sélectionner ${book.Titre}`);
    row.querySelector('.book-quantity span').textContent = `${book.available_quantity} disponible(s) / ${book.quantity} au total`;
    const quantityInput = row.querySelector('.book-quantity-input');
    quantityInput.setAttribute('aria-label', `Quantité demandée pour ${book.Titre}`);
    quantityInput.max = Math.max(1, Number(book.available_quantity) || 1);
    quantityInput.disabled = Number(book.available_quantity) < 1;
    const selectedBook = state.selectedBooks.find((item) => item.id === book.id);
    if (selectedBook) quantityInput.value = selectedBook.requested_quantity;
    row.classList.toggle('selected', selectedQuantities.has(book.id));
    row.querySelector('input[type="checkbox"]').checked = selectedQuantities.has(book.id);
  });
  filterBooks();
}
async function refreshLoans() {
  if ((!state.games.length && !state.books.length && !state.pedagogyBooks.length && !state.scienceEquipment.length && !state.equipment.length && !state.epsEquipment.length) || loansRefreshInFlight) return;
  loansRefreshInFlight = true;
  try {
    if (state.equipment.length) {
      await refreshDigitalData();
      if (state.selectedEquipment.length) renderDigitalCalendar();
    }
    if (state.epsEquipment.length) {
      await refreshEPSData();
      if (state.selectedEps.length) renderEPSCalendar();
    }
    if (state.scienceEquipment.length) {
      await refreshScienceData();
      if (state.selectedScience.length) renderScienceCalendar();
    }
    const response = await fetch('/api/loans', { cache: 'no-store' });
    if (response.ok) state.loans = await response.json();
    if (state.books.length && location.hash === '#series') {
      await refreshBookData();
    } else {
      const bookLoansResponse = await fetch('/api/book-loans', { cache: 'no-store' });
      if (bookLoansResponse.ok) state.bookLoans = await bookLoansResponse.json();
    }
    if (state.pedagogyBooks.length) {
      const pedagogyResponse = await fetch('/api/pedagogy-loans', { cache: 'no-store' });
      if (pedagogyResponse.ok) state.pedagogyLoans = await pedagogyResponse.json();
      updatePendingPedagogyButton();
    }
    if (state.selectedGames.length) renderCalendar();
    if (state.selectedBooks.length) renderSeriesCalendar();
    if (state.selectedPedagogy.length) renderPedagogyCalendar();
    const manageModal = $('#manage-modal');
    if (!manageModal.hidden && manageModal.dataset.date) {
      if (manageModal.dataset.bookingId && allBookings().some((booking) => String(booking.id) === manageModal.dataset.bookingId)) {
        openManageModal(manageModal.dataset.date, Number(manageModal.dataset.bookingId));
      } else if (loansForDate(manageModal.dataset.date).length) openManageModal(manageModal.dataset.date);
      else closeManageModal();
    }
  } catch (error) {
    console.error('Actualisation des réservations impossible :', error);
  } finally {
    loansRefreshInFlight = false;
  }
}
function refreshLoansWhenVisible() {
  if (!document.hidden) refreshLoans();
}
async function loadSchools() { const input = $('input[name="school"]'); if (!input || input.tagName === 'SELECT') return; const style = getComputedStyle(input); const select = document.createElement('select'); select.name = 'school'; select.required = true; select.style.cssText = `width:${style.width};padding:${style.padding};font:${style.font};color:${style.color};background:${style.backgroundColor};border:${style.border};border-radius:${style.borderRadius};`; const loading = new Option('Chargement des écoles…', ''); loading.disabled = true; loading.selected = true; select.add(loading); input.replaceWith(select); try { const response = await fetch('/api/schools'); if (!response.ok) throw new Error('Liste des écoles indisponible.'); const schools = await response.json(); select.replaceChildren(new Option(schools.length ? 'Choisir une école' : 'Aucune école trouvée', '')); select.options[0].disabled = true; select.options[0].selected = true; schools.forEach((school) => select.add(new Option(school, school))); } catch { select.replaceChildren(new Option('Liste des écoles indisponible', '')); select.options[0].disabled = true; select.options[0].selected = true; } }
function toggleGame(id) {
  const game = state.games.find((item) => item.id === id);
  if (!game) return;
  const selected = state.selectedGames.some((item) => item.id === id);
  state.selectedGames = selected
    ? state.selectedGames.filter((item) => item.id !== id)
    : [...state.selectedGames, game];
  document.querySelectorAll('#games-body tr').forEach((row) => {
    const isSelected = state.selectedGames.some((item) => item.id === Number(row.dataset.gameId));
    row.classList.toggle('selected', isSelected);
    row.querySelector('input').checked = isSelected;
  });
  $('#empty-calendar').hidden = state.selectedGames.length > 0;
  $('#calendar-content').hidden = state.selectedGames.length === 0;
  if (state.selectedGames.length) {
    $('#selected-game').textContent = state.selectedGames.length === 1
      ? state.selectedGames[0].Titre
      : `${state.selectedGames.length} jeux sélectionnés`;
    renderCalendar();
  }
}
function toggleBook(id) {
  const book = state.books.find((item) => item.id === id);
  if (!book) return;
  const selected = state.selectedBooks.some((item) => item.id === id);
  const row = document.querySelector(`#series-body tr[data-book-id="${id}"]`);
  state.selectedBooks = selected
    ? state.selectedBooks.filter((item) => item.id !== id)
    : [...state.selectedBooks, { ...book, requested_quantity: Math.max(1, Number(row?.querySelector('.book-quantity-input').value) || 1) }];
  if (!selected) {
    const today = iso(new Date());
    const reservations = state.bookLoans
      .filter((loan) => loan.is_active && loan.return_date >= today && state.selectedBooks.some((item) => sameBook(loan, item)))
      .sort((first, second) => first.loan_date.localeCompare(second.loan_date));
    const currentReservation = reservations.find((loan) => loan.loan_date <= today && today <= loan.occupied_until);
    const nextReservation = currentReservation || reservations.find((loan) => loan.loan_date >= today);
    if (nextReservation) state.month = new Date(`${nextReservation.loan_date}T12:00:00`);
    else if (state.selectedBooks.length === 1) state.month = new Date();
  }
  document.querySelectorAll('#series-body tr').forEach((row) => {
    const isSelected = state.selectedBooks.some((item) => item.id === Number(row.dataset.bookId));
    row.classList.toggle('selected', isSelected);
    row.querySelector('input[type="checkbox"]').checked = isSelected;
  });
  $('#series-empty-calendar').hidden = state.selectedBooks.length > 0;
  $('#series-calendar-content').hidden = state.selectedBooks.length === 0;
  if (state.selectedBooks.length) {
    $('#series-selected').textContent = state.selectedBooks.map((item) => item.Titre).join(' + ');
    renderSeriesCalendar();
  }
}
function togglePedagogy(id) {
  const book = state.pedagogyBooks.find((item) => item.id === id);
  if (!book) return;
  state.selectedPedagogy = [{ ...book }];
  const today = iso(new Date());
  const nextReservation = state.pedagogyLoans
    .filter((loan) => loan.is_active && loan.book_id === id && loan.return_date >= today)
    .sort((first, second) => first.loan_date.localeCompare(second.loan_date))[0];
  state.month = nextReservation ? new Date(`${nextReservation.loan_date}T12:00:00`) : new Date();
  document.querySelectorAll('#pedagogy-body tr').forEach((row) => {
    const selected = state.selectedPedagogy.some((item) => item.id === Number(row.dataset.pedagogyId));
    row.classList.toggle('selected', selected);
    row.querySelector('input[type="radio"]').checked = selected;
  });
  $('#pedagogy-empty-calendar').hidden = true;
  $('#pedagogy-calendar-content').hidden = false;
  $('#pedagogy-selected').textContent = book.Titre;
  renderPedagogyCalendar();
}
function toggleEquipment(id) {
  const equipment = state.equipment.find((item) => item.id === id);
  if (!equipment) return;
  if (state.selectedEquipment.some((item) => item.id === id)) return;
  state.selectedEquipment = [{ ...equipment, requested_quantity: 1 }];
  const today = iso(new Date());
  const nextReservation = state.digitalLoans
    .filter((loan) => loan.is_active && loan.equipment_id === id && loan.return_date >= today)
    .sort((first, second) => first.loan_date.localeCompare(second.loan_date))
    .find((loan) => loan.loan_date <= today && today <= loan.occupied_until)
    || state.digitalLoans.filter((loan) => loan.is_active && loan.equipment_id === id && loan.loan_date >= today)
      .sort((first, second) => first.loan_date.localeCompare(second.loan_date))[0];
  if (nextReservation) state.month = new Date(`${nextReservation.loan_date}T12:00:00`);
  else state.month = new Date();
  document.querySelectorAll('#digital-body tr').forEach((itemRow) => {
    const isSelected = state.selectedEquipment.some((item) => item.id === Number(itemRow.dataset.equipmentId));
    itemRow.classList.toggle('selected', isSelected);
    itemRow.querySelector('input[type="radio"]').checked = isSelected;
  });
  $('#digital-empty-calendar').hidden = state.selectedEquipment.length > 0;
  $('#digital-calendar-content').hidden = state.selectedEquipment.length === 0;
  if (state.selectedEquipment.length) {
    $('#digital-selected').textContent = state.selectedEquipment.map((item) => item.Equipement).join(' + ');
    renderDigitalCalendar();
  }
}
function toggleEps(id) {
  const equipment = state.epsEquipment.find((item) => item.id === id);
  if (!equipment) return;
  state.selectedEps = [{ ...equipment, requested_quantity: 1 }];
  state.month = new Date();
  document.querySelectorAll('#eps-body tr').forEach((row) => {
    const selected = state.selectedEps.some((item) => item.id === Number(row.dataset.epsId));
    row.classList.toggle('selected', selected);
    row.querySelector('input[type="radio"]').checked = selected;
  });
  $('#eps-empty-calendar').hidden = state.selectedEps.length > 0;
  $('#eps-calendar-content').hidden = state.selectedEps.length === 0;
  if (state.selectedEps.length) {
    $('#eps-selected').textContent = state.selectedEps[0].Equipement;
    renderEPSCalendar();
  }
}
function toggleScience(id) {
  const equipment = state.scienceEquipment.find((item) => item.id === id);
  if (!equipment || equipment.quantity < 1) return;
  state.selectedScience = [equipment];
  const today = iso(new Date());
  const nextBooking = state.scienceLoans
    .filter((loan) => loan.is_active && loan.equipment_id === id && loan.return_date >= today)
    .sort((first, second) => first.loan_date.localeCompare(second.loan_date))[0];
  state.month = nextBooking ? new Date(`${nextBooking.loan_date}T12:00:00`) : new Date();
  document.querySelectorAll('#science-body tr').forEach((row) => {
    const selected = state.selectedScience.some((item) => item.id === Number(row.dataset.scienceId));
    row.classList.toggle('selected', selected);
    row.querySelector('input[type="radio"]').checked = selected;
  });
  $('#science-empty-calendar').hidden = true;
  $('#science-calendar-content').hidden = false;
  $('#science-selected').textContent = equipment.Equipement;
  renderScienceCalendar();
}
function clearGameSelection() {
  state.selectedGames = [];
  document.querySelectorAll('#games-body tr').forEach((row) => {
    row.classList.remove('selected');
    row.querySelector('input').checked = false;
  });
  $('#empty-calendar').hidden = false;
  $('#calendar-content').hidden = true;
}
function clearBookSelection() {
  state.selectedBooks = [];
  document.querySelectorAll('#series-body tr').forEach((row) => {
    row.classList.remove('selected');
    row.querySelector('input[type="checkbox"]').checked = false;
  });
  $('#series-empty-calendar').hidden = false;
  $('#series-calendar-content').hidden = true;
}
function clearPedagogySelection() {
  state.selectedPedagogy = [];
  document.querySelectorAll('#pedagogy-body tr').forEach((row) => {
    row.classList.remove('selected');
    row.querySelector('input[type="radio"]').checked = false;
  });
  $('#pedagogy-empty-calendar').hidden = false;
  $('#pedagogy-calendar-content').hidden = true;
}
function clearScienceSelection() {
  state.selectedScience = [];
  document.querySelectorAll('#science-body tr').forEach((row) => {
    row.classList.remove('selected');
    row.querySelector('input[type="radio"]').checked = false;
  });
  $('#science-empty-calendar').hidden = false;
  $('#science-calendar-content').hidden = true;
}
function clearEquipmentSelection() {
  state.selectedEquipment = [];
  document.querySelectorAll('#digital-body tr').forEach((row) => {
    row.classList.remove('selected');
    row.querySelector('input[type="radio"]').checked = false;
  });
  $('#digital-empty-calendar').hidden = false;
  $('#digital-calendar-content').hidden = true;
}
function clearEpsSelection() {
  state.selectedEps = [];
  document.querySelectorAll('#eps-body tr').forEach((row) => {
    row.classList.remove('selected');
    row.querySelector('input[type="radio"]').checked = false;
  });
  $('#eps-empty-calendar').hidden = false;
  $('#eps-calendar-content').hidden = true;
}
function occupiedDates() { const selectedIds = new Set(state.selectedGames.map((game) => game.id)); const days = new Set(); state.loans.filter((loan) => selectedIds.has(loan.game_id)).forEach((loan) => { const day = new Date(`${loan.loan_date}T12:00:00`); const end = new Date(`${loan.occupied_until || loan.return_date}T12:00:00`); while (day <= end) { days.add(iso(day)); day.setDate(day.getDate() + 1); } }); return days; }
function sameBook(loan, book) {
  if (Number(loan.book_id) === Number(book.id)) return true;
  const normalize = (value) => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('fr-FR');
  const loanTitle = normalize(loan.Titre);
  if (!loanTitle || loanTitle !== normalize(book.Titre)) return false;
  const sameTitleBooks = state.books.filter((item) => normalize(item.Titre) === loanTitle);
  if (sameTitleBooks.length === 1) return true;
  return ['Auteur', 'Lieu'].every((field) => {
    const loanValue = normalize(loan[field]);
    const bookValue = normalize(book[field]);
    return !loanValue || !bookValue || loanValue === bookValue;
  });
}
function bookAvailabilityForDate(book, date) {
  const bookings = state.bookLoans.filter((loan) => sameBook(loan, book));
  const total = Math.max(0, Number(book.quantity) || 0);
  const reserved = bookings
    .filter((loan) => loan.loan_date <= date && date <= (loan.occupied_until || loan.return_date))
    .reduce((sum, loan) => sum + loan.quantity, 0);
  return { total, available: Math.max(0, total - reserved) };
}
function digitalAvailabilityForDate(equipment, date) {
  const bookings = state.digitalLoans.filter((loan) => loan.equipment_id === equipment.id
    && loan.loan_date <= date && date <= (loan.occupied_until || loan.return_date));
  const total = 1;
  const approvedQuantity = bookings
    .filter((loan) => loan.is_approved)
    .reduce((sum, loan) => sum + loan.quantity, 0);
  const pendingQuantity = bookings
    .filter((loan) => !loan.is_approved)
    .reduce((sum, loan) => sum + loan.quantity, 0);
  const reserved = approvedQuantity + pendingQuantity;
  return {
    total,
    available: Math.max(0, total - reserved),
    approvedQuantity,
    pendingQuantity,
  };
}
function availableDigitalQuantityForPeriod(equipment, startDate, endDate) {
  const bookings = state.digitalLoans.filter((loan) => loan.equipment_id === equipment.id
    && loan.loan_date <= endDate && (loan.occupied_until || loan.return_date) >= startDate);
  const changeDates = new Set([startDate]);
  for (const loan of bookings) {
    if (loan.loan_date > startDate && loan.loan_date <= endDate) changeDates.add(loan.loan_date);
    const nextAvailable = iso(new Date(new Date(`${loan.occupied_until || loan.return_date}T12:00:00`).getTime() + 86400000));
    if (nextAvailable > startDate && nextAvailable <= endDate) changeDates.add(nextAvailable);
  }
  return Math.min(...[...changeDates].map((date) => digitalAvailabilityForDate(equipment, date).available));
}
function renderDigitalCalendar() {
  const year = state.month.getFullYear();
  const month = state.month.getMonth();
  $('#digital-calendar-month').textContent = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(state.month);
  $('.digital-availability-key').innerHTML = '<span><i class="available-key"></i> disponible</span><span><i class="pending-key"></i> en attente</span><span><i class="partial-approved-key"></i> il reste du matériel disponible</span><span><i class="approved-key"></i> tout le matériel est emprunté</span>';
  $('#digital-calendar-content .calendar-help').textContent = 'Vert : disponible. Bleu : en attente de validation. Orange : il reste du matériel disponible. Rouge : tout le matériel est emprunté.';
  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = iso(new Date());
  let html = '';
  for (let index = 0; index < firstDay; index += 1) html += '<button class="day empty" tabindex="-1" aria-hidden="true"></button>';
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = iso(new Date(year, month, day));
    const availability = state.selectedEquipment.map((equipment) => digitalAvailabilityForDate(equipment, date));
    const total = availability.reduce((sum, item) => sum + item.total, 0);
    const approvedQuantity = availability.reduce((sum, item) => sum + item.approvedQuantity, 0);
    const pendingQuantity = availability.reduce((sum, item) => sum + item.pendingQuantity, 0);
    const remaining = availability.reduce((sum, item) => sum + item.available, 0);
    const status = pendingQuantity > 0
      ? 'pending'
      : remaining === 0
        ? 'approved'
        : approvedQuantity > 0
          ? 'partial-approved'
          : 'available';
    const classes = ['day', `digital-${status}`, date < today ? 'past' : '', date === today ? 'today' : ''].filter(Boolean).join(' ');
    const disabled = date < today;
    html += `<button class="${classes}" data-date="${date}" ${disabled ? 'disabled' : ''}>${day}</button>`;
  }
  $('#digital-calendar-grid').innerHTML = html; decorateCalendarDays('digital-calendar-grid');
  document.querySelectorAll('#digital-calendar-grid .day:not(.empty)').forEach((button) => button.addEventListener('click', () => {
    if (state.manager && loansForDate(button.dataset.date).length) openManageModal(button.dataset.date);
    else if (button.dataset.date >= today) openModal(button.dataset.date);
  }));
}
function epsAvailabilityForDate(equipment, date) {
  const bookings = state.epsLoans.filter((loan) => loan.equipment_id === equipment.id
    && loan.loan_date <= date && date <= (loan.occupied_until || loan.return_date));
  const total = Math.max(0, Number(equipment.quantity) || 0);
  const approvedQuantity = bookings.filter((loan) => loan.is_approved)
    .reduce((sum, loan) => sum + loan.quantity, 0);
  const pendingQuantity = bookings.filter((loan) => !loan.is_approved)
    .reduce((sum, loan) => sum + loan.quantity, 0);
  return { total, approvedQuantity, pendingQuantity, available: Math.max(0, total - approvedQuantity - pendingQuantity) };
}
function availableEpsQuantityForPeriod(equipment, startDate, endDate) {
  const bookings = state.epsLoans.filter((loan) => loan.equipment_id === equipment.id
    && loan.loan_date <= endDate && (loan.occupied_until || loan.return_date) >= startDate);
  const changeDates = new Set([startDate]);
  for (const loan of bookings) {
    if (loan.loan_date > startDate && loan.loan_date <= endDate) changeDates.add(loan.loan_date);
    const nextAvailable = iso(new Date(new Date(`${loan.occupied_until || loan.return_date}T12:00:00`).getTime() + 86400000));
    if (nextAvailable > startDate && nextAvailable <= endDate) changeDates.add(nextAvailable);
  }
  return Math.min(...[...changeDates].map((date) => epsAvailabilityForDate(equipment, date).available));
}
function renderEPSCalendar() {
  const year = state.month.getFullYear();
  const month = state.month.getMonth();
  $('#eps-calendar-month').textContent = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(state.month);
  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = iso(new Date());
  let html = '';
  for (let index = 0; index < firstDay; index += 1) html += '<button class="day empty" tabindex="-1" aria-hidden="true"></button>';
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = iso(new Date(year, month, day));
    const availability = state.selectedEps.map((equipment) => epsAvailabilityForDate(equipment, date));
    const approvedQuantity = availability.reduce((sum, item) => sum + item.approvedQuantity, 0);
    const pendingQuantity = availability.reduce((sum, item) => sum + item.pendingQuantity, 0);
    const remaining = availability.reduce((sum, item) => sum + item.available, 0);
    const status = pendingQuantity > 0 ? 'pending' : remaining === 0 ? 'approved' : approvedQuantity > 0 ? 'partial-approved' : 'available';
    const classes = ['day', `digital-${status}`, date < today ? 'past' : '', date === today ? 'today' : ''].filter(Boolean).join(' ');
    html += `<button class="${classes}" data-date="${date}" ${date < today ? 'disabled' : ''}>${day}</button>`;
  }
  $('#eps-calendar-grid').innerHTML = html; decorateCalendarDays('eps-calendar-grid');
  document.querySelectorAll('#eps-calendar-grid .day:not(.empty)').forEach((button) => button.addEventListener('click', () => {
    if (state.manager && loansForDate(button.dataset.date).length) openManageModal(button.dataset.date);
    else if (button.dataset.date >= today) openModal(button.dataset.date);
  }));
}
function scienceAvailabilityForDate(equipment, date) {
  const active = state.scienceLoans.filter((loan) => loan.is_active
    && loan.equipment_id === equipment.id
    && loan.loan_date <= date && date <= (loan.occupied_until || loan.return_date));
  const total = 1;
  const reserved = active.reduce((sum, loan) => sum + loan.quantity, 0);
  return Math.max(0, total - reserved);
}
function scienceAvailabilityForPeriod(equipment, startDate, endDate) {
  const bookings = state.scienceLoans.filter((loan) => loan.is_active
    && loan.equipment_id === equipment.id
    && loan.loan_date <= endDate && (loan.occupied_until || loan.return_date) >= startDate);
  const changeDates = new Set([startDate]);
  for (const loan of bookings) {
    if (loan.loan_date > startDate && loan.loan_date <= endDate) changeDates.add(loan.loan_date);
    const nextAvailable = iso(new Date(new Date(`${loan.occupied_until || loan.return_date}T12:00:00`).getTime() + 86400000));
    if (nextAvailable > startDate && nextAvailable <= endDate) changeDates.add(nextAvailable);
  }
  return Math.min(...[...changeDates].map((date) => scienceAvailabilityForDate(equipment, date)));
}
function renderScienceCalendar() {
  if (!state.selectedScience.length) return;
  const year = state.month.getFullYear();
  const month = state.month.getMonth();
  const equipment = state.selectedScience[0];
  $('#science-calendar-month').textContent = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(state.month);
  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = iso(new Date());
  let html = '';
  for (let index = 0; index < firstDay; index += 1) html += '<button class="day empty" tabindex="-1" aria-hidden="true"></button>';
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = iso(new Date(year, month, day));
    const available = scienceAvailabilityForDate(equipment, date) > 0;
    const classes = ['day', available ? 'science-available' : 'science-occupied', date < today ? 'past' : '', date === today ? 'today' : ''].filter(Boolean).join(' ');
    const disabled = date < today || (!available && !state.manager);
    html += `<button class="${classes}" data-date="${date}" ${disabled ? 'disabled' : ''}>${day}</button>`;
  }
  $('#science-calendar-grid').innerHTML = html; decorateCalendarDays('science-calendar-grid');
  document.querySelectorAll('#science-calendar-grid .day:not(.empty)').forEach((button) => button.addEventListener('click', () => {
    if (scienceAvailabilityForDate(equipment, button.dataset.date) < 1 && state.manager) openManageModal(button.dataset.date);
    else if (button.dataset.date >= today) openModal(button.dataset.date);
  }));
}
function seriesAvailability() {
  const days = new Map();
  const year = state.month.getFullYear();
  const month = state.month.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = iso(new Date(year, month, day));
    let fullyReserved = false;
    let partiallyReserved = false;
    for (const book of state.selectedBooks) {
      const { total, available } = bookAvailabilityForDate(book, date);
      fullyReserved ||= available === 0;
      partiallyReserved ||= available > 0 && available < total;
    }
    days.set(date, fullyReserved ? 'full' : partiallyReserved ? 'partial' : 'available');
  }
  return days;
}
function allBookings(collection = state.collection) { const source = collection === 'books' ? state.bookLoans : collection === 'pedagogy' ? state.pedagogyLoans : collection === 'science' ? state.scienceLoans : collection === 'digital' ? state.digitalLoans : collection === 'eps' ? state.epsLoans : state.loans; const grouped = new Map(); source.forEach((loan) => { const key = [loan.name, loan.first_name, loan.professional_email, loan.school, loan.loan_date, loan.return_date, collection, collection === 'pedagogy' ? loan.book_id : collection === 'science' ? loan.equipment_id : ''].join('\u001f'); if (!grouped.has(key)) grouped.set(key, { ...loan, collection, ids: [], entries: [] }); const booking = grouped.get(key); booking.confirmation_sent ||= loan.confirmation_sent; booking.ids.push(loan.id); booking.entries.push(loan); }); return [...grouped.values()]; }
function loansForDate(date) { return allBookings().filter((booking) => booking.entries.some((loan) => { const selected = state.collection === 'books' ? state.selectedBooks.some((book) => sameBook(loan, book)) : state.collection === 'pedagogy' ? state.selectedPedagogy.some((book) => book.id === loan.book_id) : state.collection === 'science' ? state.selectedScience.some((item) => item.id === loan.equipment_id) : state.collection === 'digital' ? state.selectedEquipment.some((equipment) => equipment.id === loan.equipment_id) : state.collection === 'eps' ? state.selectedEps.some((equipment) => equipment.id === loan.equipment_id) : state.selectedGames.some((game) => game.id === loan.game_id); return selected && loan.loan_date <= date && date <= (loan.occupied_until || loan.return_date); })); }
function renderCalendar() { const year = state.month.getFullYear(); const month = state.month.getMonth(); $('#calendar-month').textContent = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(state.month); const firstDay = (new Date(year, month, 1).getDay() + 6) % 7; const daysInMonth = new Date(year, month + 1, 0).getDate(); const today = iso(new Date()); const busy = occupiedDates(); let html = ''; for (let index = 0; index < firstDay; index += 1) html += '<button class="day empty" tabindex="-1" aria-hidden="true"></button>'; for (let day = 1; day <= daysInMonth; day += 1) { const date = iso(new Date(year, month, day)); const occupied = busy.has(date); const unavailable = occupied || date < today; const classes = ['day', occupied ? 'occupied' : '', date < today ? 'past' : '', date === today ? 'today' : ''].filter(Boolean).join(' '); const disabled = unavailable && !state.manager; html += `<button class="${classes}" data-date="${date}" ${disabled ? 'disabled' : ''}>${day}</button>`; } $('#calendar-grid').innerHTML = html; decorateCalendarDays('calendar-grid'); document.querySelectorAll('#calendar-grid .day:not(.empty)').forEach((button) => button.addEventListener('click', () => { if (button.classList.contains('occupied')) openManageModal(button.dataset.date); else openModal(button.dataset.date); })); }
function renderSeriesCalendar() {
  const year = state.month.getFullYear();
  const month = state.month.getMonth();
  $('#series-calendar-month').textContent = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(state.month);
  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = iso(new Date());
  const availability = seriesAvailability();
  let html = '';
  for (let index = 0; index < firstDay; index += 1) html += '<button class="day empty" tabindex="-1" aria-hidden="true"></button>';
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = iso(new Date(year, month, day));
    const status = availability.get(date);
    const occupied = status === 'full';
    const unavailable = occupied || date < today;
    const classes = ['day', occupied ? 'occupied' : '', status === 'partial' ? 'partial' : '', date < today ? 'past' : '', date === today ? 'today' : ''].filter(Boolean).join(' ');
    const disabled = unavailable && !state.manager;
    html += `<button class="${classes}" data-date="${date}" ${disabled ? 'disabled' : ''}>${day}</button>`;
  }
  $('#series-calendar-grid').innerHTML = html; decorateCalendarDays('series-calendar-grid');
  document.querySelectorAll('#series-calendar-grid .day:not(.empty)').forEach((button) => button.addEventListener('click', () => {
    if (button.classList.contains('occupied') || (state.manager && button.classList.contains('partial'))) openManageModal(button.dataset.date);
    else openModal(button.dataset.date);
  }));
}
function pedagogyBookingForDate(book, date) {
  return state.pedagogyLoans.find((loan) => loan.is_active && loan.book_id === book.id
    && loan.loan_date <= date && date <= (loan.occupied_until || loan.return_date));
}
function renderPedagogyCalendar() {
  if (!state.selectedPedagogy.length) return;
  const year = state.month.getFullYear();
  const month = state.month.getMonth();
  $('#pedagogy-calendar-month').textContent = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(state.month);
  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = iso(new Date());
  const book = state.selectedPedagogy[0];
  let html = '';
  for (let index = 0; index < firstDay; index += 1) html += '<button class="day empty" tabindex="-1" aria-hidden="true"></button>';
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = iso(new Date(year, month, day));
    const booking = pedagogyBookingForDate(book, date);
    const status = booking ? booking.is_approved ? 'approved' : 'pending' : 'available';
    const classes = ['day', `pedagogy-${status}`, date < today ? 'past' : '', date === today ? 'today' : ''].filter(Boolean).join(' ');
    const disabled = date < today || (Boolean(booking) && !state.manager);
    html += `<button class="${classes}" data-date="${date}" ${disabled ? 'disabled' : ''}>${day}</button>`;
  }
  $('#pedagogy-calendar-grid').innerHTML = html; decorateCalendarDays('pedagogy-calendar-grid');
  document.querySelectorAll('#pedagogy-calendar-grid .day:not(.empty)').forEach((button) => button.addEventListener('click', () => {
    const booking = pedagogyBookingForDate(book, button.dataset.date);
    if (state.manager && booking) openManageModal(button.dataset.date, booking.id);
    else if (!booking && button.dataset.date >= today) openModal(button.dataset.date);
  }));
}
function availableQuantityForPeriod(book, startDate, endDate) {
  const bookings = state.bookLoans.filter((loan) => sameBook(loan, book));
  const changeDates = new Set([startDate]);
  for (const loan of bookings) {
    if (loan.loan_date > startDate && loan.loan_date <= endDate) changeDates.add(loan.loan_date);
    const nextAvailable = new Date(`${loan.occupied_until || loan.return_date}T12:00:00`);
    nextAvailable.setDate(nextAvailable.getDate() + 1);
    const nextAvailableDate = iso(nextAvailable);
    if (nextAvailableDate > startDate && nextAvailableDate <= endDate) changeDates.add(nextAvailableDate);
  }
  return Math.min(...[...changeDates].map((date) => bookAvailabilityForDate(book, date).available));
}
function renderBookQuantityFields(startDate, endDate) {
  const container = $('#book-quantity-fields');
  const isBooks = state.collection === 'books';
  container.hidden = !isBooks;
  const submitButton = $('#loan-form').querySelector('button[type="submit"]');
  if (!isBooks) {
    submitButton.disabled = false;
    return;
  }
  let noStock = false;
  container.innerHTML = state.selectedBooks.map((book) => {
    const available = Math.min(Number(book.available_quantity) || 0, availableQuantityForPeriod(book, startDate, endDate));
    if (!available) noStock = true;
    book.requested_quantity = available ? Math.min(book.requested_quantity, available) : 1;
    return `<div class="book-quantity-item"><div><strong>${escapeHtml(book.Titre)}</strong><span>Disponible sur cette période : ${available}</span></div><label>Exemplaires<input data-book-quantity="${book.id}" type="number" min="1" max="${Math.max(1, available)}" value="${book.requested_quantity}" ${available ? '' : 'disabled'} required></label></div>${available ? '' : '<p class="form-error">Aucun exemplaire disponible sur cette période.</p>'}`;
  }).join('');
  submitButton.disabled = noStock;
  $('#loan-form').dataset.bookSelection = JSON.stringify(state.selectedBooks.map((book) => ({ id: book.id, quantity: book.requested_quantity })));
  container.querySelectorAll('[data-book-quantity]').forEach((input) => input.addEventListener('input', () => {
    const book = state.selectedBooks.find((item) => item.id === Number(input.dataset.bookQuantity));
    if (!book) return;
    const maximum = Number(input.max);
    book.requested_quantity = Math.min(maximum, Math.max(1, Number(input.value) || 1));
    input.value = book.requested_quantity;
    const inventoryInput = document.querySelector(`#series-body tr[data-book-id="${book.id}"] .book-quantity-input`);
    if (inventoryInput) inventoryInput.value = book.requested_quantity;
    $('#loan-form').dataset.bookSelection = JSON.stringify(state.selectedBooks.map((item) => ({ id: item.id, quantity: item.requested_quantity })));
  }));
}
function renderDigitalQuantityFields(startDate, endDate) {
  const container = $('#digital-quantity-fields');
  const isDigital = state.collection === 'digital';
  container.hidden = !isDigital;
  if (!isDigital) return;
  const submitButton = $('#loan-form').querySelector('button[type="submit"]');
  const selections = state.selectedEquipment.map((equipment) => ({
    equipment,
    available: availableDigitalQuantityForPeriod(equipment, startDate, endDate),
  }));
  const availableSelections = selections.filter((item) => item.available > 0);
  $('#modal-title').textContent = availableSelections.length
    ? availableSelections.map(({ equipment }) => `${equipment.Equipement} × ${Math.min(equipment.requested_quantity, availableDigitalQuantityForPeriod(equipment, startDate, endDate))}`).join(' + ')
    : 'Aucun équipement disponible aux dates choisies';
  container.innerHTML = selections.map(({ equipment, available }) => {
    if (!available) return `<div class="book-quantity-item"><div><strong>${escapeHtml(equipment.Equipement)}</strong><span>Aucun exemplaire disponible sur cette période; cet équipement ne sera pas ajouté à la fiche.</span></div></div>`;
    equipment.requested_quantity = Math.min(equipment.requested_quantity, available);
    return `<div class="book-quantity-item"><div><strong>${escapeHtml(equipment.Equipement)}</strong><span>Disponible sur cette période : ${available}</span></div><label>Quantité<input data-digital-quantity="${equipment.id}" type="number" min="1" max="${Math.max(1, available)}" value="${equipment.requested_quantity}" ${available ? '' : 'disabled'} required></label></div>${available ? '' : '<p class="form-error">Aucun exemplaire disponible sur cette période.</p>'}`;
  }).join('');
  submitButton.disabled = availableSelections.length === 0;
  const selectionPayload = () => JSON.stringify(availableSelections
    .map(({ equipment }) => ({ id: equipment.id, quantity: equipment.requested_quantity })));
  $('#loan-form').dataset.digitalSelection = selectionPayload();
  container.querySelectorAll('[data-digital-quantity]').forEach((input) => input.addEventListener('input', () => {
    const equipment = state.selectedEquipment.find((item) => item.id === Number(input.dataset.digitalQuantity));
    if (!equipment) return;
    const maximum = Number(input.max);
    const requested = Number(input.value) || 1;
    if (requested > maximum) {
      alert(`${equipment.Equipement} : seulement ${maximum} exemplaire${maximum === 1 ? '' : 's'} disponible${maximum === 1 ? '' : 's'} pour la période choisie.`);
    }
    equipment.requested_quantity = Math.min(maximum, Math.max(1, Math.floor(requested)));
    input.value = equipment.requested_quantity;
    $('#loan-form').dataset.digitalSelection = selectionPayload();
  }));
}
function renderEpsQuantityFields(startDate, endDate) {
  const container = $('#eps-quantity-fields');
  const isEPS = state.collection === 'eps';
  container.hidden = !isEPS;
  if (!isEPS) return;
  const submitButton = $('#loan-form').querySelector('button[type="submit"]');
  const equipment = state.selectedEps[0];
  const available = equipment ? availableEpsQuantityForPeriod(equipment, startDate, endDate) : 0;
  if (!equipment || !available) {
    container.innerHTML = '<p class="form-error">Aucun équipement disponible sur cette période.</p>';
    submitButton.disabled = true;
    $('#modal-title').textContent = 'Aucun équipement disponible aux dates choisies';
    $('#loan-form').dataset.epsSelection = '[]';
    return;
  }
  equipment.requested_quantity = Math.min(equipment.requested_quantity, available);
  container.innerHTML = `<div class="book-quantity-item"><div><strong>${escapeHtml(equipment.Equipement)}</strong><span>Disponible sur cette période : ${available}</span></div><label>Quantité<input data-eps-quantity type="number" min="1" max="${available}" value="${equipment.requested_quantity}" required></label></div>`;
  submitButton.disabled = false;
  $('#modal-title').textContent = `${equipment.Equipement} × ${equipment.requested_quantity}`;
  const updateSelection = () => $('#loan-form').dataset.epsSelection = JSON.stringify([{ id: equipment.id, quantity: equipment.requested_quantity }]);
  updateSelection();
  container.querySelector('[data-eps-quantity]').addEventListener('input', (event) => {
    const input = event.currentTarget;
    equipment.requested_quantity = Math.min(available, Math.max(1, Math.floor(Number(input.value) || 1)));
    input.value = equipment.requested_quantity;
    $('#modal-title').textContent = `${equipment.Equipement} × ${equipment.requested_quantity}`;
    updateSelection();
  });
}
function renderPedagogyAvailability(startDate, endDate) {
  const container = $('#pedagogy-quantity-fields');
  const isPedagogy = state.collection === 'pedagogy';
  container.hidden = !isPedagogy;
  if (!isPedagogy) return;
  const submitButton = $('#loan-form').querySelector('button[type="submit"]');
  const book = state.selectedPedagogy[0];
  const conflict = book && state.pedagogyLoans.some((loan) => loan.is_active && loan.book_id === book.id
    && startDate <= (loan.occupied_until || loan.return_date) && endDate >= loan.loan_date);
  submitButton.disabled = !book || Boolean(conflict);
  container.innerHTML = conflict
    ? '<p class="form-error">Ce livre est déjà réservé sur cette période. Choisissez d’autres dates.</p>'
    : `<p class="modal-note">${escapeHtml(book?.Titre || 'Livre pédagogique')} est disponible sur cette période. Cette demande devra être validée par un gestionnaire.</p>`;
}
function renderScienceAvailability(startDate, endDate) {
  const container = $('#science-availability');
  const isScience = state.collection === 'science';
  container.hidden = !isScience;
  if (!isScience) return;
  const submitButton = $('#loan-form').querySelector('button[type="submit"]');
  const equipment = state.selectedScience[0];
  const available = equipment ? scienceAvailabilityForPeriod(equipment, startDate, endDate) : 0;
  submitButton.disabled = !equipment || available < 1;
  container.innerHTML = available < 1
    ? '<p class="form-error">Ce matériel est déjà emprunté sur cette période. Choisissez d’autres dates.</p>'
    : `<p class="modal-note">${escapeHtml(equipment.Equipement)} est disponible sur cette période.</p>`;
}
function openModal(date) {
  const form = $('#loan-form');
  const startInput = $('#loan-start-date');
  const endInput = $('#loan-end-date');
  $('#modal-title').textContent = state.collection === 'books'
    ? state.selectedBooks.map((item) => `${item.Titre} × ${item.requested_quantity}`).join(' + ')
    : state.collection === 'pedagogy'
      ? state.selectedPedagogy.map((item) => item.Titre).join(' + ')
    : state.collection === 'science'
      ? state.selectedScience.map((item) => item.Equipement).join(' + ')
    : state.collection === 'digital'
      ? state.selectedEquipment.map((item) => `${item.Equipement} × ${item.requested_quantity}`).join(' + ')
      : state.collection === 'eps'
        ? state.selectedEps.map((item) => `${item.Equipement} × ${item.requested_quantity}`).join(' + ')
      : state.selectedGames.map((item) => item.Titre).join(' + ');
  form.dataset.gameIds = JSON.stringify(state.selectedGames.map((item) => item.id));
  form.dataset.bookSelection = JSON.stringify(state.selectedBooks.map((item) => ({ id: item.id, quantity: item.requested_quantity })));
  form.dataset.pedagogySelection = JSON.stringify(state.selectedPedagogy.map((item) => item.id));
  form.dataset.digitalSelection = JSON.stringify(state.selectedEquipment.map((item) => ({ id: item.id, quantity: item.requested_quantity })));
  form.dataset.epsSelection = JSON.stringify(state.selectedEps.map((item) => ({ id: item.id, quantity: item.requested_quantity })));
  form.dataset.scienceSelection = JSON.stringify(state.selectedScience.map((item) => item.id));
  form.dataset.collection = state.collection;
  form.reset();
  $('#loan-modal-eyebrow').textContent = state.collection === 'digital' || state.collection === 'eps' || state.collection === 'pedagogy'
    ? 'Pré-réservation soumise à validation'
    : 'Nouvelle réservation';
  form.querySelector('button[type="submit"]').firstChild.textContent = state.collection === 'digital'
    || state.collection === 'eps' || state.collection === 'pedagogy'
    ? 'Enregistrer la pré-réservation '
    : 'Enregistrer la réservation ';
  startInput.value = date;
  endInput.value = iso(new Date(new Date(`${date}T12:00:00`).getTime() + 20 * 86400000));
  const updateDates = () => {
    endInput.min = startInput.value;
    if (!startInput.value || !endInput.value) {
      $('#modal-date').textContent = 'Choisissez une période de réservation';
      return;
    }
    if (endInput.value < startInput.value) endInput.value = startInput.value;
    $('#modal-date').textContent = `Du ${formatDate(startInput.value)} au ${formatDate(endInput.value)}`;
    renderBookQuantityFields(startInput.value, endInput.value);
    renderPedagogyAvailability(startInput.value, endInput.value);
    renderScienceAvailability(startInput.value, endInput.value);
    renderDigitalQuantityFields(startInput.value, endInput.value);
    renderEpsQuantityFields(startInput.value, endInput.value);
  };
  startInput.onchange = updateDates;
  endInput.onchange = updateDates;
  updateDates();
  $('#form-error').textContent = '';
  $('#loan-modal').hidden = false;
  form.querySelector('input[name="name"]').focus();
}
function closeModal() { $('#loan-modal').hidden = true; }
function showToast(message) { const toast = $('#toast'); toast.textContent = message; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 3500); }
async function submitLoan(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form));
  const gameIds = JSON.parse(form.dataset.gameIds);
  const bookSelection = JSON.parse(form.dataset.bookSelection || '[]');
  const pedagogySelection = JSON.parse(form.dataset.pedagogySelection || '[]');
  const digitalSelection = JSON.parse(form.dataset.digitalSelection || '[]');
  const epsSelection = JSON.parse(form.dataset.epsSelection || '[]');
  const scienceSelection = JSON.parse(form.dataset.scienceSelection || '[]');
  const isBooks = form.dataset.collection === 'books';
  const isPedagogy = form.dataset.collection === 'pedagogy';
  const isDigital = form.dataset.collection === 'digital';
  const isEPS = form.dataset.collection === 'eps';
  const isScience = form.dataset.collection === 'science';
  const loanDate = data.loan_date;
  const endDate = data.end_date;
  const summary = isBooks
    ? bookSelection.map((item) => `${state.books.find((book) => book.id === item.id)?.Titre || 'Série'} × ${item.quantity}`).join(', ')
    : isPedagogy
      ? state.pedagogyBooks.find((book) => book.id === pedagogySelection[0])?.Titre || 'Livre pédagogique'
    : isScience
      ? state.scienceEquipment.find((item) => item.id === scienceSelection[0])?.Equipement || 'Matériel scientifique'
    : isDigital
      ? digitalSelection.map((item) => `${state.equipment.find((equipment) => equipment.id === item.id)?.Equipement || 'Équipement'} × ${item.quantity}`).join(', ')
      : isEPS
        ? epsSelection.map((item) => `${state.epsEquipment.find((equipment) => equipment.id === item.id)?.Equipement || 'Équipement EPS'} × ${item.quantity}`).join(', ')
      : `${gameIds.length} jeu${gameIds.length > 1 ? 'x' : ''}`;
  const bookingType = isDigital || isEPS || isPedagogy ? 'la pré-réservation' : 'la réservation';
  if (!confirm(`Confirmer ${bookingType} de ${summary} du ${formatDate(loanDate)} au ${formatDate(endDate)} ?`)) return;
  const printWindow = window.open('', '_blank');
  const endpoint = isBooks ? '/api/book-loans/batch' : isPedagogy ? '/api/pedagogy-loans/batch' : isScience ? '/api/science-loans/batch' : isDigital ? '/api/digital-loans/batch' : isEPS ? '/api/eps-loans/batch' : '/api/loans/batch';
  const payload = isBooks ? { ...data, books: bookSelection } : isPedagogy ? { ...data, book_id: pedagogySelection[0] } : isScience ? { ...data, equipment: [{ id: scienceSelection[0] }] } : isDigital ? { ...data, equipment: digitalSelection } : isEPS ? { ...data, equipment: epsSelection } : { ...data, game_ids: gameIds };
  const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  const result = await response.json();
  if (!response.ok) {
    printWindow?.close();
    if ((isDigital || isEPS || isPedagogy || isScience) && response.status === 409) {
      alert(result.detail);
    }
    $('#form-error').textContent = result.detail || 'La réservation n’a pas pu être enregistrée.';
    return;
  }
  const returnDate = result[0]?.return_date || endDate;
  const resources = isBooks
    ? bookSelection.map((item) => `${state.books.find((book) => book.id === item.id)?.Titre || 'Série'} × ${item.quantity}`)
    : isPedagogy
      ? [state.pedagogyBooks.find((book) => book.id === pedagogySelection[0])?.Titre || 'Livre pédagogique']
    : isScience
      ? [state.scienceEquipment.find((item) => item.id === scienceSelection[0])?.Equipement || 'Matériel scientifique']
    : isDigital
      ? digitalSelection.map((item) => `${state.equipment.find((equipment) => equipment.id === item.id)?.Equipement || 'Équipement'} × ${item.quantity}`)
      : isEPS
        ? epsSelection.map((item) => `${state.epsEquipment.find((equipment) => equipment.id === item.id)?.Equipement || 'Équipement EPS'} × ${item.quantity}`)
      : state.selectedGames;
  if (printWindow) printSheet(isDigital || isEPS || isPedagogy ? 'Fiche de pré-réservation' : 'Fiche d’emprunt', data, resources, loanDate, returnDate, printWindow);
  if (isBooks) {
    state.bookLoans.push(...result);
    closeModal();
    renderSeriesCalendar();
    refreshBookData()
      .then(renderSeriesCalendar)
      .catch((error) => console.error('Actualisation du stock après réservation impossible :', error));
  } else if (isPedagogy) {
    state.pedagogyLoans.push(...result);
    closeModal();
    renderPedagogyCalendar();
    clearPedagogySelection();
    refreshPedagogyData().catch((error) => console.error('Actualisation des livres pédagogiques après pré-réservation impossible :', error));
  } else if (isScience) {
    state.scienceLoans.push(...result);
    closeModal();
    renderScienceCalendar();
    clearScienceSelection();
    refreshScienceData().catch((error) => console.error('Actualisation des réservations scientifiques impossible :', error));
  } else if (isDigital) {
    state.digitalLoans.push(...result);
    closeModal();
    renderDigitalCalendar();
    clearEquipmentSelection();
    refreshDigitalData().catch((error) => console.error('Actualisation du stock numérique après pré-réservation impossible :', error));
  } else if (isEPS) {
    state.epsLoans.push(...result);
    closeModal();
    renderEPSCalendar();
    clearEpsSelection();
    refreshEPSData().catch((error) => console.error('Actualisation du stock EPS après pré-réservation impossible :', error));
  } else {
    state.loans.push(...result);
    closeModal();
    renderCalendar();
    clearGameSelection();
  }
  const emailStatus = response.headers.get('X-Email-Status');
  const emailError = response.headers.get('X-Email-Error');
  const emailTrackingStatus = response.headers.get('X-Email-Tracking-Status');
  const emailTrackingError = response.headers.get('X-Email-Tracking-Error');
  const managerEmailStatus = response.headers.get('X-Manager-Email-Status');
  const managerEmailError = response.headers.get('X-Manager-Email-Error');
  const stockStatus = response.headers.get('X-Stock-Status');
  const printStatus = printWindow ? 'La fiche est prête à imprimer en PDF.' : 'Autorisez les fenêtres surgissantes pour imprimer la fiche.';
  const emailMessage = emailStatus === 'sending'
    ? 'Le courriel de confirmation est en cours d’envoi.'
    : emailStatus === 'pending'
    ? isBooks ? 'Le courriel de confirmation sera envoyé le jour de l’emprunt.' : 'Le courriel de confirmation est en cours d’envoi.'
    : emailStatus === 'sent'
      ? 'Le courriel de confirmation a été envoyé.'
      : `Échec du courriel : ${emailError ? decodeURIComponent(emailError) : 'aucun détail reçu'}.`;
  const managerEmailMessage = managerEmailStatus === 'sent'
    ? 'Le gestionnaire a été informé.'
    : managerEmailStatus === 'partial'
      ? `Seul un des gestionnaires a été informé : ${managerEmailError ? decodeURIComponent(managerEmailError) : 'un envoi a échoué'}.`
      : `Échec du courriel au gestionnaire : ${managerEmailError ? decodeURIComponent(managerEmailError) : 'aucun détail reçu'}.`;
  if (isDigital || isEPS || isPedagogy) {
    const messages = ['Pré-réservation enregistrée.'];
    messages.push(emailStatus === 'sent'
      ? 'Le courriel de réception a été envoyé au demandeur.'
      : `Échec du courriel au demandeur : ${emailError ? decodeURIComponent(emailError) : 'aucun détail reçu'}.`);
    messages.push(managerEmailStatus === 'sent'
      ? 'Les gestionnaires ont été informés.'
      : managerEmailStatus === 'partial'
        ? `Seul un des gestionnaires a été informé : ${managerEmailError ? decodeURIComponent(managerEmailError) : 'un envoi a échoué'}.`
        : `Échec du courriel aux gestionnaires : ${managerEmailError ? decodeURIComponent(managerEmailError) : 'aucun détail reçu'}.`);
    if (emailTrackingStatus === 'failed') {
      messages.push(`Le suivi du courriel au demandeur n’a pas été enregistré dans Grist${emailTrackingError ? ` : ${decodeURIComponent(emailTrackingError)}` : '.'}`);
    }
    if (stockStatus === 'failed') messages.push('La mise à jour du stock Grist a échoué.');
    messages.push(printStatus);
    if (isEPS) messages[0] = 'Pré-réservation EPS enregistrée.';
    if (isPedagogy) messages[0] = 'Pré-réservation de livre pédagogique enregistrée.';
    showToast(messages.join(' '));
  } else {
    showToast(`Réservation enregistrée. ${printStatus} ${emailMessage} ${managerEmailMessage}`);
  }
}
function pendingDigitalBookings() {
  const grouped = new Map();
  for (const loan of state.digitalLoans) {
    if (loan.is_approved || !loan.is_active) continue;
    const key = [loan.name, loan.first_name, loan.professional_email, loan.school, loan.loan_date, loan.return_date].join('\u001f');
    if (!grouped.has(key)) grouped.set(key, { ...loan, ids: [], entries: [] });
    const booking = grouped.get(key);
    booking.ids.push(loan.id);
    booking.entries.push(loan);
  }
  return [...grouped.values()].sort((first, second) => first.loan_date.localeCompare(second.loan_date));
}
function activeDigitalBookings() {
  const grouped = new Map();
  for (const loan of state.digitalLoans) {
    if (!loan.is_active) continue;
    const key = [loan.name, loan.first_name, loan.professional_email, loan.school, loan.loan_date, loan.return_date].join('\u001f');
    if (!grouped.has(key)) grouped.set(key, { ...loan, ids: [], entries: [] });
    const booking = grouped.get(key);
    booking.ids.push(loan.id);
    booking.entries.push(loan);
  }
  return [...grouped.values()].sort((first, second) => first.return_date.localeCompare(second.return_date));
}
function pendingEpsBookings() {
  return allBookings('eps').filter((booking) => !booking.is_approved && booking.is_active)
    .sort((first, second) => first.loan_date.localeCompare(second.loan_date));
}
function activeEpsBookings() {
  return allBookings('eps').filter((booking) => booking.is_active)
    .sort((first, second) => first.return_date.localeCompare(second.return_date));
}
function activeScienceBookings() {
  return allBookings('science').filter((booking) => booking.is_active)
    .sort((first, second) => first.return_date.localeCompare(second.return_date));
}
function openScienceBooking(booking) {
  const modal = $('#science-reservations-modal');
  if (modal) modal.hidden = true;
  state.collection = 'science';
  const equipment = state.scienceEquipment.find((item) => item.id === booking.equipment_id);
  state.selectedScience = equipment ? [equipment] : [];
  const today = iso(new Date());
  const date = today < booking.loan_date ? booking.loan_date : today;
  state.month = new Date(`${date}T12:00:00`);
  if (location.hash !== '#sciences') location.hash = '#sciences';
  route();
  document.querySelectorAll('#science-body tr').forEach((row) => {
    const selected = state.selectedScience.some((item) => item.id === Number(row.dataset.scienceId));
    row.classList.toggle('selected', selected);
    row.querySelector('input[type="radio"]').checked = selected;
  });
  $('#science-empty-calendar').hidden = !state.selectedScience.length;
  $('#science-calendar-content').hidden = !state.selectedScience.length;
  if (equipment) $('#science-selected').textContent = equipment.Equipement;
  renderScienceCalendar();
  openManageModal(date, booking.id);
}
async function showScienceReservations() {
  const modal = ensureEpsManagerModal('science-reservations-modal', 'Réservations Sciences', 'close-science-reservations');
  const list = modal.querySelector('#science-reservations-modal-list');
  list.innerHTML = '<p class="modal-note">Chargement des réservations…</p>';
  modal.hidden = false;
  try {
    if (!state.scienceEquipment.length) await loadScience();
    await refreshScienceData();
    const bookings = activeScienceBookings();
    if (!bookings.length) list.innerHTML = '<p class="modal-note">Aucune réservation de matériel scientifique en cours.</p>';
    else {
      list.innerHTML = `<div class="table-wrap"><table class="digital-loans-table"><thead><tr><th>Matériel</th><th>Emprunté par</th><th>Du… au…</th></tr></thead><tbody>${bookings.map((booking, index) => `<tr><td><button class="digital-loan-open" data-science-booking="${index}" type="button">${escapeHtml(booking.equipment_name)}</button></td><td>${escapeHtml(booking.first_name)} ${escapeHtml(booking.name)}</td><td>Du ${formatDate(booking.loan_date)} au ${formatDate(booking.return_date)}</td></tr>`).join('')}</tbody></table></div>`;
      list.querySelectorAll('[data-science-booking]').forEach((button) => button.addEventListener('click', () => {
        const booking = bookings[Number(button.dataset.scienceBooking)];
        if (booking) openScienceBooking(booking);
      }));
    }
  } catch (error) {
    list.innerHTML = `<p class="form-error">${escapeHtml(error.message)}</p>`;
  }
}
function pendingPedagogyBookings() {
  return allBookings('pedagogy').filter((booking) => !booking.is_approved && booking.is_active)
    .sort((first, second) => first.loan_date.localeCompare(second.loan_date));
}
function activePedagogyBookings() {
  return allBookings('pedagogy').filter((booking) => booking.is_active)
    .sort((first, second) => first.return_date.localeCompare(second.return_date));
}
function openPedagogyBooking(booking) {
  for (const id of ['pedagogy-loans-modal', 'pedagogy-pending-modal']) {
    const modal = $(`#${id}`);
    if (modal) modal.hidden = true;
  }
  state.collection = 'pedagogy';
  const book = state.pedagogyBooks.find((item) => item.id === booking.book_id);
  state.selectedPedagogy = book ? [{ ...book }] : [];
  const today = iso(new Date());
  const date = today < booking.loan_date ? booking.loan_date : today;
  state.month = new Date(`${date}T12:00:00`);
  if (location.hash !== '#pedagogie') location.hash = '#pedagogie';
  route();
  document.querySelectorAll('#pedagogy-body tr').forEach((row) => {
    const selected = state.selectedPedagogy.some((item) => item.id === Number(row.dataset.pedagogyId));
    row.classList.toggle('selected', selected);
    row.querySelector('input[type="radio"]').checked = selected;
  });
  $('#pedagogy-empty-calendar').hidden = !state.selectedPedagogy.length;
  $('#pedagogy-calendar-content').hidden = !state.selectedPedagogy.length;
  if (book) $('#pedagogy-selected').textContent = book.Titre;
  renderPedagogyCalendar();
  openManageModal(date, booking.id);
}
function ensurePendingReservationsModal() {
  let modal = $('#pending-reservations-modal');
  if (modal) return modal;
  modal = document.createElement('div');
  modal.id = 'pending-reservations-modal';
  modal.className = 'modal-backdrop';
  modal.hidden = true;
  modal.innerHTML = '<div class="modal manage-modal" role="dialog" aria-modal="true" aria-labelledby="pending-reservations-title"><button class="modal-close" id="close-pending-reservations" type="button" aria-label="Fermer">×</button><p class="eyebrow">Espace gestionnaire</p><h2 id="pending-reservations-title">Réservations numériques en attente</h2><p class="modal-note">Matériel demandé et période de réservation.</p><div id="pending-reservations-list"></div></div>';
  document.body.append(modal);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) modal.hidden = true;
  });
  modal.querySelector('#close-pending-reservations').addEventListener('click', () => { modal.hidden = true; });
  return modal;
}
function ensureDigitalLoansModal() {
  let modal = $('#digital-loans-modal');
  if (modal) return modal;
  modal = document.createElement('div');
  modal.id = 'digital-loans-modal';
  modal.className = 'modal-backdrop';
  modal.hidden = true;
  modal.innerHTML = '<div class="modal manage-modal" role="dialog" aria-modal="true" aria-labelledby="digital-loans-title"><button class="modal-close" id="close-digital-loans" type="button" aria-label="Fermer">×</button><p class="eyebrow">Espace gestionnaire</p><h2 id="digital-loans-title">Emprunts numériques en cours</h2><p class="modal-note">Sélectionnez une réservation pour consulter son détail et ses actions.</p><div id="digital-loans-list"></div></div>';
  document.body.append(modal);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) modal.hidden = true;
  });
  modal.querySelector('#close-digital-loans').addEventListener('click', () => { modal.hidden = true; });
  return modal;
}
function updatePendingReservationsButton() {
  const button = $('#pending-reservations-button');
  if (!button) return;
  const count = pendingDigitalBookings().length;
  button.textContent = `Numérique à valider (${count})`;
  button.setAttribute('aria-label', `${count} réservation${count === 1 ? '' : 's'} numérique${count === 1 ? '' : 's'} en attente de validation`);
  button.classList.toggle('has-pending', count > 0);
  const modal = $('#pending-reservations-modal');
  if (!count && modal && !modal.hidden) modal.hidden = true;
}
function openDigitalBooking(booking) {
  const pendingModal = $('#pending-reservations-modal');
  if (pendingModal) pendingModal.hidden = true;
  const digitalLoansModal = $('#digital-loans-modal');
  if (digitalLoansModal) digitalLoansModal.hidden = true;
  state.collection = 'digital';
  state.selectedEquipment = [...new Map(booking.entries.map((loan) => {
    const equipment = state.equipment.find((item) => item.id === loan.equipment_id);
    return equipment ? [equipment.id, { ...equipment, requested_quantity: 1 }] : null;
  }).filter(Boolean)).values()];
  const today = iso(new Date());
  const manageDate = today < booking.loan_date ? booking.loan_date : today;
  state.month = new Date(`${manageDate}T12:00:00`);
  if (location.hash !== '#numerique') location.hash = '#numerique';
  route();
  document.querySelectorAll('#digital-body tr').forEach((row) => {
    const selected = state.selectedEquipment.some((item) => item.id === Number(row.dataset.equipmentId));
    row.classList.toggle('selected', selected);
    row.querySelector('input[type="radio"]').checked = selected;
  });
  $('#digital-empty-calendar').hidden = state.selectedEquipment.length > 0;
  $('#digital-calendar-content').hidden = state.selectedEquipment.length === 0;
  $('#digital-selected').textContent = state.selectedEquipment.map((item) => item.Equipement).join(' + ');
  renderDigitalCalendar();
  openManageModal(manageDate, booking.id);
}
function showDigitalLoans() {
  const modal = ensureDigitalLoansModal();
  const bookings = activeDigitalBookings();
  const list = modal.querySelector('#digital-loans-list');
  if (!bookings.length) {
    list.innerHTML = '<p class="modal-note">Aucun emprunt numérique en cours.</p>';
  } else {
    list.innerHTML = `<div class="table-wrap"><table class="digital-loans-table"><thead><tr><th>Nom de l’équipement</th><th>Emprunté par</th><th>Du… au…</th></tr></thead><tbody>${bookings.map((booking, index) => {
      const equipment = booking.entries.map((loan) => `${escapeHtml(loan.equipment_name)} × ${escapeHtml(loan.quantity)}`).join(', ');
      const borrower = `${escapeHtml(booking.first_name)} ${escapeHtml(booking.name)}`;
      return `<tr><td><button class="digital-loan-open" data-active-booking="${index}" type="button">${equipment}</button></td><td>${borrower}</td><td>Du ${formatDate(booking.loan_date)} au ${formatDate(booking.return_date)}</td></tr>`;
    }).join('')}</tbody></table></div>`;
    list.querySelectorAll('[data-active-booking]').forEach((button) => button.addEventListener('click', () => {
      const booking = bookings[Number(button.dataset.activeBooking)];
      if (booking) openDigitalBooking(booking);
    }));
  }
  modal.hidden = false;
}
function showPendingReservations() {
  const modal = ensurePendingReservationsModal();
  const bookings = pendingDigitalBookings();
  const list = modal.querySelector('#pending-reservations-list');
  if (!bookings.length) {
    list.innerHTML = '<p class="modal-note">Aucune réservation numérique en attente de validation.</p>';
  } else {
    list.innerHTML = bookings.map((booking, index) => {
      const equipment = booking.entries.map((loan) => `${escapeHtml(loan.equipment_name)} × ${escapeHtml(loan.quantity)}`).join(', ');
      return `<article class="manage-item pending-reservation"><div><strong>${equipment}</strong><span>${escapeHtml(booking.first_name)} ${escapeHtml(booking.name)} · ${formatDate(booking.loan_date)} au ${formatDate(booking.return_date)}</span></div><div class="manage-actions"><button class="secondary-button" data-pending-booking="${index}" type="button">Ouvrir</button></div></article>`;
    }).join('');
    list.querySelectorAll('[data-pending-booking]').forEach((button) => button.addEventListener('click', () => {
      const booking = bookings[Number(button.dataset.pendingBooking)];
      if (booking) openDigitalBooking(booking);
    }));
  }
  modal.hidden = false;
}
function ensureEpsManagerModal(id, title, closeId) {
  let modal = $(`#${id}`);
  if (modal) return modal;
  modal = document.createElement('div');
  modal.id = id;
  modal.className = 'modal-backdrop';
  modal.hidden = true;
  modal.innerHTML = `<div class="modal manage-modal" role="dialog" aria-modal="true"><button class="modal-close" id="${closeId}" type="button" aria-label="Fermer">×</button><p class="eyebrow">Espace gestionnaire</p><h2>${title}</h2><p class="modal-note">Sélectionnez une réservation pour consulter son détail et ses actions.</p><div id="${id}-list"></div></div>`;
  document.body.append(modal);
  modal.addEventListener('click', (event) => { if (event.target === modal) modal.hidden = true; });
  modal.querySelector(`#${closeId}`).addEventListener('click', () => { modal.hidden = true; });
  return modal;
}
function openEpsBooking(booking) {
  const modal = $('#eps-loans-modal');
  if (modal) modal.hidden = true;
  const pendingModal = $('#eps-pending-modal');
  if (pendingModal) pendingModal.hidden = true;
  state.collection = 'eps';
  const equipment = state.epsEquipment.find((item) => item.id === booking.equipment_id);
  state.selectedEps = equipment ? [{ ...equipment, requested_quantity: 1 }] : [];
  const today = iso(new Date());
  const date = today < booking.loan_date ? booking.loan_date : today;
  state.month = new Date(`${date}T12:00:00`);
  if (location.hash !== '#eps') location.hash = '#eps';
  route();
  document.querySelectorAll('#eps-body tr').forEach((row) => {
    const selected = state.selectedEps.some((item) => item.id === Number(row.dataset.epsId));
    row.classList.toggle('selected', selected);
    row.querySelector('input[type="radio"]').checked = selected;
  });
  $('#eps-empty-calendar').hidden = !state.selectedEps.length;
  $('#eps-calendar-content').hidden = !state.selectedEps.length;
  if (equipment) $('#eps-selected').textContent = equipment.Equipement;
  renderEPSCalendar();
  openManageModal(date, booking.id);
}
function showEpsLoans() {
  const modal = ensureEpsManagerModal('eps-loans-modal', 'Emprunts EPS', 'close-eps-loans');
  const bookings = activeEpsBookings();
  const list = modal.querySelector('#eps-loans-modal-list');
  if (!bookings.length) list.innerHTML = '<p class="modal-note">Aucun emprunt EPS en cours.</p>';
  else {
    list.innerHTML = `<div class="table-wrap"><table class="digital-loans-table"><thead><tr><th>Nom de l’équipement</th><th>Emprunté par</th><th>Du… au…</th></tr></thead><tbody>${bookings.map((booking, index) => `<tr><td><button class="digital-loan-open" data-eps-booking="${index}" type="button">${escapeHtml(booking.equipment_name)} × ${escapeHtml(booking.quantity)}</button></td><td>${escapeHtml(booking.first_name)} ${escapeHtml(booking.name)}</td><td>Du ${formatDate(booking.loan_date)} au ${formatDate(booking.return_date)}</td></tr>`).join('')}</tbody></table></div>`;
    list.querySelectorAll('[data-eps-booking]').forEach((button) => button.addEventListener('click', () => {
      const booking = bookings[Number(button.dataset.epsBooking)];
      if (booking) openEpsBooking(booking);
    }));
  }
  modal.hidden = false;
}
function showPendingEpsReservations() {
  const modal = ensureEpsManagerModal('eps-pending-modal', 'EPS à valider', 'close-eps-pending');
  const bookings = pendingEpsBookings();
  const list = modal.querySelector('#eps-pending-modal-list');
  if (!bookings.length) list.innerHTML = '<p class="modal-note">Aucune pré-réservation EPS en attente de validation.</p>';
  else {
    list.innerHTML = bookings.map((booking, index) => `<article class="manage-item"><div><strong>${escapeHtml(booking.equipment_name)} × ${escapeHtml(booking.quantity)}</strong><span>${escapeHtml(booking.first_name)} ${escapeHtml(booking.name)} · ${formatDate(booking.loan_date)} au ${formatDate(booking.return_date)}</span></div><div class="manage-actions"><button class="secondary-button" data-eps-pending="${index}" type="button">Ouvrir</button></div></article>`).join('');
    list.querySelectorAll('[data-eps-pending]').forEach((button) => button.addEventListener('click', () => {
      const booking = bookings[Number(button.dataset.epsPending)];
      if (booking) openEpsBooking(booking);
    }));
  }
  modal.hidden = false;
}
function updatePendingEpsButton() {
  const button = $('#eps-pending-button');
  if (!button) return;
  const count = pendingEpsBookings().length;
  button.textContent = `EPS à valider (${count})`;
  button.setAttribute('aria-label', `${count} réservation${count === 1 ? '' : 's'} EPS en attente de validation`);
  button.classList.toggle('has-pending', count > 0);
  const modal = $('#eps-pending-modal');
  if (!count && modal && !modal.hidden) modal.hidden = true;
}
function updatePendingPedagogyButton() {
  const button = $('#pedagogy-pending-button');
  if (!button) return;
  const count = pendingPedagogyBookings().length;
  button.textContent = `Pédagogie à valider (${count})`;
  button.setAttribute('aria-label', `${count} pré-réservation${count === 1 ? '' : 's'} pédagogique${count === 1 ? '' : 's'} en attente de validation`);
  button.classList.toggle('has-pending', count > 0);
  const modal = $('#pedagogy-pending-modal');
  if (!count && modal && !modal.hidden) modal.hidden = true;
}
async function showPedagogyLoans() {
  const modal = ensureEpsManagerModal('pedagogy-loans-modal', 'Emprunts livres pédagogiques', 'close-pedagogy-loans');
  const list = modal.querySelector('#pedagogy-loans-modal-list');
  list.innerHTML = '<p class="modal-note">Chargement des emprunts…</p>';
  modal.hidden = false;
  try {
    if (!state.pedagogyLoaded) await loadPedagogy();
    await refreshPedagogyData();
    const bookings = activePedagogyBookings();
    if (!bookings.length) list.innerHTML = '<p class="modal-note">Aucun emprunt de livre pédagogique en cours.</p>';
    else {
      list.innerHTML = `<div class="table-wrap"><table class="digital-loans-table"><thead><tr><th>Nom de l’équipement</th><th>Emprunté par</th><th>Du… au…</th></tr></thead><tbody>${bookings.map((booking, index) => `<tr><td><button class="digital-loan-open" data-pedagogy-booking="${index}" type="button">${escapeHtml(booking.book_title)}</button></td><td>${escapeHtml(booking.first_name)} ${escapeHtml(booking.name)}</td><td>Du ${formatDate(booking.loan_date)} au ${formatDate(booking.return_date)}</td></tr>`).join('')}</tbody></table></div>`;
      list.querySelectorAll('[data-pedagogy-booking]').forEach((button) => button.addEventListener('click', () => {
        const booking = bookings[Number(button.dataset.pedagogyBooking)];
        if (booking) openPedagogyBooking(booking);
      }));
    }
  } catch (error) {
    list.innerHTML = `<p class="form-error">${escapeHtml(error.message)}</p>`;
  }
}
async function showPendingPedagogyReservations() {
  const modal = ensureEpsManagerModal('pedagogy-pending-modal', 'Pédagogie à valider', 'close-pedagogy-pending');
  const list = modal.querySelector('#pedagogy-pending-modal-list');
  list.innerHTML = '<p class="modal-note">Chargement des demandes…</p>';
  modal.hidden = false;
  try {
    if (!state.pedagogyLoaded) await loadPedagogy();
    await refreshPedagogyData();
    const bookings = pendingPedagogyBookings();
    if (!bookings.length) list.innerHTML = '<p class="modal-note">Aucune pré-réservation pédagogique en attente de validation.</p>';
    else {
      list.innerHTML = bookings.map((booking, index) => `<article class="manage-item pending-reservation"><div><strong>${escapeHtml(booking.book_title)}</strong><span>${escapeHtml(booking.first_name)} ${escapeHtml(booking.name)} · ${formatDate(booking.loan_date)} au ${formatDate(booking.return_date)}</span></div><div class="manage-actions"><button class="secondary-button" data-pedagogy-pending="${index}" type="button">Ouvrir</button></div></article>`).join('');
      list.querySelectorAll('[data-pedagogy-pending]').forEach((button) => button.addEventListener('click', () => {
        const booking = bookings[Number(button.dataset.pedagogyPending)];
        if (booking) openPedagogyBooking(booking);
      }));
    }
  } catch (error) {
    list.innerHTML = `<p class="form-error">${escapeHtml(error.message)}</p>`;
  }
}
function syncManagerButtons() {
  $('#manager-button').hidden = state.manager;
  $('#logout-manager').hidden = !state.manager;
  syncScienceEditing();
  let dashboard = $('#manager-dashboard');
  if (!dashboard) {
    dashboard = document.createElement('section');
    dashboard.id = 'manager-dashboard';
    dashboard.className = 'manager-dashboard';
    dashboard.setAttribute('aria-label', 'Actions de gestionnaire');
    dashboard.innerHTML = '<p class="eyebrow">Espace gestionnaire</p><div class="manager-dashboard-grid"><button id="digital-loans-button" class="manager-button" type="button">Emprunts numériques</button><button id="pending-reservations-button" class="manager-button pending-reservations-button" type="button"></button><button id="eps-loans-button" class="manager-button" type="button">Emprunts EPS</button><button id="eps-pending-button" class="manager-button pending-reservations-button" type="button"></button><button id="pedagogy-loans-button" class="manager-button" type="button">Emprunts livres pédagogiques</button><button id="pedagogy-pending-button" class="manager-button pending-reservations-button" type="button"></button><button id="science-reservations-button" class="manager-button" type="button">Réservations Sciences</button><button id="manager-bookings-button" class="manager-button" type="button">Réservations jeux et livres</button></div>';
    $('#home-view').querySelector('.hero').after(dashboard);
    $('#digital-loans-button').addEventListener('click', showDigitalLoans);
    $('#pending-reservations-button').addEventListener('click', showPendingReservations);
    $('#eps-loans-button').addEventListener('click', showEpsLoans);
    $('#eps-pending-button').addEventListener('click', showPendingEpsReservations);
    $('#pedagogy-loans-button').addEventListener('click', showPedagogyLoans);
    $('#pedagogy-pending-button').addEventListener('click', showPendingPedagogyReservations);
    $('#science-reservations-button').addEventListener('click', showScienceReservations);
    $('#manager-bookings-button').addEventListener('click', showManagerBookings);
  }
  dashboard.hidden = !state.manager;
  if (state.manager && !state.pedagogyLoaded && !state.pedagogyLoading) {
    state.pedagogyLoading = true;
    loadPedagogy()
      .catch((error) => showToast(`Les réservations pédagogiques n’ont pas pu être chargées : ${error.message}`))
      .finally(() => { state.pedagogyLoading = false; });
  }
  updatePendingReservationsButton();
  updatePendingEpsButton();
  updatePendingPedagogyButton();
}
window.addEventListener('hashchange', syncManagerButtons);
syncManagerButtons();
async function loginManager(event) { event.preventDefault(); const form = event.currentTarget; const response = await fetch('/api/manager/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: form.password.value }) }); const result = await response.json(); if (!response.ok) { $('#manager-error').textContent = result.detail || 'Connexion impossible.'; return; } state.manager = true; syncManagerButtons(); form.reset(); $('#manager-modal').hidden = true; if (location.hash !== '#home') location.hash = '#home'; route(); if (state.selectedGames.length) renderCalendar(); if (state.selectedBooks.length) renderSeriesCalendar(); if (state.selectedEquipment.length) renderDigitalCalendar(); try { await Promise.all([loadDigital(), loadEPS()]); updatePendingReservationsButton(); updatePendingEpsButton(); } catch (error) { showToast(`Mode gestionnaire activé, mais les réservations n’ont pas pu être chargées : ${error.message}`); } }
function openManagerModal() { $('#manager-error').textContent = ''; $('#manager-modal').hidden = false; $('#manager-password').focus(); }
function closeManagerModal() { $('#manager-modal').hidden = true; }
async function logoutManager() {
  showToast('Déconnexion en cours…');
  state.manager = false;
  syncManagerButtons();
  $('#home-view').hidden = false;
  $('#games-view').hidden = true;
  $('#series-view').hidden = true;
  $('#digital-view').hidden = true;
  $('#eps-view').hidden = true;
  $('#pedagogy-view').hidden = true;
  $('#science-view').hidden = true;
  if (location.hash !== '#home') location.hash = '#home';
  try { clearGameSelection(); } catch (error) { console.error('Nettoyage de la sélection des jeux impossible :', error); }
  try { clearBookSelection(); } catch (error) { console.error('Nettoyage de la sélection des séries impossible :', error); }
  try { clearPedagogySelection(); } catch (error) { console.error('Nettoyage de la sélection des livres pédagogiques impossible :', error); }
  try { clearScienceSelection(); } catch (error) { console.error('Nettoyage de la sélection Sciences impossible :', error); }
  try { clearEquipmentSelection(); } catch (error) { console.error('Nettoyage de la sélection numérique impossible :', error); }
  try { clearEpsSelection(); } catch (error) { console.error('Nettoyage de la sélection EPS impossible :', error); }
  closeManageModal();
  closeManagerModal();
  const pendingModal = $('#pending-reservations-modal');
  if (pendingModal) pendingModal.hidden = true;
  const epsPendingModal = $('#eps-pending-modal');
  if (epsPendingModal) epsPendingModal.hidden = true;
  const scienceReservationsModal = $('#science-reservations-modal');
  if (scienceReservationsModal) scienceReservationsModal.hidden = true;
  for (const id of ['pedagogy-loans-modal', 'pedagogy-pending-modal']) {
    const pedagogyModal = $(`#${id}`);
    if (pedagogyModal) pedagogyModal.hidden = true;
  }
  try {
    const response = await fetch('/api/manager/logout', { method: 'POST', cache: 'no-store', credentials: 'same-origin' });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.detail || `Erreur HTTP ${response.status}`);
    showToast('Déconnexion effectuée. Retour à l’accueil…');
    window.location.replace('/#home');
  } catch (error) {
    showToast(`Interface publique rétablie, mais la session serveur n’a pas été effacée : ${error.message || 'erreur réseau'}`);
  }
}
$('#logout-manager').addEventListener('click', logoutManager);
function bookingResources(booking) {
  return booking.entries.map((loan) => booking.collection === 'books'
    ? `${state.books.find((item) => item.id === loan.book_id)?.Titre || 'Série'} × ${loan.quantity}`
    : booking.collection === 'pedagogy'
      ? loan.book_title || 'Livre pédagogique'
    : booking.collection === 'science'
      ? loan.equipment_name || 'Matériel scientifique'
    : booking.collection === 'digital'
      ? `${state.equipment.find((item) => item.id === loan.equipment_id)?.Equipement || loan.equipment_name || 'Équipement'} × ${loan.quantity}`
      : booking.collection === 'eps'
        ? `${state.epsEquipment.find((item) => item.id === loan.equipment_id)?.Equipement || loan.equipment_name || 'Matériel EPS'} × ${loan.quantity}`
      : state.games.find((item) => item.id === loan.game_id)?.Titre || 'Jeu');
}
function openManageModal(date, bookingId) {
  const bookings = bookingId
    ? allBookings().filter((booking) => booking.id === bookingId)
    : loansForDate(date);
  if (!bookings.length) return;
  $('#manage-modal').dataset.date = date;
  if (bookingId) $('#manage-modal').dataset.bookingId = String(bookingId);
  else delete $('#manage-modal').dataset.bookingId;
  $('#manage-date').textContent = formatDate(date);
  $('#manage-list').innerHTML = bookings.map((booking) => {
    const resources = bookingResources(booking);
    const requiresApproval = booking.collection === 'digital' || booking.collection === 'eps' || booking.collection === 'pedagogy';
    const canRemind = requiresApproval || booking.collection === 'science';
    const status = requiresApproval ? booking.is_approved ? ' · Validée' : ' · En attente de validation' : '';
    const approvalControl = state.manager && requiresApproval
      ? `<label class="manager-approval"><input type="checkbox" data-approve-id="${booking.id}" ${booking.is_approved ? 'checked' : ''} ${booking.is_approved && booking.confirmation_sent ? 'disabled' : ''} ${booking.is_approved && !booking.confirmation_sent ? 'title="Cliquer pour réessayer l’envoi du courriel"' : ''}> Validée</label>`
      : '';
    const reminderAction = canRemind
      && booking.entries.every((loan) => loan.is_active)
      && booking.return_date <= iso(new Date())
      ? `<button class="secondary-button" data-reminder-id="${booking.id}" type="button">Envoyer un rappel</button>`
      : '';
    const returnAction = requiresApproval && !booking.is_approved
      ? ''
      : `<button class="secondary-button" data-return-id="${booking.id}" data-return-date="${date}" type="button">Enregistrer le retour à cette date</button>`;
    const managerActions = state.manager
      ? `${reminderAction}${returnAction}<button class="danger-button" data-delete-id="${booking.id}" data-return-date="${date}" type="button">Annuler toute la réservation</button>`
      : '';
    return `<article class="manage-item"><div><strong>${escapeHtml(resources.join(' + '))}</strong><span>${escapeHtml(booking.name)} ${escapeHtml(booking.first_name)} · du ${formatDate(booking.loan_date)} au ${formatDate(booking.return_date)}${status}</span></div><div class="manage-actions">${approvalControl}<button class="secondary-button" data-print-id="${booking.id}" type="button">Fiche</button>${managerActions}</div></article>`;
  }).join('');
  $('#manage-modal').hidden = false;
  document.querySelectorAll('[data-print-id]').forEach((button) => button.addEventListener('click', () => printLoan(Number(button.dataset.printId))));
  document.querySelectorAll('[data-approve-id]').forEach((checkbox) => checkbox.addEventListener('change', () => approveDigitalBooking(Number(checkbox.dataset.approveId), checkbox)));
  document.querySelectorAll('[data-reminder-id]').forEach((button) => button.addEventListener('click', () => sendDigitalReminder(Number(button.dataset.reminderId), button)));
  document.querySelectorAll('[data-return-id]').forEach((button) => button.addEventListener('click', () => returnLoan(Number(button.dataset.returnId), button.dataset.returnDate)));
  document.querySelectorAll('[data-delete-id]').forEach((button) => button.addEventListener('click', () => deleteBooking(Number(button.dataset.deleteId), button.dataset.returnDate)));
}
function closeManageModal() { $('#manage-modal').hidden = true; }
async function approveDigitalBooking(id, control) {
  const booking = allBookings().find((item) => item.id === id);
  if (!booking) return;
  if (control instanceof HTMLInputElement && !control.checked) {
    if (!booking.is_approved || booking.confirmation_sent) return;
    control.checked = true;
  }
  control.disabled = true;
  try {
    const eps = booking.collection === 'eps';
    const pedagogy = booking.collection === 'pedagogy';
    const response = await fetch(pedagogy ? '/api/pedagogy-loans/approve' : eps ? '/api/eps-loans/approve' : '/api/digital-loans/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ loan_ids: booking.ids.map(Number) }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || 'La validation n’a pas pu être enregistrée dans Grist.');
    const ids = new Set(booking.ids.map(String));
    const source = pedagogy ? state.pedagogyLoans : eps ? state.epsLoans : state.digitalLoans;
    const updated = source.map((loan) => ids.has(String(loan.id))
        ? { ...loan, is_approved: true, confirmation_sent: result.email_status === 'sent' && result.tracking_status === 'saved' }
      : loan);
    if (pedagogy) state.pedagogyLoans = updated;
    else if (eps) state.epsLoans = updated;
    else state.digitalLoans = updated;
    updatePendingReservationsButton();
    if (pedagogy) {
      updatePendingPedagogyButton();
      if (state.selectedPedagogy.length) renderPedagogyCalendar();
    } else if (eps) {
      updatePendingEpsButton();
      if (state.selectedEps.length) renderEPSCalendar();
    } else if (state.selectedEquipment.length) renderDigitalCalendar();
    openManageModal($('#manage-modal').dataset.date, booking.id);
    if (result.email_status === 'sent' && result.tracking_status === 'saved') {
      showToast('Réservation validée et courriel de confirmation envoyé.');
    } else if (result.email_status === 'sent') {
      showToast(`Réservation validée et courriel envoyé, mais son suivi Grist a échoué : ${result.tracking_error || 'vérifiez Confirmation_Envoyee'}.`);
    } else {
      showToast(`Réservation validée, mais le courriel de confirmation a échoué : ${result.email_error || 'aucun détail reçu'}.`);
    }
  } catch (error) {
    if (control instanceof HTMLInputElement) control.checked = false;
    control.disabled = false;
    showToast(error.message || 'La validation a échoué.');
  }
}
async function sendDigitalReminder(id, control) {
  const booking = allBookings().find((item) => item.id === id);
  if (!booking) return;
  control.disabled = true;
  try {
    const reminderEndpoint = booking.collection === 'science'
      ? '/api/science-loans/reminder'
      : booking.collection === 'pedagogy'
      ? '/api/pedagogy-loans/reminder'
      : booking.collection === 'eps' ? '/api/eps-loans/reminder' : '/api/digital-loans/reminder';
    const response = await fetch(reminderEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ loan_ids: booking.ids.map(Number) }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || 'Le courriel de rappel n’a pas pu être envoyé.');
    showToast('Courriel de rappel envoyé à l’emprunteur.');
  } catch (error) {
    control.disabled = false;
    showToast(error.message || 'L’envoi du courriel de rappel a échoué.');
  }
}
async function returnLoan(id, date) {
  const booking = allBookings().find((item) => item.id === id);
  if (!booking || !confirm(`Enregistrer le retour de cette réservation à partir du ${formatDate(date)} ?`)) return;
  const printWindow = window.open('', '_blank');
  try {
    const response = await fetch('/api/loans/return', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ loan_ids: booking.ids.map(Number), return_date: date, collection: booking.collection }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || 'La date de retour n’a pas pu être enregistrée dans Grist.');
  } catch (error) {
    printWindow?.close();
    showToast(error.message || 'La date de retour n’a pas pu être enregistrée dans Grist.');
    return;
  }
  const occupiedUntil = iso(new Date(new Date(`${date}T12:00:00`).getTime() - 86400000));
  const ids = new Set(booking.ids.map(String));
  const source = booking.collection === 'books' ? state.bookLoans : booking.collection === 'pedagogy' ? state.pedagogyLoans : booking.collection === 'digital' ? state.digitalLoans : booking.collection === 'eps' ? state.epsLoans : state.loans;
  const updated = source.map((loan) => ids.has(String(loan.id))
    ? { ...loan, return_date: date, occupied_until: occupiedUntil, is_active: false }
    : loan);
  if (booking.collection === 'books') state.bookLoans = updated;
  else if (booking.collection === 'pedagogy') state.pedagogyLoans = updated;
  else if (booking.collection === 'science') state.scienceLoans = updated;
  else if (booking.collection === 'digital') state.digitalLoans = updated;
  else if (booking.collection === 'eps') state.epsLoans = updated;
  else state.loans = updated;
  const resources = bookingResources(booking);
  closeManageModal();
  if (booking.collection === 'books') renderSeriesCalendar();
  else if (booking.collection === 'pedagogy') renderPedagogyCalendar();
  else if (booking.collection === 'science') renderScienceCalendar();
  else if (booking.collection === 'digital') renderDigitalCalendar();
  else if (booking.collection === 'eps') renderEPSCalendar();
  else renderCalendar();
  if (printWindow) printSheet('Fiche de retour', booking, resources, booking.loan_date, date, printWindow);
  if (booking.collection === 'digital') refreshDigitalData().catch((error) => console.error('Actualisation du stock numérique après retour impossible :', error));
  if (booking.collection === 'eps') refreshEPSData().catch((error) => console.error('Actualisation du stock EPS après retour impossible :', error));
  if (booking.collection === 'science') refreshScienceData().catch((error) => console.error('Actualisation des réservations Sciences après retour impossible :', error));
  showToast(`Retour enregistré dans Grist.${printWindow ? ' Fiche prête à imprimer en PDF.' : ''}`);
}
async function deleteBooking(id, returnDate) {
  const booking = allBookings().find((item) => item.id === id);
  if (!booking || !confirm('Annuler toute cette réservation ?')) return;
  const printWindow = window.open('', '_blank');
  try {
    const response = await fetch('/api/loans/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ loan_ids: booking.ids.map(Number), cancelled_date: returnDate, collection: booking.collection }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.detail || 'L’annulation n’a pas pu être enregistrée dans Grist.');
  } catch (error) {
    printWindow?.close();
    showToast(error.message || 'L’annulation n’a pas pu être enregistrée dans Grist.');
    return;
  }
  const removedIds = new Set(booking.ids.map(String));
  if (booking.collection === 'books') state.bookLoans = state.bookLoans.filter((loan) => !removedIds.has(String(loan.id)));
  else if (booking.collection === 'pedagogy') state.pedagogyLoans = state.pedagogyLoans.filter((loan) => !removedIds.has(String(loan.id)));
  else if (booking.collection === 'science') state.scienceLoans = state.scienceLoans.filter((loan) => !removedIds.has(String(loan.id)));
  else if (booking.collection === 'digital') state.digitalLoans = state.digitalLoans.filter((loan) => !removedIds.has(String(loan.id)));
  else if (booking.collection === 'eps') state.epsLoans = state.epsLoans.filter((loan) => !removedIds.has(String(loan.id)));
  else state.loans = state.loans.filter((loan) => !removedIds.has(String(loan.id)));
  if (booking.collection === 'digital') updatePendingReservationsButton();
  if (booking.collection === 'eps') updatePendingEpsButton();
  if (booking.collection === 'pedagogy') updatePendingPedagogyButton();
  closeManageModal();
  if (booking.collection === 'books') renderSeriesCalendar();
  else if (booking.collection === 'pedagogy') renderPedagogyCalendar();
  else if (booking.collection === 'science') renderScienceCalendar();
  else if (booking.collection === 'digital') renderDigitalCalendar();
  else if (booking.collection === 'eps') renderEPSCalendar();
  else renderCalendar();
  const resources = bookingResources(booking);
  if (printWindow) printSheet('Fiche de retour', booking, resources, booking.loan_date, returnDate, printWindow);
  if (booking.collection === 'digital') refreshDigitalData().catch((error) => console.error('Actualisation du stock numérique après annulation impossible :', error));
  if (booking.collection === 'eps') refreshEPSData().catch((error) => console.error('Actualisation du stock EPS après annulation impossible :', error));
  if (booking.collection === 'science') refreshScienceData().catch((error) => console.error('Actualisation des réservations Sciences après annulation impossible :', error));
  if (result.email_status === 'sent') showToast('Annulation enregistrée et courriel envoyé à l’emprunteur.');
  else showToast(`Annulation enregistrée, mais le courriel à l’emprunteur a échoué : ${result.email_error || 'aucun détail reçu'}.`);
}
function printLoan(id) {
  const booking = allBookings().find((item) => item.id === id);
  if (!booking) return;
  printSheet((booking.collection === 'digital' || booking.collection === 'eps' || booking.collection === 'pedagogy') && !booking.is_approved ? 'Fiche de pré-réservation' : 'Fiche d’emprunt',
    booking, bookingResources(booking), booking.loan_date, booking.return_date);
}
function printSheet(title, borrower, resources, loanDate, returnDate, printWindow = window.open('', '_blank')) { if (!printWindow) return; const resourceList = resources.map((resource) => `<li>${escapeHtml(typeof resource === 'string' ? resource : resource.Titre)}</li>`).join(''); printWindow.document.open(); printWindow.document.write(`<title>${escapeHtml(title)}</title><style>body{font:16px Arial;max-width:680px;margin:50px auto;color:#182c28}h1{font-size:28px;border-bottom:2px solid #18734a;padding-bottom:14px}h2{font-size:18px;margin-top:32px}p{margin:18px 0}strong{display:block;font-size:12px;text-transform:uppercase;color:#18734a;margin-bottom:5px}li{margin:8px 0}.print-action{border:0;background:#18734a;color:#fff;padding:12px 18px;font:bold 14px Arial;cursor:pointer}@media print{body{margin:20mm auto}.print-action{display:none}}</style><button class="print-action" type="button" onclick="window.print()">Imprimer cette fiche</button><h1>${escapeHtml(title)}</h1><p><strong>Nom</strong>${escapeHtml(borrower.name)}</p><p><strong>Prénom</strong>${escapeHtml(borrower.first_name)}</p><p><strong>Mail professionnel</strong>${escapeHtml(borrower.professional_email)}</p><p><strong>École</strong>${escapeHtml(borrower.school)}</p><h2>Ressources empruntées</h2><ul>${resourceList}</ul><p><strong>Date d’emprunt</strong>${formatDate(loanDate)}</p><p><strong>Date de retour</strong>${formatDate(returnDate)}</p>`); printWindow.document.close(); window.focus(); }
function route() {
  const games = location.hash === '#jeux';
  const books = location.hash === '#series';
  const digital = location.hash === '#numerique';
  const eps = location.hash === '#eps';
  const pedagogy = location.hash === '#pedagogie';
  const science = location.hash === '#sciences';
  state.collection = science ? 'science' : pedagogy ? 'pedagogy' : eps ? 'eps' : digital ? 'digital' : books ? 'books' : 'games';
  $('#home-view').hidden = games || books || digital || eps || pedagogy || science;
  $('#games-view').hidden = !games;
  $('#series-view').hidden = !books;
  $('#digital-view').hidden = !digital;
  $('#eps-view').hidden = !eps;
  $('#pedagogy-view').hidden = !pedagogy;
  $('#science-view').hidden = !science;
  if (games && !state.gamesLoaded) loadGames().catch((error) => {
    $('#games-body').innerHTML = `<tr><td colspan="6" class="loading">${escapeHtml(error.message)}</td></tr>`;
  });
  if (books && !state.books.length) loadBooks().catch((error) => {
    $('#series-body').innerHTML = `<tr><td colspan="9" class="loading">${escapeHtml(error.message)}</td></tr>`;
  });
  else if (books) refreshBookData().then(() => {
    if (state.selectedBooks.length) renderSeriesCalendar();
  }).catch((error) => console.error('Actualisation des séries impossible :', error));
  if (digital && !state.equipment.length) loadDigital().catch((error) => {
    $('#digital-body').innerHTML = `<tr><td colspan="6" class="loading">${escapeHtml(error.message)}</td></tr>`;
  });
  else if (digital) refreshDigitalData().then(() => {
    if (state.selectedEquipment.length) renderDigitalCalendar();
  }).catch((error) => console.error('Actualisation du matériel numérique impossible :', error));
  if (eps && !state.epsEquipment.length) loadEPS().catch((error) => {
    $('#eps-body').innerHTML = `<tr><td colspan="4" class="loading">${escapeHtml(error.message)}</td></tr>`;
  });
  else if (eps) refreshEPSData().then(() => {
    if (state.selectedEps.length) renderEPSCalendar();
  }).catch((error) => console.error('Actualisation du matériel EPS impossible :', error));
  if (pedagogy && !state.pedagogyLoaded) loadPedagogy().catch((error) => {
    $('#pedagogy-body').innerHTML = `<tr><td colspan="4" class="loading">${escapeHtml(error.message)}</td></tr>`;
  });
  else if (pedagogy) refreshPedagogyData().then(() => {
    if (state.selectedPedagogy.length) renderPedagogyCalendar();
  }).catch((error) => console.error('Actualisation des livres pédagogiques impossible :', error));
  if (science && !state.scienceEquipment.length) loadScience().catch((error) => {
    $('#science-body').innerHTML = `<tr><td colspan="4" class="loading">${escapeHtml(error.message)}</td></tr>`;
  });
  else if (science) refreshScienceData().then(() => {
    if (state.selectedScience.length) renderScienceCalendar();
  }).catch((error) => console.error('Actualisation du matériel scientifique impossible :', error));
}
$('#science-previous-month').addEventListener('click', () => { state.month.setMonth(state.month.getMonth() - 1); renderScienceCalendar(); });
$('#science-next-month').addEventListener('click', () => { state.month.setMonth(state.month.getMonth() + 1); renderScienceCalendar(); });
$('#pedagogy-previous-month').addEventListener('click', () => { state.month.setMonth(state.month.getMonth() - 1); renderPedagogyCalendar(); });
$('#pedagogy-next-month').addEventListener('click', () => { state.month.setMonth(state.month.getMonth() + 1); renderPedagogyCalendar(); });
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  for (const id of ['pedagogy-loans-modal', 'pedagogy-pending-modal']) {
    const modal = $(`#${id}`);
    if (modal && !modal.hidden) modal.hidden = true;
  }
});
document.addEventListener('keydown', (event) => {
  const modal = $('#science-reservations-modal');
  if (event.key === 'Escape' && modal && !modal.hidden) modal.hidden = true;
});
window.addEventListener('hashchange', route); window.addEventListener('focus', refreshLoansWhenVisible); document.addEventListener('visibilitychange', refreshLoansWhenVisible); setInterval(refreshLoansWhenVisible, 15000); $('#previous-month').addEventListener('click', () => { state.month.setMonth(state.month.getMonth() - 1); renderCalendar(); }); $('#next-month').addEventListener('click', () => { state.month.setMonth(state.month.getMonth() + 1); renderCalendar(); }); $('#series-previous-month').addEventListener('click', () => { state.month.setMonth(state.month.getMonth() - 1); renderSeriesCalendar(); }); $('#series-next-month').addEventListener('click', () => { state.month.setMonth(state.month.getMonth() + 1); renderSeriesCalendar(); }); $('#digital-previous-month').addEventListener('click', () => { state.month.setMonth(state.month.getMonth() - 1); renderDigitalCalendar(); }); $('#digital-next-month').addEventListener('click', () => { state.month.setMonth(state.month.getMonth() + 1); renderDigitalCalendar(); }); $('#eps-previous-month').addEventListener('click', () => { state.month.setMonth(state.month.getMonth() - 1); renderEPSCalendar(); }); $('#eps-next-month').addEventListener('click', () => { state.month.setMonth(state.month.getMonth() + 1); renderEPSCalendar(); }); $('#close-modal').addEventListener('click', closeModal); $('#loan-modal').addEventListener('click', (event) => { if (event.target.id === 'loan-modal') closeModal(); }); $('#loan-form').addEventListener('submit', submitLoan); $('#manager-button').addEventListener('click', openManagerModal); $('#manager-modal').addEventListener('click', (event) => { if (event.target.id === 'manager-modal') closeManagerModal(); }); $('#close-manager-modal').addEventListener('click', closeManagerModal); $('#manager-form').addEventListener('submit', loginManager); $('#manage-modal').addEventListener('click', (event) => { if (event.target.id === 'manage-modal') closeManageModal(); }); $('#close-manage-modal').addEventListener('click', closeManageModal); document.addEventListener('keydown', (event) => { if (event.key === 'Escape') { if (!$('#loan-modal').hidden) closeModal(); if (!$('#manager-modal').hidden) closeManagerModal(); if (!$('#manage-modal').hidden) closeManageModal(); const pendingModal = $('#pending-reservations-modal'); if (pendingModal && !pendingModal.hidden) pendingModal.hidden = true; const digitalLoansModal = $('#digital-loans-modal'); if (digitalLoansModal && !digitalLoansModal.hidden) digitalLoansModal.hidden = true; const epsLoansModal = $('#eps-loans-modal'); if (epsLoansModal && !epsLoansModal.hidden) epsLoansModal.hidden = true; const epsPendingModal = $('#eps-pending-modal'); if (epsPendingModal && !epsPendingModal.hidden) epsPendingModal.hidden = true; } }); route();
