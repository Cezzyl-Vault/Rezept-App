// Zubereitungsschritte und die Zutaten, die zu einem Schritt gehören.
// Ein Schritt ist entweder ein Text (Zutaten werden automatisch erkannt)
// oder { text, zutaten: [Zutat-ID | { id, menge }] } (von Hand festgelegt, optional mit Teilmengen).
import { normalisiereName } from './zutaten.js';

export const schrittText = (s) => (typeof s === 'string' ? s : (s && s.text) || '');
export const istManuell = (s) => Boolean(s && typeof s === 'object' && Array.isArray(s.zutaten));

// Kurze ID für Zutaten, damit Zuordnungen beim Umsortieren erhalten bleiben
export const zutatId = () => Math.random().toString(36).slice(2, 8);

// Schrittwörter einmal normalisieren (gleiche Regeln wie bei den Zutatennamen)
function woerterVon(text) {
  return new Set(normalisiereName(text.replace(/[,;]/g, ' ')).split(' ').filter((w) => w.length >= 2));
}

// Kommt die Zutat im Schritt vor? "Mehl" ↔ "das Mehl unterrühren", "Zwiebeln" ↔ "die Zwiebel würfeln",
// aber "Tomaten" nicht ↔ "Tomatenmark".
// Das letzte Wort ist im Deutschen meist das Hauptwort ("rote Linsen" → "linse")
function hauptwort(zutat) {
  const namensWoerter = normalisiereName(zutat.name).split(' ').filter((w) => w.length >= 2);
  return namensWoerter[namensWoerter.length - 1] || '';
}

// haeupter: Hauptwörter aller Zutaten. Gehört ein Wort genau zu einer anderen Zutat
// ("Zucker" neben "Puderzucker"), zählt es nicht als Teiltreffer.
function zutatImText(zutat, woerter, haeupter) {
  const haupt = hauptwort(zutat);
  if (!haupt) return false;
  for (const w of woerter) {
    if (w === haupt) return true;
    if (haeupter.has(w)) continue;
    if (haupt.length >= 4 && w.length >= 4 && (w.endsWith(haupt) || haupt.endsWith(w))) return true;
  }
  return false;
}

// Von Hand zugeordnete Zutaten eines Schritts: [{ id, menge }] – menge null = volle Menge.
// Gespeichert wird je Zutat entweder nur die ID oder { id, menge } für eine Teilmenge.
export function zuordnungen(schritt) {
  if (!istManuell(schritt)) return [];
  return schritt.zutaten.map((z) => (typeof z === 'string' ? { id: z, menge: null } : { id: z.id, menge: z.menge ?? null }));
}

// Zutaten (Objekte aus rezept.zutaten) für Schritt i.
// Bei Teilmengen eine Kopie mit der Menge dieses Schritts, damit sie mitskaliert.
export function zutatenFuerSchritt(rezept, i) {
  const schritt = rezept.schritte[i];
  const zutaten = (rezept.zutaten || []).filter((z) => !z.ueberschrift && z.name);
  if (istManuell(schritt)) {
    const nachId = new Map(zuordnungen(schritt).map((z) => [z.id, z.menge]));
    return zutaten
      .filter((z) => z.id && nachId.has(z.id))
      .map((z) => (nachId.get(z.id) != null ? { ...z, menge: nachId.get(z.id), menge_bis: null, teilmenge: true } : z));
  }
  const woerter = woerterVon(schrittText(schritt));
  const haeupter = new Set(zutaten.map(hauptwort));
  return zutaten.filter((z) => zutatImText(z, woerter, haeupter));
}

// Was von einer Zutat noch übrig ist, wenn andere Schritte schon Teile von Hand belegen.
// Liefert { gesamt, belegt, rest } oder null, wenn die Zutat keine Menge hat.
export function restMenge(rezept, zutatId, ohneSchritt) {
  const zutat = rezept.zutaten.find((z) => z.id === zutatId);
  if (!zutat || zutat.menge == null) return null;
  const gesamt = zutat.menge_bis ?? zutat.menge;
  let belegt = 0;
  rezept.schritte.forEach((s, i) => {
    if (i === ohneSchritt) return;
    for (const z of zuordnungen(s)) if (z.id === zutatId) belegt += z.menge ?? gesamt;
  });
  return { gesamt, belegt, rest: Math.max(0, Math.round((gesamt - belegt) * 1000) / 1000) };
}
