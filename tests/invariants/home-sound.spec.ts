/**
 * GATE — bloquant. Sans navigateur : chaque piste est calculée ici, par le texte même
 * que la page porte (`zero-js` vérifie que c'est bien lui).
 *
 * Risque : probabilité moyenne × impact moyen. Un son qui change ne casse rien, ni le
 * build, ni la page, ni un clic : une constante retouchée, deux cordes échangées, et le
 * visiteur entend autre chose que ce que Jérémy a choisi, sans que rien ne le dise.
 *
 * Ce que cette spec NE dit pas : qu'un son est beau, Jérémy seul en juge, ni qu'un
 * geste le joue, ce que `gate/home-sound` vérifie en cliquant.
 */
import { createHash } from 'node:crypto';
import { test, expect } from '@playwright/test';
import type { World } from '../fixtures/pages.ts';
import { sounds, type Sound } from '../fixtures/sound.ts';
import { compiledSounds } from '../helpers/compiled-sounds.ts';

const RATE = 48_000;

const samplesOf = (wav: Buffer) => new Int16Array(new Uint8Array(wav.subarray(44)).buffer);

/** La hauteur entendue, en hertz : le décalage où la piste se superpose le mieux à elle-même. */
function pitchOf(samples: Int16Array): number {
  const from = 0.5 * RATE; // l'attaque est passée
  let best = 0;
  let period = 0;
  for (let shift = RATE / 1000; shift <= RATE / 60; shift++) {
    let alike = 0;
    for (let i = from; i < from + 0.2 * RATE; i++) alike += samples[i] * samples[i + shift];
    if (alike > best) [best, period] = [alike, shift];
  }
  return RATE / period;
}

for (const [world, list] of Object.entries(sounds) as [World, readonly Sound[]][]) {
  test.describe(`Les bruitages, ${world}`, () => {
    let made: Awaited<ReturnType<typeof compiledSounds>>;
    test.beforeAll(async () => {
      made = await compiledSounds(world);
    });

    test('un son par geste de la liste, ni plus ni moins', () => {
      expect(() => made.wav(list.length - 1), 'la liste a un geste sans son').not.toThrow();
      expect(() => made.wav(list.length), 'la page a un son que la liste ne connaît pas').toThrow();
    });

    test('chaque piste est celle que Jérémy a choisie', () => {
      const changed = list.flatMap(({ name, print }, i) => {
        const now = createHash('sha256').update(made.wav(i)).digest('hex');
        return now.startsWith(print) ? [] : [`${name} : ${now.slice(0, print.length)}, et non ${print}`];
      });
      expect(
        changed,
        `${changed.length} piste(s) sur ${list.length} ont changé. Jérémy les a choisies à l'oreille : ` +
          "corriger le code, et ne changer une empreinte que s'il choisit un autre son. Si toutes " +
          "diffèrent d'un coup sans que le code ait changé, c'est le moteur de Node qui arrondit autrement.",
      ).toEqual([]);
    });

    test('chaque note est à sa hauteur, à 1 % près', () => {
      const wrong = list.flatMap(({ name, pitch }, i) => {
        if (!pitch) return [];
        const heard = pitchOf(samplesOf(made.wav(i)));
        return Math.abs(heard / pitch - 1) < 0.01 ? [] : [`${name} : ${heard.toFixed(1)} Hz, et non ${pitch}`];
      });
      expect(wrong).toEqual([]);
    });

    test('aucune piste ne dure trois secondes, ni ne sature', () => {
      const wrong = list.flatMap(({ name }, i) => {
        const samples = samplesOf(made.wav(i));
        const seconds = samples.length / RATE;
        // Trop fort, un échantillon ne s'écrête pas : il ressort du côté opposé. D'où la marge.
        const peak = samples.reduce((top, v) => Math.max(top, Math.abs(v)), 0) / 32767;
        return seconds < 3 && peak < 0.95 ? [] : [`${name} : ${seconds.toFixed(2)} s, crête ${peak.toFixed(2)}`];
      });
      expect(
        wrong,
        "à partir de trois secondes, WCAG 1.4.2 demande un moyen d'arrêter le son ; au-delà d'une crête de 0,95, il sature",
      ).toEqual([]);
    });
  });
}
