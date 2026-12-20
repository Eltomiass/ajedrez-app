import type { Motif } from '../teacher';

export const advice: Record<Motif, string> = {
  'permite-mate': 'Busca los jaques del rival y comprueba por dónde escaparía tu rey.',
  'mate-no-visto': 'Si el rey rival tiene pocas salidas, prueba cada jaque y busca su respuesta.',
  'horquilla-sufrida': 'Revisa si un caballo o peón rival puede atacar dos piezas a la vez.',
  'pieza-colgada': 'Antes de mover, comprueba quién puede capturar tu pieza en la casilla de destino.',
  'pieza-descuidada': 'Antes de mover una pieza, mira qué otras piezas dejaría sin defensa.',
  'pieza-no-salvada': 'Tras cada jugada rival, identifica qué amenaza y decide si defender o retirar tu pieza.',
  'pierde-material': 'Cuenta el valor de las piezas que perdería cada lado al terminar los cambios.',
  'horquilla-no-vista': 'Busca una casilla desde la que puedas dar jaque y atacar otra pieza a la vez.',
  'captura-gratis': 'Busca piezas rivales sin defensa y comprueba si es seguro capturarlas.',
  'tactica-no-vista': 'Antes de decidir, revisa tus jaques, capturas y amenazas.',
  'rey-descuidado': 'Intenta enrocar pronto y conserva los peones que protegen a tu rey.',
  'coronacion-no-vista': 'Cuenta los pasos de tu peón y comprueba si el rey rival llega a tiempo.',
  'permite-coronar': 'Bloquea el peón rival antes de que alcance la última fila.',
  'dama-temprano': 'Desarrolla caballos y alfiles antes de exponer la dama a ataques.',
  posicional: 'Busca tu pieza menos activa y acércala al centro si es seguro.',
  sacrificio: 'Antes de entregar material, calcula qué pasa si el rival acepta.',
  'unica-jugada': 'Identifica la amenaza más urgente y revisa todas las defensas posibles.',
};
