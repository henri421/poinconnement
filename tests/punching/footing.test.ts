import { describe, expect, it } from 'vitest';

import { poinconnementSemelle, type DonneesPoinconnementSemelle } from '../../src/punching/footing';

/**
 * Cas S1 : semelle 2000 x 2000, poteau 400 x 400, C25/30, HA12 e = 150 dans les
 * deux directions (d_y = 444, d_z = 432), V_Ed = 1000 kN centre.
 * Valeurs calculees a la main (balayage de a sur ]0 ; 800] au pas de 0,2 mm).
 */
function s1(): DonneesPoinconnementSemelle {
  return {
    c1: 400, c2: 400, B: 2000, L: 2000, d: 438, V_Ed: 1000, M_Ed1: 0, M_Ed2: 0,
    rho_ly: 1507.9644737231008 / (2000 * 444), rho_lz: 1507.9644737231008 / (2000 * 432), f_ck: 25,
  };
}

describe('poinconnementSemelle, EN 1992-1-1 §6.4.4(2)', () => {
  it('borne a par 2d et par le bord de la semelle', () => {
    // 2d = 876 ; (B - c1)/2 = 800 : le bord gouverne.
    expect(poinconnementSemelle(s1()).a_max).toBeCloseTo(800, 6);
  });

  it('perimetre, aire et deduction a a = 400 mm (6.48), (6.49)', () => {
    const r = poinconnementSemelle({ ...s1(), pas: 2 }); // perimetres a = 400 et 800
    const p = r.perimetres[0];
    expect(p.a).toBeCloseTo(400, 6);
    // u = 1600 + 2 pi 400 = 4113,2741 ; A = 160 000 + 640 000 + pi 160 000 = 1 302 654,9
    expect(p.u).toBeCloseTo(4113.2741, 3);
    expect(p.A).toBeCloseTo(1302654.9, 0);
    // sigma = 0,25 MPa : deltaV = 325,664 kN ; V_red = 674,336 kN
    expect(p.deltaV).toBeCloseTo(325.664, 2);
    expect(p.V_red).toBeCloseTo(674.336, 2);
    // v_Ed = 674 336 / (4113,2741 * 438) = 0,37430 MPa
    expect(p.v_Ed).toBeCloseTo(0.3743, 4);
    // v_Rd = max(0,12 k (100 rho f_ck)^(1/3) ; v_min) 2d/a = 0,379618 * 876/400 = 0,831364
    expect(p.v_Rd).toBeCloseTo(0.83136, 4);
  });

  it('perimetre critique et taux, cas centre S1', () => {
    const r = poinconnementSemelle(s1());
    expect(Math.abs(r.critique.a - 338.4)).toBeLessThan(5);
    expect(r.critique.taux).toBeCloseTo(0.4581, 3);
    expect(r.verdict).toBe('conforme');
  });

  it('bielle au nu, §6.4.5(3)', () => {
    const r = poinconnementSemelle(s1());
    expect(r.u0).toBeCloseTo(1600, 6);
    expect(r.v_Ed0).toBeCloseTo(1.42694, 4);
    expect(r.v_Rd_max).toBeCloseTo(3.6, 6);
    expect(r.taux).toBeCloseTo(Math.max(r.critique.taux, r.taux0), 12);
  });

  it('charge excentree (6.51), M_Ed1 = 150 kN.m, k = 0,6', () => {
    const r = poinconnementSemelle({ ...s1(), M_Ed1: 150 });
    // W(a) = c1^2/2 + c1 c2 + 2 c2 a + 4 a^2 + pi a c1
    expect(Math.abs(r.critique.a - 324.4)).toBeLessThan(5);
    expect(r.critique.taux).toBeCloseTo(0.6086, 3);
  });

  it('module de W(a) : redonne (6.41) pour a = 2d', () => {
    // Semelle assez grande pour que a_max = 2d = 876.
    const r = poinconnementSemelle({ ...s1(), B: 4000, L: 4000, pas: 1 });
    const p = r.perimetres[0];
    expect(p.a).toBeCloseTo(876, 6);
    // W1 = 80 000 + 160 000 + 4*400*438 + 16*438^2 + 2 pi 438 400 = 5 111 118,1
    expect(p.W1).toBeCloseTo(5111118.1, 0);
  });

  it('refuse les grandeurs nulles ou negatives', () => {
    expect(() => poinconnementSemelle({ ...s1(), V_Ed: 0 })).toThrow(/V_Ed/);
    expect(() => poinconnementSemelle({ ...s1(), d: 0 })).toThrow(/d/);
    expect(() => poinconnementSemelle({ ...s1(), B: 300 })).toThrow(/B/);
  });
});
