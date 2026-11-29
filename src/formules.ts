/**
 * Description du calcul pour le classeur Excel commun (fiche 11.3, T5) :
 * les saisies, les formules en syntaxe Excel avec noms definis, et les
 * valeurs du noyau a mettre en cache. La mise en page est celle
 * d'aedificium-ui (`classeurDeCalcul`) ; ce module ne fournit que des donnees.
 *
 * Le classeur represente le cas calcule : la forme et la position du poteau y
 * sont des hypotheses figees (donnees de texte) qui choisissent les formules
 * des perimetres u0 et u1 ; tous les nombres restent modifiables dans Excel.
 * Un poteau circulaire de rive ou d'angle est hors du domaine du noyau (u0 non
 * donne par le §6.4.5(3)) : il n'a pas de classeur.
 *
 * Import de TYPES seulement d'aedificium-ui ; les coefficients communs
 * (C_Rd,c, nu) viennent de beton-ec2, comme dans le noyau. Unites : kN, mm, MPa.
 */

import { coefficientCRdc, nu1 } from 'beton-ec2';
import type { CartoucheXlsx, ClasseurCalcul, GroupeXlsx, LigneCalculXlsx, LigneDonneeXlsx, VerificationXlsx } from 'aedificium-ui';
import { limiteElastiqueEfficace } from './punching/resistance-with-links';
import { coefficientHauteur, contrainteMinimale, tauxArmatureLongitudinal } from './punching/resistance-without-links';
import type { DonneesPoinconnement, ResultatPoinconnement } from './punching/verify-punching';

/** Plus petit nombre de decimales (0 a 3) qui ecrit la valeur sans la deformer. */
function decimalesDe(v: number): number {
  for (let d = 0; d < 3; d++) if (Math.abs(Number(v.toFixed(d)) - v) < 1e-9) return d;
  return 3;
}

const donnee = (grandeur: string, symbole: string, nom: string, valeur: number, unite: string, decimales?: number): LigneDonneeXlsx => ({
  grandeur, symbole, nom, valeur, unite, decimales: decimales ?? decimalesDe(valeur),
});
const texte = (grandeur: string, valeur: string): LigneDonneeXlsx => ({ grandeur, symbole: '', valeur, unite: '' });
const ligne = (grandeur: string, symbole: string, nom: string, formule: string, valeur: number, unite: string, clause?: string, decimales?: number): LigneCalculXlsx => ({
  grandeur, symbole, nom, formule, valeur, unite, clause, decimales,
});

/**
 * Le classeur du calcul : donnees, calcul et verifications. Les lignes des
 * armatures de poinconnement ne figurent que si le noyau les a calculees.
 */
export function classeurPoinconnement(d: DonneesPoinconnement, r: ResultatPoinconnement, cartouche: CartoucheXlsx): ClasseurCalcul {
  const p = d.poteau;
  const rectangulaire = p.forme === 'rectangulaire';
  if (!rectangulaire && p.position !== 'interieur') {
    throw new Error('Classeur : poteau circulaire de rive ou d’angle hors du domaine de l’outil.');
  }
  const gammaC = d.gamma_c ?? 1.5;
  const alphaCc = d.alpha_cc ?? 1;
  const kVRdMax = d.k_vRd_max ?? 0.4;
  const sigmaCp = ((d.sigma_cy ?? 0) + (d.sigma_cz ?? 0)) / 2;
  const arm = d.armatures;

  const geometrie: LigneDonneeXlsx[] = [
    donnee('Hauteur utile, direction y', 'd_y', 'd_y', d.d_y, 'mm'),
    donnee('Hauteur utile, direction z', 'd_z', 'd_z', d.d_z, 'mm'),
    texte('Forme du poteau', rectangulaire ? 'rectangulaire' : 'circulaire'),
    ...(rectangulaire
      ? [
          donnee('Côté perpendiculaire au bord libre', 'c_1', 'v_c1', p.c1 as number, 'mm'),
          donnee('Côté parallèle au bord libre', 'c_2', 'v_c2', p.c2 as number, 'mm'),
        ]
      : [donnee('Diamètre du poteau', 'D', 'D_c', p.D as number, 'mm')]),
    texte('Position dans la dalle', p.position === 'interieur' ? 'intérieur' : p.position === 'rive' ? 'de rive' : 'd’angle'),
    ...(arm
      ? [
          donnee('Espacement radial des cours', 's_r', 's_r', arm.s_r, 'mm'),
          donnee('Angle avec le plan de la dalle', 'α', 'alpha', ((arm.alpha ?? Math.PI / 2) * 180) / Math.PI, '°'),
        ]
      : []),
  ];
  const materiaux: LigneDonneeXlsx[] = [
    donnee('Résistance caractéristique du béton', 'f_ck', 'f_ck', d.f_ck, 'MPa'),
    donnee('Coefficient partiel du béton', 'γ_c', 'gamma_c', gammaC, '-'),
    donnee('Coefficient des effets à long terme', 'α_cc', 'alpha_cc', alphaCc, '-'),
    donnee('Coefficient k de la résistance à l’écrasement', 'k', 'k_vRd_max', kVRdMax, '-'),
    donnee('Taux d’armature longitudinale, direction y', 'ρ_ly', 'rho_ly', d.rho_ly, '-', 5),
    donnee('Taux d’armature longitudinale, direction z', 'ρ_lz', 'rho_lz', d.rho_lz, '-', 5),
    ...(arm ? [donnee('Limite élastique de calcul des armatures de poinçonnement', 'f_ywd', 'f_ywd', arm.f_ywd, 'MPa')] : []),
  ];
  const hypotheses: LigneDonneeXlsx[] = [
    donnee('Coefficient d’excentrement', 'β', 'beta', r.beta, '-', Math.max(2, decimalesDe(r.beta))),
    ...(sigmaCp !== 0 ? [donnee('Contrainte normale moyenne du béton (compression +)', 'σ_cp', 'sigma_cp', sigmaCp, 'MPa', 3)] : []),
  ];
  const donnees: GroupeXlsx<LigneDonneeXlsx>[] = [
    { titre: 'Géométrie', lignes: geometrie },
    { titre: 'Matériaux', lignes: materiaux },
    { titre: 'Hypothèses', lignes: hypotheses },
    { titre: 'Cas de charges', lignes: [donnee('Effort de poinçonnement', 'V_Ed', 'V_Ed', d.action.V_Ed, 'kN')] },
  ];

  // Perimetres : la formule de la forme et de la position du poteau.
  let formuleU0: string;
  let formuleU1: string;
  if (!rectangulaire) {
    formuleU0 = 'PI()*D_c';
    formuleU1 = 'PI()*(D_c+4*d)';
  } else if (p.position === 'interieur') {
    formuleU0 = '2*(v_c1+v_c2)';
    formuleU1 = '2*(v_c1+v_c2)+4*PI()*d';
  } else if (p.position === 'rive') {
    formuleU0 = 'MIN(v_c2+3*d,v_c2+2*v_c1)';
    formuleU1 = 'v_c2+2*v_c1+2*PI()*d';
  } else {
    formuleU0 = 'MIN(3*d,v_c1+v_c2)';
    formuleU1 = 'v_c1+v_c2+PI()*d';
  }

  const k = coefficientHauteur(r.d);
  const rhoL = tauxArmatureLongitudinal(d.rho_ly, d.rho_lz);
  const nu = nu1(d.f_ck);
  const fcd = (alphaCc * d.f_ck) / gammaC;
  const normal = sigmaCp !== 0 ? '+0.1*sigma_cp' : '';

  const resistance: LigneCalculXlsx[] = [
    ligne('Coefficient de hauteur', 'k', 'k', 'MIN(2,1+SQRT(200/d))', k, '-', '6.4.4(1)'),
    ligne('Taux d’armature longitudinale de référence', 'ρ_l', 'rho_l', 'MIN(0.02,SQRT(rho_ly*rho_lz))', rhoL, '-', '6.4.4(1)', 5),
    ligne('Coefficient de résistance au cisaillement du béton', 'C_Rd,c', 'C_Rd_c', '0.18/gamma_c', coefficientCRdc(gammaC), '-', '6.4.4(1)'),
    ligne('Plancher de résistance', 'v_min', 'v_min', '0.035*POWER(k,1.5)*SQRT(f_ck)', contrainteMinimale(k, d.f_ck), 'MPa', '(6.3N)'),
    ligne('Résistance sans armatures', 'v_Rd,c', 'v_Rd_c', `MAX(C_Rd_c*k*POWER(100*rho_l*f_ck,1/3),v_min)${normal}`, r.v_Rd_c, 'MPa', '(6.47)'),
    ligne('Coefficient de réduction', 'ν', 'nu', '0.6*(1-f_ck/250)', nu, '-', '(6.6N)'),
    ligne('Résistance de calcul en compression', 'f_cd', 'f_cd', 'alpha_cc*f_ck/gamma_c', fcd, 'MPa', '(3.15)'),
    ligne('Écrasement admissible au nu du poteau', 'v_Rd,max', 'v_Rd_max', 'k_vRd_max*nu*f_cd', r.v_Rd_max, 'MPa', '6.4.5(3)'),
  ];
  const armatures: LigneCalculXlsx[] = [];
  if (arm && r.A_sw_requis !== undefined) {
    armatures.push(
      ligne('Limite élastique efficace', 'f_ywd,ef', 'f_ywd_ef', 'MIN(250+0.25*d,f_ywd)', limiteElastiqueEfficace(r.d, arm.f_ywd), 'MPa', '(6.52)'),
      ligne('Aire d’armatures par cours', 'A_sw', 'A_sw', '(v_Ed_u1-0.75*v_Rd_c)*v_u1*s_r/(1.5*f_ywd_ef*SIN(RADIANS(alpha)))', r.A_sw_requis, 'mm²', '(6.52)'),
    );
  }
  if (r.u_out_ef !== undefined) {
    armatures.push(ligne('Périmètre au-delà duquel les armatures sont inutiles', 'u_out,ef', 'u_out_ef', 'beta*V_Ed*1000/(v_Rd_c*d)', r.u_out_ef, 'mm', '(6.54)', 0));
  }

  const calcul: GroupeXlsx<LigneCalculXlsx>[] = [
    {
      titre: 'Périmètres',
      lignes: [
        ligne('Hauteur utile moyenne', 'd', 'd', '(d_y+d_z)/2', r.d, 'mm', '6.4.4(1)', 1),
        ligne('Périmètre au nu du poteau', 'u0', 'v_u0', formuleU0, r.u0, 'mm', '6.4.5(3)', 0),
        ligne('Périmètre de contrôle de base, à 2d', 'u1', 'v_u1', formuleU1, r.u1, 'mm', '6.4.2', 0),
      ],
    },
    {
      titre: 'Contraintes sollicitantes',
      lignes: [
        ligne('Contrainte sollicitante au nu', 'v_Ed(u0)', 'v_Ed_u0', 'beta*V_Ed*1000/(v_u0*d)', r.v_Ed_u0, 'MPa', '(6.38)'),
        ligne('Contrainte sollicitante sur u1', 'v_Ed(u1)', 'v_Ed_u1', 'beta*V_Ed*1000/(v_u1*d)', r.v_Ed_u1, 'MPa', '(6.38)'),
      ],
    },
    { titre: 'Résistance', lignes: resistance },
    ...(armatures.length > 0 ? [{ titre: 'Armatures de poinçonnement', lignes: armatures }] : []),
  ];

  const verifications: VerificationXlsx[] = [
    {
      nom: 'Écrasement du béton au nu du poteau',
      sollicitation: 'v_Ed_u0',
      resistance: 'v_Rd_max',
      unite: 'MPa',
      valeurSollicitation: r.v_Ed_u0,
      valeurResistance: r.v_Rd_max,
      clause: '6.4.5(3)',
    },
    {
      nom: 'Résistance sans armatures de poinçonnement',
      sollicitation: 'v_Ed_u1',
      resistance: 'v_Rd_c',
      unite: 'MPa',
      valeurSollicitation: r.v_Ed_u1,
      valeurResistance: r.v_Rd_c,
      clause: '6.4.4, (6.47)',
    },
  ];
  return { cartouche, donnees, calcul, verifications };
}
