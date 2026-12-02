// GENETRIX · Collecte des réponses au questionnaire stratégique UBIPHARM CI.
// POST : enregistre ou met à jour la réponse d'un participant (aucune clé requise).
// GET ?key=... : renvoie toutes les réponses (clé CLE_GENETRIX requise).
// Variables d'environnement : DATABASE_URL (créée par l'intégration Neon de Vercel), CLE_GENETRIX.
import { neon } from '@neondatabase/serverless';
import { timingSafeEqual } from 'node:crypto';

let sql = null;
let pret = false;
async function schema() {
  if (!sql) sql = neon(process.env.DATABASE_URL || process.env.DATABASE_POSTGRES_URL || process.env.POSTGRES_URL);
  if (pret) return;
  await sql`create table if not exists reponses (
    id text primary key, statut text not null default 'brouillon', fonction text, nom text,
    maj timestamptz not null default now(), progression int, maturite real, ife real, efe real, reponses jsonb not null)`;
  await sql`create table if not exists journal (
    n bigserial primary key, id text not null, fonction text, nom text, recu timestamptz not null default now(), reponses jsonb not null)`;
  pret = true;
}
const num = v => (v === '' || v == null || isNaN(+v)) ? null : +v;
const txt = (v, n) => String(v ?? '').slice(0, n);
function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
}
function cleOk(k) {
  const c = process.env.CLE_GENETRIX || '';
  if (!c || !k) return false;
  const a = Buffer.from(String(k)), b = Buffer.from(c);
  return a.length === b.length && timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    await schema();
    if (req.method === 'POST') {
      let d = req.body;
      if (typeof d === 'string') d = JSON.parse(d);
      if (Buffer.isBuffer(d)) d = JSON.parse(d.toString('utf8'));
      if (!d || !/^[\w-]{6,80}$/.test(String(d.id || '')) || !d.reponses || typeof d.reponses !== 'object')
        return res.status(400).json({ ok: false, error: 'format' });
      const json = JSON.stringify(d.reponses);
      if (json.length > 300000) return res.status(413).json({ ok: false, error: 'taille' });
      const statut = d.statut === 'final' ? 'final' : 'brouillon';
      await sql`insert into reponses (id, statut, fonction, nom, maj, progression, maturite, ife, efe, reponses)
        values (${d.id}, ${statut}, ${txt(d.fonction, 60)}, ${txt(d.nom, 120)}, now(), ${num(d.progression)}, ${num(d.maturite)}, ${num(d.ife)}, ${num(d.efe)}, ${json}::jsonb)
        on conflict (id) do update set
          statut = case when reponses.statut = 'final' then 'final' else excluded.statut end,
          fonction = excluded.fonction, nom = excluded.nom, maj = now(), progression = excluded.progression,
          maturite = excluded.maturite, ife = excluded.ife, efe = excluded.efe, reponses = excluded.reponses`;
      if (statut === 'final')
        await sql`insert into journal (id, fonction, nom, reponses) values (${d.id}, ${txt(d.fonction, 60)}, ${txt(d.nom, 120)}, ${json}::jsonb)`;
      return res.status(200).json({ ok: true });
    }
    if (req.method === 'GET') {
      if (!cleOk(req.query.key)) return res.status(403).json({ ok: false, error: 'clé invalide' });
      const rows = await sql`select statut, fonction, maj, progression, reponses from reponses order by maj desc`;
      return res.status(200).json({ ok: true, n: rows.length,
        synthese: rows.map(r => ({ fonction: r.fonction, statut: r.statut, maj: r.maj, progression: r.progression })),
        reponses: rows.map(r => r.reponses) });
    }
    return res.status(405).json({ ok: false, error: 'méthode' });
  } catch (e) {
    return res.status(500).json({ ok: false, error: 'serveur' });
  }
}
