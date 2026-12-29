import { assertConfigured, gristRequest, normalizeBook } from '../_grist.js';
import { booksTable, loadBookStock } from '../_books.js';
import { isManager, unauthorized } from '../_manager.js';

const choiceFields = ['Cycle_principal', 'C1', 'C2', 'C3', 'Genre_litteraire', 'Categorie_Thematique'];
const editableFields = [...choiceFields, 'Mots_cles_pistes'];
const isChoice = (value) => ['string', 'number', 'boolean'].includes(typeof value) && value !== '';
const sameValue = (first, second) => JSON.stringify(first) === JSON.stringify(second);

export async function onRequestGet({ env }) {
  try {
    assertConfigured(env);
    const { inventory, totals, available } = await loadBookStock(env);
    return Response.json((inventory.records || []).map((record) => ({
      ...normalizeBook(record),
      quantity: totals.get(Number(record.id)) ?? 0,
      available_quantity: record.fields?.Reste == null
        ? available.get(Number(record.id)) ?? 0
        : Math.max(0, Number(record.fields.Reste)),
    })));
  } catch (error) {
    return Response.json({ detail: error.message }, { status: 503 });
  }
}

export async function onRequestPatch({ request, env }) {
  if (!await isManager(request, env)) return unauthorized();
  try {
    assertConfigured(env);
    const input = await request.json();
    if (!input || !Number.isSafeInteger(input.id) || input.id < 1
      || !input.fields || typeof input.fields !== 'object' || Array.isArray(input.fields)
      || !input.original || typeof input.original !== 'object' || Array.isArray(input.original)) {
      return Response.json({ detail: 'Données de modification invalides.' }, { status: 422 });
    }
    const names = Object.keys(input.fields);
    if (!names.length || names.some((name) => !editableFields.includes(name) || !Object.hasOwn(input.original, name))) {
      return Response.json({ detail: 'Colonnes de modification invalides.' }, { status: 422 });
    }
    const inventory = await gristRequest(env, booksTable(env));
    const records = inventory.records || [];
    const record = records.find((item) => item.id === input.id);
    if (!record) return Response.json({ detail: 'Série introuvable.' }, { status: 404 });
    const current = record.fields || {};
    for (const name of names) {
      if (!Object.hasOwn(current, name)) {
        return Response.json({ detail: `Colonne Grist introuvable : ${name}.` }, { status: 422 });
      }
      if (!sameValue(current[name], input.original[name])) {
        return Response.json({ detail: `La colonne ${name} a été modifiée depuis l’ouverture de la fiche. Rechargez la page.` }, { status: 409 });
      }
      if (name === 'Mots_cles_pistes') {
        if (typeof input.fields[name] !== 'string' || (current[name] != null && typeof current[name] !== 'string')) {
          return Response.json({ detail: `Type incompatible pour ${name}.` }, { status: 422 });
        }
      } else if (!isChoice(input.fields[name]) || !records.some((item) => sameValue(item.fields?.[name], input.fields[name]))) {
        return Response.json({ detail: `Valeur inexistante dans le catalogue pour ${name}.` }, { status: 422 });
      } else if (current[name] != null && current[name] !== '' && !isChoice(current[name])) {
        return Response.json({ detail: `Type incompatible pour ${name}.` }, { status: 422 });
      }
    }
    await gristRequest(env, booksTable(env), {
      method: 'PATCH',
      body: JSON.stringify({ records: [{ id: input.id, fields: input.fields }] }),
    });
    return Response.json({ updated: true });
  } catch (error) {
    return Response.json({ detail: error.message }, { status: 503 });
  }
}