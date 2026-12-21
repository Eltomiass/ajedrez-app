import { moments, type Moment } from '../game/rivalMoment';
export type Rival = number | 'maia';

// Orden de BOT_LEVELS. Cada fila sigue el orden de los momentos de arriba.
const lines: Record<Rival, [string, string, string, string, string, string]> = {
  1: ['¡Otra joya para mi corona!', '¡Me arruinaste el peinado!', 'Tu rey solo tiene ojos para mí.', 'Hasta ganando luzco divina.', '¿Yo perdiendo? ¡Trae un espejo!', '¿Sigues admirando mi belleza?'],
  2: ['¡Aplausos para el gran Buggy!', '¡Era parte de mi gran truco!', '¡Jaque de primera plana!', '¡Soy el rey del espectáculo!', '¡Que nadie publique el marcador!', '¡Mi público se impacienta!'],
  3: ['Una presa humana más.', 'Tienes dientes, humano.', 'Tu rey huele a miedo, humano.', 'Los humanos se hunden pronto.', '¿Me supera un simple humano?', '¿Necesitas aire, humano?'],
  4: ['Objetivo eliminado.', 'Baja registrada.', 'Rey localizado. Jaque.', 'Superioridad confirmada.', 'Desventaja. Recalculando.', 'Tu silencio revela dudas.'],
  5: ['¡Al montón de chatarra!', '¡Eso te va a costar caro!', '¡Mueve ese rey de una vez!', '¡Voy a arrasar el tablero!', '¡Aún me queda pólvora!', '¡Se me acaba la paciencia!'],
  6: ['Fufufu… corté otro hilo.', 'Fufufu… se soltó un hilo.', 'Fufufu… baila, rey.', 'Fufufu… todos son mis títeres.', 'Fufufu… ¿quién mueve los hilos?', 'Fufufu… ¿te enredaste?'],
  7: ['La justicia absoluta se impone.', 'Esa baja exige justicia.', 'Tu rey rendirá cuentas.', 'La justicia absoluta avanza.', 'La justicia no retrocede.', 'La sentencia no puede esperar.'],
  8: ['Otra menos… qué aburrido.', '¡Hip! Eso sí lo sentí.', 'Jaque… pásame el sake.', '¿Ya se acabó la diversión?', '¡Por fin una pelea digna!', 'Me da tiempo a otra copa…'],
  maia: ['Vi una captura por aquí.', '¡Buena captura!', 'Jaque, revisa tus salidas.', 'Tengo ventaja. Busca contrajuego.', '¡Vas muy bien! Cuida tu ventaja.', 'Tómate tu tiempo, aquí sigo.'],
};

export function chatterLine(rival: Rival, moment: Moment) {
  return lines[rival][moments.indexOf(moment)];
}
