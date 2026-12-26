/**
 * Ce que la page fait vraiment entendre. L'oreille est posée avant ses scripts : elle note
 * ce que le lecteur du navigateur annonce, et ce qui part par Web Audio, sans rien savoir
 * du code qui les commande.
 */
import { createHash } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import type { World } from '../fixtures/pages.ts';
import type { SoundHome } from '../fixtures/sound.ts';
import { compiledSounds } from './compiled-sounds.ts';

/** « demandé » tant que rien ne sort ; « coupé » s'il s'arrête avant sa fin. */
export type State = 'demandé' | 'joue' | 'coupé' | 'fini';
export type Heard = [sound: string, state: State];

type Track = { readonly name: string; readonly samples: Int16Array };
/** Une seconde de calcul : une fois par univers, pas une fois par test. */
const known: Partial<Record<World, Promise<Track[]>>> = {};

/**
 * Les pistes attendues. Leur nom vient de l'empreinte écrite dans la fixture, pas de leur
 * place dans la table du site : deux cordes échangées là-bas le seraient aussi ici, et
 * personne ne le verrait.
 */
async function tracksOf({ world, sounds }: SoundHome): Promise<Track[]> {
  const made = await compiledSounds(world);
  return sounds.map((_, i) => {
    const file = made.wav(i);
    const print = createHash('sha256').update(file).digest('hex');
    return {
      name: sounds.find((sound) => print.startsWith(sound.print))?.name ?? `piste ${i}, d'empreinte inconnue`,
      samples: new Int16Array(new Uint8Array(file.subarray(44)).buffer),
    };
  });
}

/** Dans la page. Chaque son a son numéro : deux sons à la fois restent deux. */
const ear = () => {
  const { tell } = window as unknown as { tell(id: number, state: State, samples?: Int16Array): void };

  window.Audio = new Proxy(Audio, {
    construct(Real) {
      const player = new Real();
      let id = 0;
      player.addEventListener('play', () => {
        const file = Uint8Array.from(atob(player.src.split(',')[1]), (c) => c.charCodeAt(0));
        tell((id = Math.random()), 'demandé', new Int16Array(file.buffer, 44));
      });
      player.addEventListener('playing', () => tell(id, 'joue'));
      player.addEventListener('pause', () => player.ended || tell(id, 'coupé'));
      player.addEventListener('ended', () => tell(id, 'fini'));
      // Une nouvelle piste chasse l'ancienne, sans que le lecteur annonce de pause.
      player.addEventListener('emptied', () => tell(id, 'coupé'));
      return player;
    },
  });

  if (!window.AudioBufferSourceNode) return;
  const { start } = AudioBufferSourceNode.prototype;
  AudioBufferSourceNode.prototype.start = function (...at) {
    const { context } = this;
    const buffer = this.buffer!;
    const id = Math.random();
    const from = context.currentTime;
    // Le même silence autour que dans une piste : 0,04 s avant, 0,12 s après.
    const samples = new Int16Array(1920 + buffer.length + 5760);
    buffer.getChannelData(0).forEach((v, i) => (samples[1920 + i] = Math.round(32767 * v)));
    tell(id, 'joue', samples);
    this.addEventListener('ended', () => tell(id, context.currentTime < from + buffer.duration ? 'coupé' : 'fini'));
    return start.apply(this, at);
  };
};

/** À poser avant d'ouvrir la page. La liste se remplit au fil des sons, d'une page à l'autre. */
export async function listen(page: Page, home: SoundHome): Promise<Heard[]> {
  const tracks = await (known[home.world] ??= tracksOf(home));
  // Deux pas sur 32767 : un autre moteur peut arrondir autrement.
  const nameOf = (heard: Int16Array) =>
    tracks.find(
      ({ samples }) => samples.length === heard.length && samples.every((v, i) => Math.abs(v - heard[i]) <= 2),
    )?.name ?? 'un son inconnu';

  const heard: Heard[] = [];
  const byId = new Map<number, Heard>();
  await page.exposeFunction('tell', (id: number, state: State, samples?: Int16Array) => {
    if (samples) {
      byId.set(id, [nameOf(samples), state]);
      heard.push(byId.get(id)!);
      return;
    }
    const sound = byId.get(id);
    // La piste suivante vide aussi un lecteur qui avait fini.
    if (sound && sound[1] !== 'fini') sound[1] = state;
  });
  await page.addInitScript(ear);
  return heard;
}

export const names = (heard: readonly Heard[]) => heard.map(([name]) => name);

/** La liste est ici, pas dans la page : la relire souvent ne ralentit rien. */
export const soon = (read: () => unknown, message?: string) =>
  expect.poll(read, { message, intervals: [20], timeout: 10_000 });

/** Le WebKit de Playwright ne joue aucun son sous Windows. */
export const needSpeakers = async (page: Page) =>
  test.skip(!(await page.evaluate(() => 'AudioContext' in window)), 'ce navigateur ne joue aucun son ici');

/**
 * Sans sortie audio, Firefox laisse l'horloge de Web Audio à zéro : rien n'y finit jamais. Son
 * lecteur avance quand même. Les autres moteurs ne sautent pas : chez eux, ce serait une panne.
 */
export async function needAudioClock(page: Page, browserName: string): Promise<void> {
  if (browserName !== 'firefox') return;
  const runs = await page.evaluate(async () => {
    const context = new AudioContext();
    for (let i = 0; i < 100 && !context.currentTime; i++) await new Promise((done) => setTimeout(done, 50));
    return context.currentTime > 0;
  });
  test.skip(!runs, 'sans sortie audio, Firefox ne fait pas avancer Web Audio');
}
