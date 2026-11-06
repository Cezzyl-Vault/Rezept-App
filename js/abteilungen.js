// Sortiert Einkaufs-Einträge nach dem Weg durch den Supermarkt:
// Obst/Gemüse → Konserven → Nudeln/Reis/Trockenwaren → Backwaren → Kühltheke → Gefrorenes → Getränke → Sonstiges.
// Die Abteilungen werden nicht angezeigt, sie bestimmen nur die Reihenfolge.
import { normalisiereName } from './zutaten.js';

const ABTEILUNGEN = [
  // Obst und Gemüse, frische Kräuter
  `apfel birne banane zitrone limette orange mandarine clementine grapefruit beere erdbeere himbeere heidelbeere blaubeere
   johannisbeere brombeere kirsche traube weintraube kiwi mango ananas melone pfirsich nektarine aprikose pflaume zwetschge
   feige granatapfel avocado tomate kirschtomate gurke salatgurke paprika zwiebel frühlingszwiebel lauchzwiebel schalotte
   knoblauch kartoffel süßkartoffel möhre karotte lauch porree sellerie staudensellerie zucchini aubergine kürbis brokkoli
   blumenkohl kohl weißkohl rotkohl wirsing rosenkohl grünkohl kohlrabi spinat blattspinat mangold salat eisbergsalat feldsalat
   rucola radicchio chicorée champignon pilz pfifferling ingwer radieschen rettich rote-bete fenchel spargel pastinake
   petersilie schnittlauch basilikum dill koriander minze rosmarin thymian salbei suppengrün obst gemüse chili peperoni`,
  // Konserven und Gläser
  `dose konserve tomatenmark passata passierte-tomaten stückige-tomaten pizzatomaten kokosmilch kichererbse kidneybohne
   bohne weiße-bohnen mais thunfisch sardine olive kapern gewürzgurke essiggurke cornichon apfelmus sauerkraut rotkohl-glas
   pesto senf ketchup mayonnaise remoulade tomatensoße tomatensauce`,
  // Nudeln, Reis und Trockenwaren (Backzutaten, Gewürze, Öl, Brühe)
  `nudel spaghetti penne fusilli farfalle tagliatelle makkaroni lasagneplatte lasagne spätzle gnocchi reis basmatireis
   risottoreis milchreis couscous bulgur quinoa linse rote-linsen haferflocke müsli cornflakes mehl weizenmehl dinkelmehl
   speisestärke stärke zucker puderzucker rohrzucker vanillezucker backpulver natron trockenhefe salz pfeffer gewürz
   paprikapulver currypulver curry zimt kreuzkümmel muskat oregano kurkuma pulver öl olivenöl sonnenblumenöl rapsöl essig
   balsamico brühe gemüsebrühe hühnerbrühe brühwürfel fond sojasauce sojasoße honig marmelade konfitüre nutella erdnussbutter
   nuss nüsse haselnuss walnuss mandel cashew erdnuss pinienkerne sesam rosine schokolade kuvertüre kakao paniermehl
   semmelbrösel chips cracker kekse`,
  // Backwaren
  `brot vollkornbrot toastbrot toast brötchen semmel baguette ciabatta croissant brezel laugenbrezel tortilla wrap fladenbrot
   knäckebrot zwieback pita burgerbrötchen`,
  // Kühltheke
  `milch vollmilch buttermilch sahne schlagsahne saure-sahne schmand crème-fraîche creme-fraiche quark magerquark joghurt
   naturjoghurt skyr butter margarine käse frischkäse parmesan mozzarella feta gouda emmentaler hirtenkäse ricotta mascarpone
   ei eier schinken kochschinken speck bacon wurst würstchen salami hackfleisch hack rinderhack fleisch hähnchen hähnchenbrust
   hühnchen pute putenbrust rind rindfleisch schwein schweinefleisch schnitzel lachs fisch garnele tofu hefe frische-hefe
   blätterteig pizzateig hefeteig mürbeteig gnocchi-frisch pudding`,
  // Gefrorenes
  `tiefkühl eis eiscreme eiswürfel erbse tk-erbsen pommes fischstäbchen tiefkühlpizza rahmspinat beerenmischung kroketten`,
  // Getränke
  `wasser mineralwasser sprudel saft apfelsaft orangensaft schorle limonade limo cola wein rotwein weißwein bier sekt
   kaffee espresso tee`,
];

const SONSTIGES = ABTEILUNGEN.length;

// Wörter und Wortgruppen einmal in dieselbe Form bringen wie die Einträge (Kleinbuchstaben, ohne Umlaute, ohne Endungen)
const STAEMME = [];
const GRUPPEN = [];
ABTEILUNGEN.forEach((liste, rang) => {
  for (const eintrag of liste.split(/\s+/).filter(Boolean)) {
    const norm = normalisiereName(eintrag.replace(/-/g, ' '));
    if (!norm) continue;
    if (norm.includes(' ')) GRUPPEN.push({ norm, rang });
    else STAEMME.push({ norm, rang });
  }
});

// Schlüssel, unter dem die Position eines Produkts gemerkt wird ("2 Bananen" und "Banane" → "banan")
export const produktSchluessel = (name) => normalisiereName(name) || String(name).trim().toLowerCase();

// Sortiert offene Einträge: gemerkte Positionen (gelernt: Map Schlüssel → Position) zuerst,
// sonst nach Abteilung und Hinzufüge-Reihenfolge. Jede Abteilung belegt den Bereich rang·1000 … rang·1000+999,
// gemerkte Positionen liegen auf derselben Skala. Liefert [{ eintrag, wert }] in Anzeige-Reihenfolge.
export function sortiereEinkauf(eintraege, gelernt) {
  const ungelernt = new Map(); // Abteilung → Einträge ohne gemerkte Position
  const ergebnis = [];
  for (const e of eintraege) {
    const pos = gelernt.get(produktSchluessel(e.name));
    if (pos != null) ergebnis.push({ eintrag: e, wert: pos });
    else {
      const rang = abteilungRang(e.name, e.einheit);
      if (!ungelernt.has(rang)) ungelernt.set(rang, []);
      ungelernt.get(rang).push(e);
    }
  }
  for (const [rang, liste] of ungelernt) {
    liste.sort((a, b) => (a.sortierung || 0) - (b.sortierung || 0));
    // Innerhalb der Abteilung gleichmäßig verteilt, damit jeder Eintrag einen eigenen Wert hat
    liste.forEach((e, i) => ergebnis.push({ eintrag: e, wert: rang * 1000 + 500 + i }));
  }
  return ergebnis.sort((a, b) => a.wert - b.wert || (a.eintrag.sortierung || 0) - (b.eintrag.sortierung || 0));
}

// Neue Position für einen Eintrag, der zwischen vorher und nachher (Werte oder undefined) abgelegt wurde
export function positionZwischen(vorher, nachher) {
  if (vorher == null && nachher == null) return 500;
  if (vorher == null) return nachher - 10;
  if (nachher == null) return vorher + 10;
  return (vorher + nachher) / 2;
}

export function abteilungRang(name, einheit = '') {
  const roh = String(name).toLowerCase();
  if (/\btk\b|tiefkühl|tiefgekühlt|gefroren/.test(roh)) return 5;
  if (/^(dose|glas)$/i.test(einheit)) return 1;

  const norm = normalisiereName(name);
  if (!norm) return SONSTIGES;

  // Wortgruppen wie "passierte Tomaten" zuerst – die längste gewinnt
  let bester = null;
  for (const g of GRUPPEN) if (norm.includes(g.norm) && (!bester || g.norm.length > bester.laenge)) bester = { rang: g.rang, laenge: g.norm.length + 100 };
  if (bester) return bester.rang;

  // Sonst entscheidet das Wortende: "Weizenmehl" → Mehl, "Zitronensaft" → Saft. Längerer Treffer gewinnt,
  // bei Gleichstand das letzte Wort (im Deutschen meist das Hauptwort).
  const woerter = norm.split(' ');
  woerter.forEach((w, i) => {
    for (const s of STAEMME) {
      const passt = w === s.norm || (s.norm.length >= 3 && w.length > s.norm.length && w.endsWith(s.norm));
      if (!passt) continue;
      const wertung = s.norm.length + i / 10;
      if (!bester || wertung > bester.wertung) bester = { rang: s.rang, wertung };
    }
  });
  return bester ? bester.rang : SONSTIGES;
}
