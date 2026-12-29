const DAY_MS = 24 * 60 * 60 * 1000;

function gristUrl(env, table) {
  const root = new URL(env.GRIST_BASE_URL || 'https://grist.numerique.gouv.fr').origin;
  const tableId = table.replaceAll(' ', '_');
  return `${root}/api/docs/${env.GRIST_DOC_ID}/tables/${tableId}/records`;
}

async function gristRequest(env, table, init = {}) {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${env.GRIST_API_KEY}`);
  if (init.body) headers.set('Content-Type', 'application/json');
  const isRead = !init.method || init.method.toUpperCase() === 'GET';
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(gristUrl(env, table), { ...init, headers });
    if (response.ok) return response.json();

    const detail = await response.text();
    const sandboxClosed = response.status === 400 && detail.includes('PipeFromSandbox is closed');
    if (!isRead || !sandboxClosed || attempt === 2) {
      throw new Error(`Grist ${response.status}: ${detail.slice(0, 300)}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 150 * (attempt + 1)));
  }
  throw new Error('Impossible de lire les données Grist.');
}

function assertConfigured(env) {
  if (!env.GRIST_API_KEY || !env.GRIST_DOC_ID || env.GRIST_ENABLED !== 'true') {
    throw new Error('Grist est mal configuree. Renseignez GRIST_API_KEY, GRIST_DOC_ID et GRIST_ENABLED=true.');
  }
}

function toDate(value) {
  if (typeof value === 'number') {
    const timestamp = Math.abs(value) < 100_000_000_000 ? value * 1000 : value;
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) throw new Error('Date invalide reçue depuis Grist.');
    return date.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

function addDays(value, amount) {
  return new Date(new Date(`${value}T12:00:00`).getTime() + amount * DAY_MS).toISOString().slice(0, 10);
}

function normalizeGame(record) {
  const fields = record.fields || {};
  return {
    id: record.id,
    Titre: fields.Titre ?? '',
    Categorie: fields.Categorie ?? '',
    sous_categorie: fields.sous_categorie ?? '',
    Edition: fields.Edition ?? '',
    Armoire: fields.Armoire ?? '',
  };
}

function normalizeBook(record) {
  const fields = record.fields || {};
  const quantity = Number(fields.Quantite ?? fields['Quantité'] ?? 0);
  return {
    id: record.id,
    Titre: fields.Titre || '',
    Auteur: fields.Auteur ?? '',
    Lieu: fields.Lieu ?? '',
    ...Object.fromEntries(['Cycle_principal', 'C1', 'C2', 'C3', 'Genre_litteraire', 'Categorie_Thematique', 'Mots_cles_pistes']
      .filter((name) => Object.hasOwn(fields, name))
      .map((name) => [name, fields[name]])),
    quantity,
    available_quantity: quantity,
  };
}

function normalizeLoan(record) {
  const fields = record.fields || {};
  const loanDate = toDate(fields.Date_Emprunt ?? fields['Date Emprunt']);
  const actualReturnDate = fields.Retour == null || fields.Retour === '' ? null : toDate(fields.Retour);
  const cancelledDate = fields.Date_Annulation == null || fields.Date_Annulation === '' ? null : toDate(fields.Date_Annulation);
  const plannedEndDate = fields.Date_Fin == null || fields.Date_Fin === '' ? addDays(loanDate, 20) : toDate(fields.Date_Fin);
  const returnDate = cancelledDate || actualReturnDate || plannedEndDate;
  const occupiedUntil = cancelledDate || actualReturnDate ? addDays(returnDate, -1) : returnDate;
  return {
    id: record.id,
    name: fields.Nom || '',
    first_name: fields.Prenom || fields['Prénom'] || '',
    professional_email: fields.Mail_professionnel || fields['Mail professionnel'] || '',
    school: fields.Ecole || '',
    loan_date: loanDate,
    game_id: Number(fields.Jeu),
    return_date: returnDate,
    occupied_until: occupiedUntil,
    cancelled_date: cancelledDate,
  };
}

function normalizeBookLoan(record, inventoryRecords = []) {
  const fields = record.fields || {};
  const referenceId = Number(fields.Titre);
  const referencedBook = inventoryRecords.find((item) => Number(item.id) === referenceId);
  const key = [fields.Titre, fields.Auteur, fields.Lieu].map((value) => String(value ?? '').trim()).join('\u001f');
  const book = referencedBook || inventoryRecords.find((item) => {
    const bookFields = item.fields || {};
    return [bookFields.Titre, bookFields.Auteur, bookFields.Lieu]
      .map((value) => String(value ?? '').trim()).join('\u001f') === key;
  });
  const bookFields = book?.fields || {};
  return {
    ...normalizeLoan(record),
    game_id: null,
    book_id: Number(book?.id),
    quantity: Number(fields.Quantite ?? fields['Quantité'] ?? 1),
    Titre: bookFields.Titre ?? (typeof fields.Titre === 'string' ? fields.Titre : ''),
    Auteur: bookFields.Auteur ?? (typeof fields.Auteur === 'string' ? fields.Auteur : ''),
    Lieu: bookFields.Lieu ?? (typeof fields.Lieu === 'string' ? fields.Lieu : ''),
    is_active: (fields.Retour == null || fields.Retour === '')
      && (fields.Date_Annulation == null || fields.Date_Annulation === ''),
    collection: 'books',
  };
}

export { addDays, assertConfigured, gristRequest, normalizeBook, normalizeBookLoan, normalizeGame, normalizeLoan, toDate };
