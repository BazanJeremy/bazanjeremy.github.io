/**
 * Les bruitages des accueils, geste par geste. Un univers qui n'est pas ici n'a pas de
 * son : ni script, ni bouton.
 *
 * Jérémy les a choisis à l'oreille, et aucun test ne peut dire qu'un son est beau. Ce qui
 * se vérifie, c'est que la page joue bien ceux-là : chacun porte l'empreinte de sa piste,
 * calculée le 26.12 sur la planche qu'il a écoutée. Une empreinte ne se met à jour que
 * s'il choisit un autre son.
 */
import { homes } from './home.ts';
import type { Page as SitePage, World } from './pages.ts';

export interface Sound {
  /** Le geste, pour les messages. */
  readonly name: string;
  /** Ce que la souris ou le doigt touche. */
  readonly seen: string;
  /** La case que ce geste coche : c'est elle que le clavier atteint. */
  readonly box: string;
  /** Le début du SHA-256 de la piste, un fichier WAV. */
  readonly print: string;
  /** La hauteur attendue, en hertz, quand le son est une note tenue. */
  readonly pitch?: number;
  /** La page bouge pendant qu'on tient : le son part dès l'appui. */
  readonly press?: true;
  /**
   * Ce que donne le même geste, refait. Rien d'écrit : il défait le premier, et se tait.
   * « sonne » : il sonne à chaque fois, comme une corde. « clavier » : seul le clavier peut
   * le refaire, la page a mis autre chose sous la souris. « non » : il n'est plus à faire.
   */
  readonly redo?: 'sonne' | 'clavier' | 'non';
}

/** La corde du haut du dessin est la plus fine : mi, si, sol, ré, la, mi. */
const STRINGS = [
  [329.63, 'f037ee5e7fba4e1e'],
  [246.94, '35cb4568f631b36e'],
  [196, '9115a3026be72414'],
  [146.83, 'f1fa2b519892fa44'],
  [110, '5634f654919cd806'],
  [82.41, '61ff556f63df95df'],
] as const;

/** Le sport et le jeu ont un son par outil. */
const oneByTool = (name: string, prints: Readonly<Record<string, string>>, redo?: Sound['redo']): Sound[] =>
  Object.entries(prints).map(([tool, print]) => ({
    name: `${name}, ${tool}`,
    seen: `label[for="tool-${tool}"]`,
    box: `#tool-${tool}`,
    print,
    redo,
  }));

/**
 * Dans l'ordre de la table de `src/worlds/<univers>/sound.ts`, qui est aussi celui où les
 * gestes se font : le bug ne se trouve qu'une fois le sac scanné. Deux gestes peuvent avoir
 * le même son : ils portent alors le même nom.
 */
export const sounds: Partial<Record<World, readonly Sound[]>> = {
  guitar: [
    { name: 'accorder', seen: '#peg', box: '#tune', print: '1aeba12c0961ec43', press: true },
    ...STRINGS.map(([pitch, print], i): Sound => {
      const id = `pluck-${i + 1}`;
      return { name: `corde ${i + 1}`, seen: `label[for="${id}"]`, box: `#${id}`, print, pitch, redo: 'sonne' };
    }),
    { name: 'choisir un outil', seen: '.tools label', box: '.tools input', print: '6a35dcdf64a1f8f6' },
    { name: 'jouer le morceau', seen: 'label[for="play"]', box: '#play', print: '4907ec6ffc328c84', press: true },
    { name: "gratter l'accord", seen: 'label[for="strum"]', box: '#strum', print: 'e7d7c6fc7a9b3406', redo: 'sonne' },
  ],
  xray: [
    { name: 'avancer le tapis', seen: '.hold-anywhere', box: '#scan', print: 'c2aea5571f99e0ea', press: true, redo: 'non' },
    { name: 'trouver le bug', seen: '.bug-target', box: '#bug', print: '7a868ecad96ef916', redo: 'non' },
    { name: 'refermer le sac', seen: '.bag button', box: '.bag button', print: '789f87dc8bcd4897', redo: 'non' },
    { name: 'choisir un outil', seen: '.trays label', box: '.trays input', print: 'da4b017262248494' },
    { name: 'tamponner', seen: 'label[for="stamp-2"]', box: '#stamp-2', print: 'fe529fee9e22cfc2' },
    { name: 'prendre la file rouge', seen: 'label[for="door"]', box: '#door', print: '235ec63c1391e0b1', redo: 'clavier' },
  ],
  japan: [
    { name: 'plonger la toile', seen: 'label[for="bath-1"]', box: '#bath-1', print: '1a1cb29a71480f7d', press: true, redo: 'clavier' },
    { name: 'soulever une toile', seen: '.panels label', box: '.panels input', print: 'c5cd4f056e71d339' },
    { name: 'soulever une toile', seen: 'label[for="part"]', box: '#part', print: 'c5cd4f056e71d339' },
    { name: 'changer de gare', seen: 'label[for="stop-1"]', box: '#stop-1', print: '29ef6b5c974b634d', redo: 'clavier' },
  ],
  sport: [
    { name: 'saisir la barre', seen: 'label[for="hold"]', box: '#hold', print: 'a360c6cf535979a7', press: true },
    { name: 'saisir la barre', seen: 'label[for="bar"]', box: '#bar', print: 'a360c6cf535979a7' },
    ...oneByTool('frapper', {
      EvalForge: '8ddf099ed8d75d79',
      testscribe: '543929145dfd8f40',
      skyguard: '36e5220ea3d93809',
      'anomaly-sentinel': '01dbcd82b64a5723',
      flakysense: 'e2de89e6db0007c6',
      ReleaseGuard: 'e512f59a5258d85a',
      loadlens: 'dd3180730fb26cfd',
      'claude-qa-toolkit': 'c13d83c9b03372c5',
    }),
    { name: "avancer sur l'itinéraire", seen: '.points label', box: '.points input', print: '6606efaeafe2e070' },
  ],
  game: [
    { name: 'allumer le feu', seen: 'label[for="fire"]', box: '#fire', print: 'e5d2eb1343be6b7a', press: true },
    ...oneByTool('lancer', {
      EvalForge: 'dd656697d9defc82',
      testscribe: 'beb8646b35584bad',
      skyguard: '74d9753ac77561c6',
      'anomaly-sentinel': 'f9bb8a4fe24c88bc',
      flakysense: '372e6b3a792aa2d3',
      ReleaseGuard: 'c756e209f74ece43',
      loadlens: '5b2f8d138c62bb7d',
      'claude-qa-toolkit': 'f5900814fae0409e',
    }, 'non'),
    { name: 'allumer un feu sur la carte', seen: '.steps label', box: '.steps input', print: '237fb7b0aa666831' },
    { name: 'répondre oui', seen: 'label[for="yes"]', box: '#yes', print: '19585625d490eef1', redo: 'non' },
  ],
};

export type SoundHome = SitePage & { readonly sounds: readonly Sound[] };

export const homesWithSound: readonly SoundHome[] = homes.flatMap((home) => {
  const own = sounds[home.world];
  return own ? [{ ...home, sounds: own }] : [];
});
