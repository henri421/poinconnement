# Poinçonnement des dalles — EN 1992-1-1:2004 §6.4

Vérification du poinçonnement d'une dalle pleine au droit d'un poteau, selon
l'**EN 1992-1-1:2004** (Eurocode 2, 1ʳᵉ génération), §6.4.

> ⚠ **Aide au calcul.** Cet outil constate, il ne prescrit pas. Il rend des
> contraintes, des périmètres et l'aire d'armatures qui satisfait l'inéquation
> de la norme — jamais un plan de ferraillage. Les résultats relèvent de la
> responsabilité de l'ingénieur qui les emploie, et doivent être vérifiés.

## L'interface

Une page web accompagne le noyau : elle est construite dans `docs/`, servie par
GitHub Pages, et reliée depuis le hub
[WebAedificium](https://henri421.github.io/WebAedificium/).

On y saisit la dalle (`d_y`, `d_z`, `f_ck`, `ρ_ly`, `ρ_lz`), le poteau (forme,
`c₁`/`c₂` ou `D`, position), l'effort (`V_Ed`, `β` imposé au besoin), les
armatures envisagées (`s_r`, `f_ywd`, `α`) et les coefficients (`γ_c`, `α_cc`).
Elle rend :

- **un schéma des trois positions de poteau** — intérieur, rive, angle — avec
  leur périmètre de contrôle et leur coefficient `β` (1,15 · 1,4 · 1,5), et,
  écrites sous le schéma, les conditions du §6.4.3(6) qui rendent ces trois
  valeurs licites. Prendre 1,15 hors de ces conditions, c'est se tromper en
  silence ;
- **un tracé en plan à l'échelle** du poteau, de son périmètre au nu `u₀` et de
  son périmètre de contrôle `u₁`, écrêtés aux bords libres ;
- **le verdict et son motif**, plus toutes les grandeurs du calcul.

## Ce que fait l'outil

À partir d'une géométrie de poteau, d'une épaisseur utile, d'un béton, de taux
d'armature longitudinale et d'un effort de poinçonnement, il rend **trois
verdicts distincts**, qui n'appellent pas la même correction :

| Verdict | Condition | Ce qu'il faut en faire |
| --- | --- | --- |
| `aucune-armature-requise` | `v_Ed(u₁) ≤ v_Rd,c` | rien de plus |
| `dalle-trop-mince` | `v_Ed(u₀) > v_Rd,max` | épaissir la dalle, élargir le poteau ou monter en résistance — **aucune armature n'y remédie** |
| `armatures-necessaires` | entre les deux | disposer des armatures de poinçonnement, jusqu'au périmètre `u_out,ef` |

Le résultat porte aussi toutes les grandeurs intermédiaires (`d`, `β`, `u₀`,
`u₁`, `v_Ed`, `v_Rd,c`, `v_Rd,max`), pour que le calcul soit relisible.

### Le périmètre de contrôle est construit, pas tabulé

L'EC2 définit `u₁` comme le contour situé à **2d** de l'aire chargée, tronqué
aux bords libres. Plutôt que de recopier la table des cas usuels — intérieur,
rive, angle, rectangulaire, circulaire —, l'outil implémente cette **définition
géométrique** : un seul décalage écrêté aux bords libres. Les formes fermées
connues en découlent et servent de tests :

- poteau intérieur rectangulaire : `2(c₁ + c₂) + 4πd` ;
- poteau intérieur circulaire : `π(D + 4d)`.

## Expressions employées

```
v_Ed     = β · V_Ed / (u · d)                        §6.4.3
v_Rd,c   = C_Rd,c · k · (100 · ρ_l · f_ck)^(1/3) + k₁ · σ_cp
         ≥ v_min + k₁ · σ_cp                         §6.4.4(1), éq. (6.47)
v_Rd,max = k · ν · f_cd,  ν = 0,6·(1 − f_ck/250)   §6.4.5(3), k = 0,4 recommandé (AC:2010), modifiable
v_Rd,cs  = 0,75 · v_Rd,c + 1,5 · (d/s_r) · A_sw · f_ywd,ef · sin α / (u₁·d)
                                                     éq. (6.52)
u_out,ef = β · V_Ed / (v_Rd,c · d)                   éq. (6.54)
```

avec `C_Rd,c = 0,18/γ_c`, `k = 1 + √(200/d) ≤ 2,0`,
`v_min = 0,035 · k^1,5 · √f_ck`, `σ_cp = (σ_cy + σ_cz)/2`,
`f_ywd,ef = 250 + 0,25·d ≤ f_ywd`, et `d = (d_y + d_z)/2`.

Deux points qui se confondent facilement, et que les tests fixent :

- **`k₁ = 0,1`** au poinçonnement (§6.4.4(1)), et **non `0,15`** comme à
  l'effort tranchant (§6.2.2) : les deux expressions de `v_Rd,c` se ressemblent,
  seul le coefficient de l'effort normal diffère ;
- **`ρ_l = √(ρ_ly · ρ_lz)`** est la moyenne **géométrique** des deux directions,
  et non l'arithmétique.

## Semelles de poteau (moteur, v0.4.0)

`poinconnementSemelle` vérifie une semelle de poteau selon le §6.4.4(2). Elle sert à l'outil Fondations superficielles et n'a pas d'interface ici.

Elle balaie les périmètres de contrôle situés à `a ≤ 2d` du nu, et à l'intérieur de la semelle. Sur chacun :
- elle déduit la réaction nette du sol contenue dans le périmètre (6.48) ;
- elle prend la résistance `v_Rd,c · 2d/a` (6.50) ;
- elle ajoute le terme de moment de (6.51), sommé sur les deux directions, avec `k` du tableau 6.1.

La bielle au nu est vérifiée selon le §6.4.5(3).

Deux hypothèses sont à valider :
- la déduction utilise la pression moyenne `V_Ed/(B·L)`, ce qui est exact seulement si la semelle est entièrement comprimée ;
- (6.51) est écrite pour une seule excentricité, et la somme des deux directions est une extension.

## Limites assumées

- **Dalles pleines** d'épaisseur constante : ni chapiteaux, ni dalles allégées,
  ni précontrainte.
- **`β`** par les valeurs simplifiées du §6.4.3(6) — 1,15 intérieur, 1,4 rive,
  1,5 angle — ou imposé par l'utilisateur. **Pas de calcul par `W₁`.** Les
  valeurs simplifiées ne sont licites que si la stabilité latérale n'est pas
  assurée par un effet de cadre et si les portées adjacentes ne diffèrent pas de
  plus de 25 %.
- **Pas d'ouverture** à proximité du poteau (§6.4.2(3) non couvert).
- **Dispositions constructives des armatures de poinçonnement non vérifiées**
  (§9.4.3) : ni `A_sw,min`, ni espacements radiaux et tangentiels, ni nombre de
  cours. L'aire rendue satisfait l'éq. (6.52), rien de plus.
- Le poteau est supposé **affleurant** le ou les bords libres. Un poteau en
  retrait offrirait un périmètre plus long : l'hypothèse est conservative.
- ⚠ **Poteaux de rive et d'angle : la réduction du périmètre de la Figure 6.15
  n'est pas implémentée, et l'écart va dans le sens défavorable.** Le périmètre
  de contrôle est ici l'offset à 2d écrêté au bord libre. Pour ces deux
  positions, l'EC2 impose de retenir le périmètre **plus court** de sa figure
  lorsque celui-ci l'est. Ne pas l'appliquer **surestime `u₁`**, donc
  **sous-estime `v_Ed = β·V_Ed/(u₁·d)`** : le résultat est alors **non
  conservatif**. L'interface affiche cet avertissement à côté du résultat dès
  que la position est `rive` ou `angle` ; il faut vérifier `u₁` à la main, en
  particulier sur un poteau allongé.
- **`u₀` d'un poteau circulaire de rive ou d'angle** : le §6.4.5(3) n'en donne
  pas l'expression. L'outil refuse le cas plutôt que d'inventer une formule ou
  de rendre le contour géométrique, qui serait non conservatif.
- Norme visée : **EN 1992-1-1:2004**. Le poinçonnement a été refondu dans la
  2ᵈᵉ génération de l'Eurocode 2 : ce module ne s'y applique pas.

## Développement

```bash
npm test           # tests
npm run typecheck  # typage
npm run dev        # interface en local
npm run build      # construction dans docs/, servie par GitHub Pages
```

Le noyau de calcul (`src/`) est pur et n'importe rien de l'interface. Celle-ci
(`app/`) ne calcule rien : la lecture de la saisie (`form.ts`), la mise en forme
(`view.ts`) et le schéma des positions (`beta-diagram.ts`) sont des modules purs
testés, et `main.ts` ne fait que les brancher au document.

## Sorties

Trois sorties quittent la page. Les **dessins** partent en SVG autonomes, jetons de style inlines — sans quoi ils s'ouvriraient sans couleur ailleurs. Les **resultats** partent en CSV, point-virgule en separateur de colonnes (la virgule est deja le separateur decimal) et UTF-8 avec BOM, sans quoi un tableur massacre les accents et les symboles grecs des libelles.

La **note de calcul** est un document HTML autonome, ouvert dans un onglet et imprimable en PDF par le navigateur, avec repli sur un telechargement si l'ouverture est bloquee. Elle porte les donnees d'entree, les deux schemas, puis les valeurs intermediaires avant le verdict : un `v_Rd,c` sans son `k`, son `rho_l` et son `sigma_cp` n'est pas verifiable par un tiers, et c'est a cela qu'une note sert. L'avertissement de perimetre en rive et en angle y figure en evidence.

C'est un **compte rendu**, pas une justification reglementaire signee : elle porte les hypotheses, elle n'engage personne.


## Licence

MIT — voir [LICENSE](LICENSE). Le logiciel est fourni « tel quel », **sans garantie
d'aucune sorte**, expresse ou implicite. C'est une aide au calcul : les résultats
relèvent de la responsabilité de l'ingénieur qui les emploie et doivent être vérifiés.
