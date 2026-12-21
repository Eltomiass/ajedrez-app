export type Outcome = 'win' | 'loss' | 'draw';
type Pair = [string, string];
type Lines = Record<Outcome, Pair>;

// Cada pareja conserva el mismo tono en los dos idiomas.
function lines(win: Pair, loss: Pair, draw: Pair): Lines { return { win, loss, draw }; }

const scripts: Record<number | 'maia' | 'stockfish', [Lines, Lines]> = {
  1: [
    lines(['¡Qué victoria tan elegante!', 'Te queda bien la corona.'], ['El espejo ya sabía quién ganaría.', 'Ni un rasguño en mi corona.'], ['Compartiremos el espejo.', 'Dos coronas por hoy.']),
    lines(['Such a stylish win!', 'That crown suits you.'], ['My mirror knew who would win.', 'Not a scratch on my crown.'], ['We can share the mirror.', 'Two crowns today.']),
  ],
  2: [
    lines(['¡Bravo! ¡Me robaste el espectáculo!', '¡Ganaste! ¡Que suenen los platillos!'], ['¡Aplausos para el gran Buggy!', '¡YO soy la estrella aquí!'], ['¡Dos estrellas en una pista!', '¡Empate! ¡Exijo otro acto!']),
    lines(['Bravo! You stole my show!', 'You won! Cue the cymbals!'], ['Applause for the great Buggy!', 'I am the star here!'], ['Two stars in one ring!', 'A tie? I demand an encore!']),
  ],
  3: [
    lines(['¡Bien jugado, tienes colmillos!', 'Te ganaste el respeto de un tiburón.'], ['En mis aguas mando yo.', '¡Otra presa para el arrecife!'], ['La marea quedó quieta.', 'Hoy nadie se lleva el botín.']),
    lines(['Well played, sharp teeth!', 'You earned a shark’s respect.'], ['I rule these waters.', 'Another catch for the reef!'], ['The tide stands still.', 'Nobody takes the loot today.']),
  ],
  4: [
    lines(['Ejecución impecable.', 'Victoria merecida. Mis respetos.'], ['Objetivo cumplido.', 'Fin de la operación.'], ['Fuerzas equilibradas.', 'Resultado neutral. Por ahora.']),
    lines(['Flawless execution.', 'A deserved victory. Respect.'], ['Target secured.', 'Operation complete.'], ['Evenly matched.', 'A neutral result. For now.']),
  ],
  5: [
    lines(['¡Eso sí fue un golpe de hierro!', '¡Bien ganado, tienes agallas!'], ['¡Tu corona va a la chatarra!', '¡El acero se impone!'], ['¡Dos imanes en equilibrio!', '¡La revancha va a echar chispas!']),
    lines(['What an iron punch!', 'Well earned! You’ve got guts!'], ['Your crown goes to the scrapyard!', 'Steel wins!'], ['Two magnets in balance!', 'Sparks will fly next time!']),
  ],
  6: [
    lines(['Fufufu, ¡bien cortados mis hilos!', 'Fufufu, te aplaudo desde mi palco.'], ['Fufufu, bailaste a mi ritmo.', '¿Te gustó mi teatro? Fufufu.'], ['Fufufu, un nudo para dos.', 'Se baja el telón sin rey del baile.']),
    lines(['Fufufu, nicely cut strings!', 'Fufufu, I applaud you from my box.'], ['Fufufu, you danced to my tune.', 'Enjoy my little play? Fufufu.'], ['Fufufu, a knot for two.', 'Curtain down, no star tonight.']),
  ],
  7: [
    lines(['Tu disciplina merece honores.', 'Victoria legítima. Bien hecho.'], ['La justicia absoluta prevalece.', 'El magma selló el veredicto.'], ['El juicio queda pendiente.', 'Tregua concedida.']),
    lines(['Your discipline deserves honors.', 'A rightful win. Well done.'], ['Absolute justice prevails.', 'Magma sealed the verdict.'], ['Judgment deferred.', 'Truce granted.']),
  ],
  8: [
    lines(['¡Por fin emoción! Brindo por ti.', '¡Ganaste! Hasta se me pasó la resaca.'], ['¿Ya terminó? Qué aburrimiento.', 'Otra victoria… y otra copa.'], ['Al menos duró la jarra.', 'Un brindis por los dos.']),
    lines(['Finally a thrill! Cheers to you.', 'You won! Even my hangover is gone.'], ['Over already? How dull.', 'Another win… another drink.'], ['At least the jug lasted.', 'A toast to us both.']),
  ],
  stockfish: [
    lines(['Calculé millones de jugadas… y aun así ganaste. ¡Bravo!', 'Victoria merecida. Recalculando mi orgullo.'], ['Glu glu… jaque mate. Sigue entrenando.', 'Los peces también juegan ajedrez. ¿Otra?'], ['Tablas. Mis cálculos dicen que fue justo.', 'Empate: ni tú ni yo nos hundimos.']),
    lines(['I calculated millions of moves… and you still won. Bravo!', 'Well-earned win. Recalculating my pride.'], ['Blub blub… checkmate. Keep training.', 'Fish play chess too. Another one?'], ['Draw. My numbers say it was fair.', 'A tie: nobody sank today.']),
  ],
  maia: [
    lines(['¡Muy bien jugado!', '¡Felicidades por la victoria!'], ['Hoy me tocó a mí. ¿Otra?', 'Gracias por el reto. Sigamos practicando.'], ['¡Qué partida tan pareja!', 'Medio punto para cada quien.']),
    lines(['Well played!', 'Congrats on your win!'], ['My turn today. Another game?', 'Thanks for the challenge. Keep practicing!'], ['So evenly matched!', 'Half a point each.']),
  ],
};

export function rivalLine(id: number | 'maia' | 'stockfish', outcome: Outcome, lang: 'es' | 'en' = 'es') {
  const choices = scripts[id][lang === 'en' ? 1 : 0][outcome];
  return choices[Math.floor(Math.random() * choices.length)];
}
