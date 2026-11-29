/**
 * Classeur Excel de l'app (fiche 11.3, T6) : le classeur de la page, en
 * francais et en anglais, est concordant, conforme au gabarit, et rien n'y
 * reste en francais quand la page est en anglais.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { classeurDeCalcul, constatsAffichage, definirLangue, ecartsDeConcordance, verifierGabaritXlsx } from 'aedificium-ui';
import { hauteurUtileMoyenne, verifierPoinconnement } from '../../src/index';
import { donneesDepuisModele, modeleParDefaut, type ModeleSaisie } from '../../app/src/form';
import { classeurDuCalcul, fichierExcel } from '../../app/src/excel';
import { schemaDuPoteau } from '../../app/src/view';
import { schemaDesPositions } from '../../app/src/beta-diagram';
import type { EtatExportable } from '../../app/src/sorties';

const INFOS = { titre: 'Punching shear', projet: 'Offices', element: '', date: '2026-11-29' };

function etat(m: ModeleSaisie): EtatExportable {
  const donnees = donneesDepuisModele(m);
  return {
    modele: m,
    donnees,
    resultat: verifierPoinconnement(donnees),
    schema: schemaDuPoteau(donnees.poteau, hauteurUtileMoyenne(donnees.d_y, donnees.d_z)),
    positions: schemaDesPositions(m.position),
  };
}

const base = modeleParDefaut();
const MODELES: ModeleSaisie[] = [
  base,
  { ...base, position: 'rive' },
  { ...base, position: 'angle' },
  { ...base, forme: 'circulaire' },
  { ...base, armatures: false },
  { ...base, V_Ed: 150 },
  { ...base, V_Ed: 3000 },
  { ...base, betaImpose: true, beta: 1.3 },
];

/** Tous les textes que le classeur affiche (titres, libelles, textes, verifications). */
function textesDuClasseur(c: ReturnType<typeof classeurDuCalcul>): string[] {
  return [
    ...c.donnees.flatMap((g) => [g.titre, ...g.lignes.flatMap((l) => [l.grandeur, typeof l.valeur === 'string' ? l.valeur : '', l.source ?? ''])]),
    ...c.calcul.flatMap((g) => [g.titre, ...g.lignes.flatMap((l) => [l.grandeur, l.clause ?? ''])]),
    ...c.verifications.flatMap((v) => [v.nom, v.clause ?? '']),
  ].filter((t) => t !== '');
}

describe('classeur de la page', () => {
  afterEach(() => definirLangue('fr'));

  for (const langue of ['fr', 'en'] as const) {
    it(`concordance et gabarit, en ${langue}`, () => {
      definirLangue(langue);
      for (const m of MODELES) {
        const c = classeurDuCalcul(etat(m), INFOS);
        expect(ecartsDeConcordance(c)).toEqual([]);
        expect(verifierGabaritXlsx(classeurDeCalcul(c))).toEqual([]);
      }
    });
  }

  it('en anglais : aucun titre ni libelle reste en francais, et le classeur est bien traduit', () => {
    definirLangue('fr');
    const fr = classeurDuCalcul(etat(base), INFOS);
    definirLangue('en');
    const en = classeurDuCalcul(etat(base), INFOS);
    expect(en.calcul.map((g) => g.lignes.map((l) => l.nom))).toEqual(fr.calcul.map((g) => g.lignes.map((l) => l.nom)));
    expect(en.donnees.map((g) => g.titre)).not.toEqual(fr.donnees.map((g) => g.titre));
    expect(constatsAffichage(textesDuClasseur(en).join('\n'), { langue: 'en' })).toEqual([]);
    for (const m of MODELES) {
      const c = classeurDuCalcul(etat(m), INFOS);
      expect(constatsAffichage(textesDuClasseur(c).join('\n'), { langue: 'en' })).toEqual([]);
    }
  });

  it('nom de fichier et octets', () => {
    const c = classeurDuCalcul(etat(base), INFOS);
    const f = fichierExcel(c, base.position);
    expect(f.nom).toMatch(/\.xlsx$/);
    expect(f.octets.length).toBeGreaterThan(0);
  });
});
