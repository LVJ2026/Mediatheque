import { assertConfigured, gristRequest } from '../_grist.js';
import { normalizeScienceEquipment, scienceInventoryTable } from '../_science.js';
import { isManager, unauthorized } from '../_manager.js';

const editableFields = ['Domaine', 'Sous_categorie'];

export async function onRequestGet({ env }) {
  try {
    assertConfigured(env);
    const inventory = await gristRequest(env, scienceInventoryTable(env));
    return Response.json((inventory.records || []).map(normalizeScienceEquipment));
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
    const inventory = await gristRequest(env, scienceInventoryTable(env));
    const records = inventory.records || [];
    const record = records.find((item) => Number(item.id) === input.id);
    if (!record) return Response.json({ detail: 'Matériel introuvable.' }, { status: 404 });
    const current = record.fields || {};
    for (const name of names) {
      if (!Object.hasOwn(current, name)) {
        return Response.json({ detail: `Colonne Grist introuvable : ${name}.` }, { status: 422 });
      }
      if (current[name] !== input.original[name]) {
        return Response.json({ detail: `La colonne ${name} a été modifiée depuis le chargement. Rechargez la page.` }, { status: 409 });
      }
      if (current[name] != null && typeof current[name] !== 'string') {
        return Response.json({ detail: `Type incompatible pour ${name}.` }, { status: 422 });
      }
      if (typeof input.fields[name] !== 'string' || input.fields[name] === ''
        || !records.some((item) => item.fields?.[name] === input.fields[name])) {
        return Response.json({ detail: `Valeur inexistante dans le catalogue pour ${name}.` }, { status: 422 });
      }
    }
    await gristRequest(env, scienceInventoryTable(env), {
      method: 'PATCH',
      body: JSON.stringify({ records: [{ id: input.id, fields: input.fields }] }),
    });
    return Response.json({ updated: true });
  } catch (error) {
    return Response.json({ detail: error.message }, { status: 503 });
  }
}
