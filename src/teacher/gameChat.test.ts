import { describe, expect, it } from 'vitest';
import { answerGameQuestion, detectIntent, type GameReview, type MoveReview } from './index';

const move = (p: Partial<MoveReview>): MoveReview => ({
  ply: 1, moveNumber: 1, color: 'w', uci: 'e2e4', san: 'e4', fenBefore: '', fenAfter: '',
  winBefore: 50, winAfter: 50, loss: 0, classification: 'buena', bestMove: null, bestSan: null,
  bestLineSan: [], replyLineSan: [], explanation: '', ...p,
});

const review: GameReview = {
  accuracy: { w: 71.6, b: 90 },
  moves: [
    move({ ply: 1, moveNumber: 1, san: 'e4' }),
    move({ ply: 3, moveNumber: 2, san: 'Qh5', classification: 'imprecision', loss: 6 }),
    move({ ply: 5, moveNumber: 3, san: 'Bc4', classification: 'genial' }),
    move({ ply: 7, moveNumber: 4, san: 'Qxf7', classification: 'grave', loss: 40, motif: 'pieza-colgada', bestSan: 'Nf3', explanation: 'Tu dama quedó atacada por el rey.' }),
    move({ ply: 9, moveNumber: 5, san: 'Nc3', classification: 'error', loss: 12, motif: 'pieza-colgada' }),
  ],
};

describe('charla después de la partida', () => {
  it('entiende preguntas comunes', () => {
    expect(detectIntent('¿Por qué perdí?').intent).toBe('why-lost');
    expect(detectIntent('¿Cuál fue mi peor jugada?').intent).toBe('worst');
    expect(detectIntent('explícame la jugada 12')).toEqual({ intent: 'move', moveNumber: 12 });
    expect(detectIntent('¿Qué debo practicar?').intent).toBe('improve');
  });

  it('señala el error más caro y permite saltar a él', () => {
    const a = answerGameQuestion(review, 'w', '¿Por qué perdí?', '0-1');
    expect(a.text).toMatch(/4\. Qxf7/);
    expect(a.text).toMatch(/Lo mejor era Nf3/);
    expect(a.ply).toBe(7);
  });

  it('reconoce lo bueno y lo que hay que practicar', () => {
    expect(answerGameQuestion(review, 'w', '¿Qué hice bien?').text).toMatch(/3\. Bc4 fue genial/);
    expect(answerGameQuestion(review, 'w', '¿Qué debo practicar?').text).toMatch(/Pieza movida a una casilla atacada \(2 veces\)/);
    expect(answerGameQuestion(review, 'w', '¿Por qué perdí?', '1-0').text).toMatch(/ganaste/);
  });
});
