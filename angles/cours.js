/* Le cours : pour chaque chapitre, les propriétés, une raison, et de quoi s'exercer.
   ex = figures et contrainte : l'exercice doit utiliser exactement cette propriété. */
{
const pr = (t, s, w, gens, keys, o) => ({ t, s, w, ex: { gens, lo: 1, hi: 1, k: 2, keys, ...o } });
const two = { lo: 2, hi: 2, all: true };
window.COURS = [
  [
    pr('Angle plat', 'Deux angles adjacents qui forment un angle plat ont pour somme 180°.', 'Un demi-tour mesure 180°.', ['exterieur'], ['plat']),
    pr('Angles opposés par le sommet', 'Quand deux droites se coupent, les angles opposés par le sommet sont égaux.', 'Tous deux complètent le même angle à 180°.', ['papillon'], ['opp']),
    pr('Somme des angles', 'Dans un triangle, la somme des trois angles vaut 180°.', 'On trace par un sommet la parallèle au côté opposé : les trois angles s\'y retrouvent côte à côte et forment un angle plat.', ['triangle'], ['tri']),
    pr('Angle extérieur', 'Un angle extérieur d\'un triangle est égal à la somme des deux angles intérieurs qui ne lui sont pas adjacents.', 'Il complète à 180° le troisième angle du triangle, tout comme cette somme.', ['exterieur'], ['tri', 'plat'], two),
  ], [
    pr('Triangle isocèle', 'Si AB = AC, les angles en B et en C sont égaux. Un seul angle du triangle donne donc les deux autres.', 'La médiane issue de A découpe deux triangles superposables.', ['isoSimple'], ['iso']),
    pr('Triangle équilatéral', 'Dans un triangle équilatéral, chaque angle mesure 60°.', 'Il est isocèle en chaque sommet : trois angles égaux de somme 180°.', ['equilateral'], ['equi'], { lo: 2, hi: 3 }),
    pr('Réciproque', 'Si deux angles d\'un triangle sont égaux, il est isocèle : les côtés opposés à ces angles ont la même longueur.', 'La bissectrice issue du troisième sommet découpe deux triangles superposables.', ['isoReciproque'], ['isoR'], { lo: 2, hi: 7, k: 3 }),
  ], [
    pr('Angles alternes-internes', 'Une sécante coupe deux droites. Deux angles sont alternes-internes s\'ils sont entre ces deux droites (internes), de part et d\'autre de la sécante (alternes), avec des sommets différents : ils dessinent un Z. Si les deux droites sont parallèles, ces angles sont égaux.', 'La symétrie centrée au milieu du segment découpé sur la sécante échange ces deux angles.', ['trapeze', 'parSommet'], ['par'], { match: /alternes/ }),
    pr('Angles correspondants', 'Une sécante coupe deux droites. Deux angles sont correspondants s\'ils occupent la même position à chaque intersection : même côté de la sécante, l\'un entre les deux droites, l\'autre à l\'extérieur. Si les deux droites sont parallèles, ces angles sont égaux.', 'La translation le long de la sécante envoie un angle sur l\'autre.', ['thales', 'secante'], ['par'], { match: /correspondants/ }),
    pr('Angles intérieurs d\'un même côté', 'Entre deux parallèles, les deux angles situés du même côté de la sécante ont pour somme 180°.', 'L\'un est le supplémentaire de l\'angle alterne-interne à l\'autre.', ['coude', 'parallelogramme'], ['par'], { match: /même côté/ }),
  ], [
    pr('Bissectrice', 'La bissectrice d\'un angle le partage en deux angles égaux.', 'C\'est sa définition. Ses points sont aussi à égale distance des deux côtés de l\'angle.', ['bissectrice'], ['bis']),
    pr('Triangle rectangle', 'Dans un triangle rectangle, les deux angles aigus ont pour somme 90°. Une hauteur en crée deux d\'un coup.', 'Il reste 180° − 90° à partager.', ['rectangleHauteur', 'deuxHauteurs'], ['tri'], { right: true }),
  ], [
    pr('Deux rayons, un isocèle', 'Si A et B sont sur un cercle de centre O, le triangle OAB est isocèle en O.', 'OA et OB sont deux rayons.', ['troisRayons'], ['iso']),
    pr('Angle au centre', 'L\'angle au centre vaut le double de l\'angle inscrit qui intercepte le même arc. Si le sommet de l\'angle inscrit est sur le petit arc, c\'est l\'angle au centre rentrant (360° moins l\'autre) qui vaut le double.', 'On trace le diamètre issu du sommet de l\'angle inscrit : deux triangles isocèles apparaissent, et leurs angles extérieurs valent le double des angles à la base.', ['centre'], ['centre'], { match: /centre = 2/ }),
    pr('Angles inscrits', 'Deux angles inscrits qui interceptent le même arc sont égaux.', 'Ils valent tous deux la moitié du même angle au centre.', ['memeArc'], ['insc']),
    pr('Diamètre', 'Si [AB] est un diamètre et C un autre point du cercle, le triangle ABC est rectangle en C.', 'L\'angle au centre est plat : sa moitié mesure 90°.', ['diametre'], ['diam', 'tri'], two),
  ], [
    pr('Angles opposés', 'Dans un quadrilatère inscrit dans un cercle, deux angles opposés ont pour somme 180°.', 'Les deux arcs interceptés recouvrent le cercle : la moitié de 360°.', ['quadExt', 'quadCentre'], ['quad']),
    pr('Angle extérieur', 'Dans un quadrilatère inscrit, un angle extérieur est égal à l\'angle intérieur opposé.', 'Tous deux complètent le même angle à 180°.', ['quadExt'], ['quad', 'plat'], two),
  ], [
    pr('Tangente et rayon', 'La tangente en T est perpendiculaire au rayon [OT].', 'T est le point de la tangente le plus proche de O.', ['tangenteDiametre'], ['rayon', 'adj'], two),
    pr('Angle tangente-corde', 'L\'angle entre la tangente en T et la corde [TA] est égal à tout angle inscrit qui intercepte l\'arc TA situé dans cet angle.', 'C\'est le cas limite de l\'angle inscrit, quand son sommet tend vers T.', ['tangenteCorde'], ['tang']),
    pr('Deux tangentes', 'Si les tangentes en A et en B se coupent en P, alors PA = PB.', 'La figure est symétrique par rapport à la droite (OP).', ['deuxTangentes'], ['iso'], { match: /isocèle en P/ }),
  ], [
    pr('Même angle, même cercle', 'Si C et D sont du même côté de (AB) et voient [AB] sous le même angle, alors A, B, C, D sont cocycliques.', 'D\'un côté de (AB), les points qui voient [AB] sous un angle donné forment un arc de cercle.', ['diagonales'], ['cocy'], { lo: 2, hi: 3, k: 3, match: /même angle/ }),
    pr('Angles opposés supplémentaires', 'Si deux angles opposés d\'un quadrilatère convexe ont pour somme 180°, ses sommets sont cocycliques. Cas fréquent : deux angles droits.', 'Un sommet à l\'intérieur du cercle donnerait un angle trop grand, un sommet à l\'extérieur un angle trop petit.', ['projetes'], ['cocy'], { lo: 2, hi: 3, match: /cocycliques : angles opposés/ }),
  ],
];
}
if (typeof module !== 'undefined') module.exports = window.COURS;
