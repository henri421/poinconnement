/**
 * Poinconnement des semelles de poteau — EN 1992-1-1:2004 §6.4.4(2), eq. (6.48)
 * a (6.51), et bielle au nu §6.4.5(3).
 *
 * Contrairement a une dalle, la semelle est verifiee sur TOUS les perimetres
 * de controle situes a une distance a <= 2d du nu du poteau : la reaction du
 * sol a l interieur du perimetre est deduite de l effort (6.48), et la
 * resistance est majoree par 2d/a (6.50). Le perimetre le plus defavorable
 * n est donc pas connu a l avance : on balaie a sur ]0 ; a_max].
 *
 * Poteau rectangulaire c1 x c2 au centre de la semelle B x L ; c1 est
 * parallele a B. Perimetre a la distance a :
 *   u(a) = 2(c1 + c2) + 2 pi a ;  A(a) = c1 c2 + 2a(c1 + c2) + pi a^2 ;
 *   W(a) = c1^2/2 + c1 c2 + 2 c2 a + 4 a^2 + pi a c1 (redonne (6.41) pour a = 2d).
 *
 * Choix de modelisation, a valider :
 * - la deduction prend la pression moyenne V_Ed/(B L) : exact tant que la
 *   semelle est entierement comprimee, le contour etant symetrique ;
 * - (6.51) est ecrite pour une excentricite ; les deux directions sont
 *   sommees, comme (6.43) le fait pour un poteau interieur de dalle.
 *
 * Unites : mm, kN, kN.m, MPa.
 */

import { coefficientHauteur, contrainteMinimale, tauxArmatureLongitudinal } from './resistance-without-links';
import { resistanceMaximale } from './resistance-with-links';
import { coefficientCRdc } from 'beton-ec2';

const N_PAR_KN = 1000;
const NMM_PAR_KNM = 1e6;
const PAS_PAR_DEFAUT = 400;

export interface DonneesPoinconnementSemelle {
  /** Cote du poteau parallele a B (mm). */
  c1: number;
  /** Cote du poteau parallele a L (mm). */
  c2: number;
  /** Dimensions de la semelle (mm). */
  B: number;
  L: number;
  /** Hauteur utile moyenne (mm). */
  d: number;
  /** Effort du poteau (kN). */
  V_Ed: number;
  /** Moment produisant une excentricite selon c1 (B), selon c2 (L) (kN.m). */
  M_Ed1: number;
  M_Ed2: number;
  rho_ly: number;
  rho_lz: number;
  f_ck: number;
  gamma_c?: number;
  alpha_cc?: number;
  /** Nombre de perimetres essayes, a = a_max i / pas (400 par defaut). */
  pas?: number;
}

export interface PerimetreSemelle {
  a: number;
  u: number;
  A: number;
  W1: number;
  W2: number;
  /** Reaction nette du sol a l interieur du perimetre (kN), (6.48). */
  deltaV: number;
  V_red: number;
  v_Ed: number;
  v_Rd: number;
  taux: number;
}

export interface ResultatPoinconnementSemelle {
  a_max: number;
  critique: PerimetreSemelle;
  perimetres: PerimetreSemelle[];
  u0: number;
  v_Ed0: number;
  v_Rd_max: number;
  taux0: number;
  taux: number;
  verdict: 'conforme' | 'non-conforme';
}

function positif(v: number, nom: string, unite: string): void {
  if (!Number.isFinite(v) || v <= 0) throw new Error(`${nom} doit être un nombre strictement positif (${unite}).`);
}

/** Coefficient k du tableau 6.1, interpole lineairement sur c1/c2 (0,45 a 0,80). */
export function coefficientKTableau61(c1: number, c2: number): number {
  positif(c1, 'Le côté c1', 'mm');
  positif(c2, 'Le côté c2', 'mm');
  const r = c1 / c2;
  const pts: [number, number][] = [[0.5, 0.45], [1, 0.6], [2, 0.7], [3, 0.8]];
  if (r <= 0.5) return 0.45;
  if (r >= 3) return 0.8;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    if (r <= x1) return y0 + ((y1 - y0) * (r - x0)) / (x1 - x0);
  }
  return 0.8;
}

/** Module W(a) du perimetre a la distance a, excentricite selon c1 (mm2). Generalise (6.41). */
export function moduleW(c1: number, c2: number, a: number): number {
  return (c1 * c1) / 2 + c1 * c2 + 2 * c2 * a + 4 * a * a + Math.PI * a * c1;
}

/** Verification du poinconnement d une semelle de poteau, §6.4.4(2) et §6.4.5(3). */
export function poinconnementSemelle(d: DonneesPoinconnementSemelle): ResultatPoinconnementSemelle {
  positif(d.c1, 'Le côté c1', 'mm');
  positif(d.c2, 'Le côté c2', 'mm');
  positif(d.d, 'La hauteur utile d', 'mm');
  positif(d.V_Ed, "L'effort V_Ed", 'kN');
  positif(d.f_ck, 'f_ck', 'MPa');
  if (!(Number.isFinite(d.B) && d.B > d.c1)) throw new Error('La largeur B doit dépasser le côté c1 du poteau (mm).');
  if (!(Number.isFinite(d.L) && d.L > d.c2)) throw new Error('La longueur L doit dépasser le côté c2 du poteau (mm).');
  if (!Number.isFinite(d.M_Ed1) || !Number.isFinite(d.M_Ed2)) throw new Error('Les moments M_Ed doivent être finis (kN.m).');
  const pas = d.pas ?? PAS_PAR_DEFAUT;
  if (!(Number.isInteger(pas) && pas >= 1)) throw new Error('Le nombre de pas doit être un entier positif.');
  const gamma_c = d.gamma_c ?? 1.5;

  const V = d.V_Ed * N_PAR_KN;
  const M1 = Math.abs(d.M_Ed1) * NMM_PAR_KNM;
  const M2 = Math.abs(d.M_Ed2) * NMM_PAR_KNM;
  const k1 = coefficientKTableau61(d.c1, d.c2);
  const k2 = coefficientKTableau61(d.c2, d.c1);
  const sigma = V / (d.B * d.L);

  const k = coefficientHauteur(d.d);
  const rho = tauxArmatureLongitudinal(d.rho_ly, d.rho_lz);
  const vRd0 = Math.max(coefficientCRdc(gamma_c) * k * Math.cbrt(100 * rho * d.f_ck), contrainteMinimale(k, d.f_ck));

  const a_max = Math.min(2 * d.d, (d.B - d.c1) / 2, (d.L - d.c2) / 2);
  const perimetres: PerimetreSemelle[] = [];
  for (let i = 1; i <= pas; i++) {
    const a = (a_max * i) / pas;
    const u = 2 * (d.c1 + d.c2) + 2 * Math.PI * a;
    const A = d.c1 * d.c2 + 2 * a * (d.c1 + d.c2) + Math.PI * a * a;
    const W1 = moduleW(d.c1, d.c2, a);
    const W2 = moduleW(d.c2, d.c1, a);
    const deltaV = sigma * A;
    const Vr = V - deltaV;
    const v_Ed = Vr > 0 ? (Vr / (u * d.d)) * (1 + (k1 * M1 * u) / (Vr * W1) + (k2 * M2 * u) / (Vr * W2)) : 0;
    const v_Rd = (vRd0 * 2 * d.d) / a;
    perimetres.push({ a, u, A, W1, W2, deltaV: deltaV / N_PAR_KN, V_red: Vr / N_PAR_KN, v_Ed, v_Rd, taux: v_Ed / v_Rd });
  }
  const critique = perimetres.reduce((m, p) => (p.taux > m.taux ? p : m));

  const u0 = 2 * (d.c1 + d.c2);
  const W0 = moduleW(d.c1, d.c2, 0);
  const W0b = moduleW(d.c2, d.c1, 0);
  const v_Ed0 = (V / (u0 * d.d)) * (1 + (k1 * M1 * u0) / (V * W0) + (k2 * M2 * u0) / (V * W0b));
  const v_Rd_max = resistanceMaximale(d.f_ck, gamma_c, d.alpha_cc ?? 1);
  const taux0 = v_Ed0 / v_Rd_max;
  const taux = Math.max(critique.taux, taux0);
  return { a_max, critique, perimetres, u0, v_Ed0, v_Rd_max, taux0, taux, verdict: taux <= 1 ? 'conforme' : 'non-conforme' };
}
