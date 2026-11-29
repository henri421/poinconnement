/**
 * Classeur Excel a formules (fiche 11.3, T5) : le classeur dit la meme chose
 * que le noyau, sur chaque branche (position et forme du poteau, trois
 * verdicts, avec ou sans armatures, beta impose, contrainte normale), et
 * respecte le gabarit commun.
 */

import { describe, expect, it } from 'vitest';
import { classeurDeCalcul, ecartsDeConcordance, FONCTIONS_XLSX_PERMISES, verifierGabaritXlsx, type CartoucheXlsx } from 'aedificium-ui';
import { classeurPoinconnement, verifierPoinconnement, type DonneesPoinconnement } from '../src/index';

const CARTOUCHE: CartoucheXlsx = {
  titre: 'Poinçonnement',
  projet: 'Essai',
  element: 'Poteau P1',
  outil: 'poinconnement',
  version: '0.3.0 (test)',
  norme: 'EN 1992-1-1:2004, §6.4',
  date: '2026-11-21',
};

function donnees(o: Partial<DonneesPoinconnement> = {}): DonneesPoinconnement {
  return {
    poteau: { forme: 'rectangulaire', c1: 400, c2: 400, position: 'interieur' },
    d_y: 200, d_z: 190, f_ck: 30, rho_ly: 0.008, rho_lz: 0.006,
    action: { V_Ed: 700 },
    gamma_c: 1.5, alpha_cc: 1, k_vRd_max: 0.4,
    armatures: { s_r: 150, f_ywd: 435, alpha: Math.PI / 2 },
    ...o,
  };
}

const CAS: Array<[string, DonneesPoinconnement, string]> = [
  ['interieur rectangulaire, armatures necessaires', donnees(), 'armatures-necessaires'],
  ['interieur sans armatures envisagees', donnees({ armatures: undefined }), 'armatures-necessaires'],
  ['interieur, aucune armature requise', donnees({ action: { V_Ed: 150 } }), 'aucune-armature-requise'],
  ['interieur, dalle trop mince (non conforme)', donnees({ action: { V_Ed: 3000 } }), 'dalle-trop-mince'],
  ['interieur circulaire', donnees({ poteau: { forme: 'circulaire', D: 450, position: 'interieur' } }), 'armatures-necessaires'],
  ['rive rectangulaire', donnees({ poteau: { forme: 'rectangulaire', c1: 400, c2: 400, position: 'rive' }, action: { V_Ed: 350 } }), 'armatures-necessaires'],
  ['rive etroite : u0 plafonne par c2 + 3d', donnees({ poteau: { forme: 'rectangulaire', c1: 800, c2: 200, position: 'rive' }, action: { V_Ed: 350 } }), 'armatures-necessaires'],
  ['rive allongee : u0 plafonne par c2 + 2 c1', donnees({ poteau: { forme: 'rectangulaire', c1: 100, c2: 800, position: 'rive' }, action: { V_Ed: 300 } }), 'armatures-necessaires'],
  ['angle rectangulaire', donnees({ poteau: { forme: 'rectangulaire', c1: 400, c2: 400, position: 'angle' }, action: { V_Ed: 180 } }), 'armatures-necessaires'],
  ['angle : u0 plafonne par c1 + c2', donnees({ poteau: { forme: 'rectangulaire', c1: 150, c2: 200, position: 'angle' }, action: { V_Ed: 120 } }), 'armatures-necessaires'],
  ['beta impose, armatures inclinees a 60 degres, beton C50', donnees({ action: { V_Ed: 900, beta: 1.3 }, f_ck: 50, armatures: { s_r: 120, f_ywd: 400, alpha: Math.PI / 3 } }), 'armatures-necessaires'],
  ['dalle mince : f_ywd,ef plafonne par l ancrage', donnees({ d_y: 100, d_z: 90, action: { V_Ed: 250 }, armatures: { s_r: 60, f_ywd: 435 } }), 'armatures-necessaires'],
  ['dalle epaisse : k plafonne a 2 et rho_l a 0,02', donnees({ d_y: 150, d_z: 150, rho_ly: 0.03, rho_lz: 0.025, action: { V_Ed: 500 } }), 'armatures-necessaires'],
  ['dalle epaisse : plancher v_min, contrainte normale de compression', donnees({ d_y: 800, d_z: 790, rho_ly: 0.001, rho_lz: 0.001, action: { V_Ed: 1500 }, sigma_cy: 1, sigma_cz: 2 }), 'aucune-armature-requise'],
];

describe('concordance du classeur avec le noyau', () => {
  for (const [nom, d, verdict] of CAS) {
    it(nom, () => {
      const r = verifierPoinconnement(d);
      expect(r.verdict).toBe(verdict);
      const c = classeurPoinconnement(d, r, CARTOUCHE);
      expect(ecartsDeConcordance(c)).toEqual([]);
      expect(c.verifications[0].valeurSollicitation).toBe(r.v_Ed_u0);
      expect(c.verifications[0].valeurResistance).toBe(r.v_Rd_max);
      expect(c.verifications[1].valeurSollicitation).toBe(r.v_Ed_u1);
      expect(c.verifications[1].valeurResistance).toBe(r.v_Rd_c);
      expect(verifierGabaritXlsx(classeurDeCalcul(c))).toEqual([]);
    });
  }
});

describe('contenu', () => {
  const lignes = (c: ReturnType<typeof classeurPoinconnement>) => c.calcul.flatMap((g) => g.lignes);
  it('armatures necessaires : A_sw et u_out,ef figurent, apres la resistance', () => {
    const d = donnees();
    const c = classeurPoinconnement(d, verifierPoinconnement(d), CARTOUCHE);
    const noms = lignes(c).map((l) => l.nom);
    expect(noms).toEqual(['d', 'v_u0', 'v_u1', 'v_Ed_u0', 'v_Ed_u1', 'k', 'rho_l', 'C_Rd_c', 'v_min', 'v_Rd_c', 'nu', 'f_cd', 'v_Rd_max', 'f_ywd_ef', 'A_sw', 'u_out_ef']);
    expect(c.verifications.map((v) => v.sollicitation)).toEqual(['v_Ed_u0', 'v_Ed_u1']);
  });
  it('sans armatures envisagees : u_out,ef seul', () => {
    const d = donnees({ armatures: undefined });
    const noms = lignes(classeurPoinconnement(d, verifierPoinconnement(d), CARTOUCHE)).map((l) => l.nom);
    expect(noms).toContain('u_out_ef');
    expect(noms).not.toContain('A_sw');
  });
  it('aucune armature requise ou dalle trop mince : ni A_sw ni u_out,ef', () => {
    for (const V_Ed of [150, 3000]) {
      const d = donnees({ action: { V_Ed } });
      const noms = lignes(classeurPoinconnement(d, verifierPoinconnement(d), CARTOUCHE)).map((l) => l.nom);
      expect(noms).not.toContain('A_sw');
      expect(noms).not.toContain('u_out_ef');
    }
  });
  it('noms sans doublon (Excel ignore la casse), aucun ne ressemble a une cellule', () => {
    for (const [, d] of CAS) {
      const c = classeurPoinconnement(d, verifierPoinconnement(d), CARTOUCHE);
      const noms = [...c.donnees, ...c.calcul].flatMap((g) => g.lignes.map((l) => ('nom' in l ? l.nom : undefined))).filter((n): n is string => n !== undefined);
      expect(new Set(noms.map((n) => n.toLowerCase())).size).toBe(noms.length);
      for (const n of noms) {
        expect(n).toMatch(/^[A-Za-z_][A-Za-z0-9_]*$/);
        expect(n).not.toMatch(/^[A-Za-z]{1,3}[0-9]+$/);
        expect(n).not.toMatch(/^[CcRr]$/);
      }
    }
  });
  it('formules : seulement les fonctions permises', () => {
    const d = donnees();
    const c = classeurPoinconnement(d, verifierPoinconnement(d), CARTOUCHE);
    const fonctions = lignes(c).flatMap((l) => [...(l.formule ?? '').matchAll(/([A-Z]+)\(/g)].map((m) => m[1]));
    for (const f of fonctions) expect(FONCTIONS_XLSX_PERMISES).toContain(f);
  });
  it('poteau circulaire de rive : hors du domaine, pas de classeur', () => {
    const d = donnees({ poteau: { forme: 'circulaire', D: 450, position: 'rive' } });
    expect(() => verifierPoinconnement(d)).toThrow();
    expect(() => classeurPoinconnement(d, verifierPoinconnement(donnees()), CARTOUCHE)).toThrow();
  });
});
