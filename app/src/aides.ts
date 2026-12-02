/**
 * Textes des infobulles d'aide des champs (aedificium-ui, `brancherAides`). PUR.
 *
 * Cle : le `data-champ` (ou `data-role`) d'un champ de la page. Texte [francais, anglais],
 * lu au rendu dans la langue courante. Une clause n'est citee que si elle est sure.
 */

import { langueCourante } from 'aedificium-ui';

const AIDES: Record<string, [string, string]> = {
  // --- Dalle ---
  d_y: ['Hauteur utile selon y : distance entre la fibre comprimée et le centre des armatures tendues de cette direction.', 'Effective depth in direction y: distance from the compression face to the center of the tension reinforcement in that direction.'],
  d_z: ['Hauteur utile selon z : distance entre la fibre comprimée et le centre des armatures tendues de cette direction. Souvent un peu plus faible que d<sub>y</sub>, la nappe z étant en second lit.', 'Effective depth in direction z: distance from the compression face to the center of the tension reinforcement in that direction. Often a little smaller than d<sub>y</sub>, as the z layer is usually the second one.'],
  f_ck: ['Résistance caractéristique du béton en compression, sur cylindre à 28 jours. Classes courantes : de 25 à 40 MPa (C25/30 à C40/50).', 'Characteristic compressive strength of the concrete, cylinder value at 28 days. Common values: 25 to 40 MPa (C25/30 to C40/50).'],
  saisie_aciers: ['Mode de saisie des armatures tendues : par le taux d’armature ρl dans chaque direction, ou par le diamètre et l’espacement des barres.', 'How the tension reinforcement is entered: as the reinforcement ratio ρl in each direction, or as bar diameter and spacing.'],
  rho_ly: ['Taux d’armature longitudinale tendue selon y : aire des armatures rapportée à la section de béton. Ordre de grandeur : 0,005 à 0,02.', 'Tension reinforcement ratio in direction y: area of the bars over the concrete section. Typical range: 0.005 to 0.02.'],
  rho_lz: ['Taux d’armature longitudinale tendue selon z : aire des armatures rapportée à la section de béton. Ordre de grandeur : 0,005 à 0,02.', 'Tension reinforcement ratio in direction z: area of the bars over the concrete section. Typical range: 0.005 to 0.02.'],
  phi_y: ['Diamètre des barres tendues selon y. Elles sont supposées régulières sur la bande c + 3d de part et d’autre du poteau, où le taux ρl est défini.', 'Diameter of the tension bars in direction y. They are assumed regular over the strip c + 3d on each side of the column, where the ratio ρl is defined.'],
  s_y: ['Espacement des barres tendues selon y, en mm. Plus il est serré, plus le taux ρl est élevé.', 'Spacing of the tension bars in direction y, in mm. The closer they are, the higher the ratio ρl.'],
  phi_z: ['Diamètre des barres tendues selon z. Elles sont supposées régulières sur la bande c + 3d de part et d’autre du poteau, où le taux ρl est défini.', 'Diameter of the tension bars in direction z. They are assumed regular over the strip c + 3d on each side of the column, where the ratio ρl is defined.'],
  s_z: ['Espacement des barres tendues selon z, en mm. Plus il est serré, plus le taux ρl est élevé.', 'Spacing of the tension bars in direction z, in mm. The closer they are, the higher the ratio ρl.'],
  // --- Poteau ---
  forme: ['Forme de la section du poteau : rectangulaire (côtés c1 et c2) ou circulaire (diamètre D).', 'Column cross-section: rectangular (sides c1 and c2) or circular (diameter D).'],
  position: ['Position du poteau dans la dalle : intérieur, de rive ou d’angle. Elle fixe β, qui majore l’effort pour tenir compte du moment transmis : 1,15 en intérieur, 1,4 en rive, 1,5 en angle (valeurs simplifiées, §6.4.3(6)).', 'Column position in the slab: interior, edge or corner. It sets β, which increases the force to account for the moment transferred: 1.15 interior, 1.4 edge, 1.5 corner (simplified values, 6.4.3(6)).'],
  c1: ['Côté du poteau rectangulaire perpendiculaire au bord libre, en mm. Pour un poteau intérieur, c’est l’un des deux côtés de la section.', 'Rectangular column side perpendicular to the free edge, in mm. For an interior column, it is one of the two sides of the section.'],
  c2: ['Côté du poteau rectangulaire parallèle au bord libre, en mm.', 'Rectangular column side parallel to the free edge, in mm.'],
  D: ['Diamètre du poteau circulaire, en mm.', 'Diameter of the circular column, in mm.'],
  // --- Effort ---
  V_Ed: ['Effort de poinçonnement de calcul à l’état limite ultime, en kN : la charge transmise par le poteau à la dalle.', 'Design punching force at the ultimate limit state, in kN: the load transmitted from the column to the slab.'],
  beta_impose: ['Cochez pour saisir β vous-même. Décochée, β est déduit de la position du poteau.', 'Tick to enter β yourself. If not ticked, β is taken from the column position.'],
  beta: ['Valeur de β imposée, à saisir seulement si la case est cochée. L’outil ne calcule pas β : la valeur doit venir d’un calcul extérieur.', 'Value of β imposed, to enter only if the box is ticked. The tool does not calculate β: the value must come from an outside calculation.'],
  // --- Armatures de poinçonnement ---
  armatures: ['Cochez pour dimensionner des armatures de poinçonnement : l’outil déduit l’aire par cours qui satisfait l’équation (6.52).', 'Tick to size punching shear reinforcement: the tool derives the area per perimeter that satisfies expression (6.52).'],
  s_r: ['Espacement radial des cours d’armatures de poinçonnement, en mm. Le premier cours est à 0,5 d, puis les suivants à cet espacement.', 'Radial spacing of the punching shear reinforcement layers, in mm. The first layer is at 0.5 d, then the next ones at this spacing.'],
  f_ywd: ['Limite d’élasticité de calcul des armatures de poinçonnement, en MPa. Pour un acier B500 avec γs = 1,15 : environ 435 MPa.', 'Design yield strength of the punching shear reinforcement, in MPa. For B500 steel with γs = 1.15: about 435 MPa.'],
  alpha: ['Angle des armatures de poinçonnement avec le plan de la dalle, en degrés : 90 pour des cadres verticaux, 45 pour des barres inclinées. Valeur strictement positive, au plus 90.', 'Angle of the punching shear reinforcement with the plane of the slab, in degrees: 90 for vertical links, 45 for inclined bars. Strictly positive, up to 90.'],
  // --- Coefficients ---
  annexe: ['Annexe nationale : valeurs recommandées ou annexe luxembourgeoise. Elle préremplit γc, αcc et k, qui restent modifiables ; une valeur différente de l’annexe est signalée comme imposée.', 'National Annex: recommended values or the Luxembourg annex. It fills in γc, αcc and k, which can still be changed; a value different from the annex is flagged as imposed.'],
  gamma_c: ['Coefficient partiel de sécurité du béton, γc. Valeur recommandée : 1,5 (tableau 2.1N).', 'Partial safety factor for concrete, γc. Recommended value: 1.5 (table 2.1N).'],
  alpha_cc: ['Coefficient des effets à long terme sur la résistance du béton, αcc. Valeur recommandée : 1 (§3.1.6(1)P).', 'Coefficient for long-term effects on the concrete strength, αcc. Recommended value: 1 (3.1.6(1)P).'],
  k_vRd_max: ['Coefficient k de la résistance maximale au poinçonnement, v<sub>Rd,max</sub> = k ν f<sub>cd</sub> (§6.4.5(3)). Valeur recommandée : 0,4.', 'Coefficient k of the maximum punching shear resistance, v<sub>Rd,max</sub> = k ν f<sub>cd</sub> (6.4.5(3)). Recommended value: 0.4.'],
};

/** Texte de l'aide d'une cle, dans la langue courante ; `undefined` si la cle n'a pas d'aide. */
export function aide(cle: string): string | undefined {
  const a = AIDES[cle];
  return a ? a[langueCourante() === 'en' ? 1 : 0] : undefined;
}

/** Toutes les cles qui ont une aide. */
export const CLES_AIDE: readonly string[] = Object.keys(AIDES);
