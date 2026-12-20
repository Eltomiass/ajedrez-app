import { BOT_LEVELS, botLevel } from '../engine/bot';
import { MAIA_ELOS } from '../engine/maia';
import type { Color } from '../game';
import { TIME_CONTROLS } from '../game/clock';
import type { NewGameInfo, SavedGame } from '../storage';

export interface Options {
  mode: 'local' | 'bot';
  engine: 'stockfish' | 'maia';
  maiaElo: number;
  level: number;
  userColor: Color | 'random';
  timeControl: string;
}

export type Mode = Options & { userColor: Color };

export function options(value?: unknown): Options {
  const data = (value ?? {}) as Partial<Options>;
  return {
    mode: data.mode === 'bot' ? 'bot' : 'local',
    engine: data.engine === 'maia' ? 'maia' : 'stockfish',
    maiaElo: MAIA_ELOS.find(n => n === data.maiaElo) ?? 1200,
    level: BOT_LEVELS.find(l => l.level === data.level)?.level ?? 1,
    userColor: data.userColor === 'b' || data.userColor === 'random' ? data.userColor : 'w',
    timeControl: TIME_CONTROLS.find(t => t.label === data.timeControl)?.label ?? '',
  };
}

export function resolveMode(input: Options, random = Math.random): Mode {
  const userColor = input.mode === 'local' ? 'w' :
    input.userColor === 'random' ? random() < .5 ? 'w' : 'b' : input.userColor;
  return { ...input, userColor };
}

export function stockfishLabel(level: number) {
  const bot = botLevel(level);
  return `${bot.name} (${bot.rank}) · Nivel ${bot.level}`;
}

export function gameInfo(mode: Mode): NewGameInfo {
  const { level, timeControl, userColor } = mode;
  const bot = mode.engine === 'maia' ? 'Maia (Elo ' + mode.maiaElo + ')' : stockfishLabel(level);
  return {
    timeClass: timeControl || undefined,
    sourceInfo: { mode: mode.mode, level: String(level), engine: mode.engine, maiaElo: String(mode.maiaElo) },
    ...(mode.mode === 'bot'
      ? { white: userColor === 'w' ? 'Tú' : bot, black: userColor === 'b' ? 'Tú' : bot, userColor }
      : { white: 'Blancas', black: 'Negras' }),
  };
}

export function restoreMode(saved: SavedGame | null, setting: unknown): Mode {
  if (!saved) return resolveMode(options(setting));
  return resolveMode(options({
    mode: saved.sourceInfo?.mode,
    engine: saved.sourceInfo?.engine,
    maiaElo: Number(saved.sourceInfo?.maiaElo),
    level: Number(saved.sourceInfo?.level),
    userColor: saved.userColor,
    timeControl: saved.timeClass,
  }));
}

export function undoCount(mode: Mode, turn: Color, length: number) {
  const count = mode.mode === 'bot' && mode.userColor === turn ? 2 : 1;
  return length >= count ? count : 0;
}
