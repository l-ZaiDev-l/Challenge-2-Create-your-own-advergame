export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
  PAUSED = 'PAUSED'
}

export interface Point {
  x: number;
  y: number;
}

export interface Entity extends Point {
  width: number;
  height: number;
  active: boolean;
  id: number;
}

export interface Obstacle extends Entity {
  type: 'WALL' | 'DEBRIS';
  speed: number;
}

export interface Collectible extends Entity {
  type: 'SCORE' | 'BOOST';
  value: number;
}

export interface Player extends Entity {
  speed: number;
  isBoosting: boolean;
  boostMeter: number; // 0 to 100
}

export interface GameStats {
  score: number;
  distance: number;
  highScore: number;
}

export interface CommentaryMessage {
  id: string;
  text: string;
  type: 'hype' | 'danger' | 'intro' | 'fail';
}
