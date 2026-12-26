/**
 * Les bruitages des accueils, geste par geste. Un univers qui n'est pas ici n'a pas de
 * son : ni script, ni bouton.
 *
 * Jérémy les a choisis à l'oreille, et aucun test ne peut dire qu'un son est beau. Ce qui
 * se vérifie, c'est que la page joue bien ceux-là : chacun porte l'empreinte de sa piste,
 * calculée le 26.12 sur la planche qu'il a écoutée. Une empreinte ne se met à jour que
 * s'il choisit un autre son.
 */
import { homes, type Home } from './home.ts';
import type { World } from './pages.ts';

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
  /** Décocher sonne aussi : une corde sonne à chaque fois. Sinon, décocher se tait. */
  readonly again?: true;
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

/** Dans l'ordre de la table de `src/worlds/<univers>/sound.ts`. */
export const sounds: Partial<Record<World, readonly Sound[]>> = {
  guitar: [
    { name: 'accorder', seen: '#peg', box: '#tune', print: '1aeba12c0961ec43' },
    ...STRINGS.map(([pitch, print], i): Sound => {
      const id = `pluck-${i + 1}`;
      return { name: `corde ${i + 1}`, seen: `label[for="${id}"]`, box: `#${id}`, print, pitch, again: true };
    }),
    { name: 'choisir un outil', seen: '.tools label', box: '.tools input', print: '6a35dcdf64a1f8f6' },
    { name: 'jouer le morceau', seen: 'label[for="play"]', box: '#play', print: '4907ec6ffc328c84' },
    { name: "gratter l'accord", seen: 'label[for="strum"]', box: '#strum', print: 'e7d7c6fc7a9b3406', again: true },
  ],
};

export type SoundHome = Home & { readonly sounds: readonly Sound[] };

export const homesWithSound: readonly SoundHome[] = homes.flatMap((home) => {
  const own = sounds[home.world];
  return own ? [{ ...home, sounds: own }] : [];
});
