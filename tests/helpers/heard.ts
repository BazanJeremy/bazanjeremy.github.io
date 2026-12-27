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
export type State = 'demandé' | 'joue' | 'coupé' | 'fini' | 'refusé';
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

interface Ear {
  tell(id: number, state: State, samples?: Int16Array): void;
  /** La vitesse des sons. Zéro, au départ : ils partent, puis restent figés. */
  speed?: number;
}

/**
 * Dans la page. Chaque son a son numéro : deux sons à la fois restent deux. Dès qu'il joue, un
 * son est figé : sur une machine lente, il finirait avant qu'un geste ait pu le couper.
 *
 * Muet, le lecteur de Firefox se passe de sortie audio. Sinon, sur une machine qui n'en a pas, il
 * annonce une erreur en plein son, puis une fausse fin.
 */
const ear = (mute: boolean) => {
  const page = window as unknown as Ear;
  const { tell } = page;

  window.Audio = new Proxy(Audio, {
    construct(Real) {
      const player = new Real();
      let id = 0;
      player.addEventListener('play', () => {
        const file = Uint8Array.from(atob(player.src.split(',')[1]), (c) => c.charCodeAt(0));
        player.playbackRate = 1;
        if (mute) player.volume = 0;
        tell((id = Math.random()), 'demandé', new Int16Array(file.buffer, 44));
      });
      player.addEventListener('playing', () => {
        player.playbackRate = page.speed ?? 0;
        tell(id, 'joue');
      });
      player.addEventListener('pause', () => player.ended || tell(id, 'coupé'));
      player.addEventListener('ended', () => tell(id, 'fini'));
      player.addEventListener('error', () => tell(id, 'refusé'));
      // Une nouvelle piste chasse l'ancienne, sans que le lecteur annonce de pause.
      player.addEventListener('emptied', () => tell(id, 'coupé'));
      return player;
    },
  });

  if (!window.AudioBufferSourceNode) return;
  const { start, stop } = AudioBufferSourceNode.prototype;
  const cut = new WeakSet<AudioScheduledSourceNode>();
  AudioBufferSourceNode.prototype.stop = function (...at) {
    cut.add(this);
    return stop.apply(this, at);
  };
  AudioBufferSourceNode.prototype.start = function (...at) {
    const buffer = this.buffer!;
    const id = Math.random();
    // Le même silence autour que dans une piste : 0,04 s avant, 0,12 s après.
    const samples = new Int16Array(1920 + buffer.length + 5760);
    buffer.getChannelData(0).forEach((v, i) => (samples[1920 + i] = Math.round(32767 * v)));
    this.playbackRate.value = page.speed ?? 0;
    tell(id, 'joue', samples);
    this.addEventListener('ended', () => tell(id, cut.has(this) ? 'coupé' : 'fini'));
    return start.apply(this, at);
  };
};

/** Là, et là seulement, un lecteur peut faire défaut sans que ce soit une panne du site. */
const unsure = new WeakSet<Page>();

/**
 * Les deux pannes vues dans Firefox, avec de bonnes pistes : le lecteur refuse, ou ne répond
 * rien. À poser avant l'oreille.
 */
export async function breakPlayer(page: Page, how: 'refuse' | 'ne répond pas'): Promise<void> {
  unsure.add(page);
  await page.route('**/jamais.wav', () => {});
  await page.addInitScript((refuses) => {
    const player = HTMLMediaElement.prototype;
    if (refuses) {
      player.play = function () {
        for (const name of ['play', 'error']) this.dispatchEvent(new Event(name));
        return Promise.reject(new DOMException('refusé', 'NotSupportedError'));
      };
      return;
    }
    // Il attend une piste qui n'arrive jamais, et croit tenir la bonne.
    const { set } = Object.getOwnPropertyDescriptor(player, 'src')!;
    let track = '';
    Object.defineProperty(player, 'src', {
      get: () => track,
      set(wanted: string) {
        track = wanted;
        set!.call(this, '/jamais.wav');
      },
    });
  }, how === 'refuse');
}

/**
 * À poser avant d'ouvrir la page. La liste se remplit au fil des sons, d'une page à l'autre.
 *
 * Un son doit sortir du lecteur : par Web Audio seul, un vrai téléphone restait muet. Firefox
 * laisse parfois tomber une bonne piste, et le site la joue alors par Web Audio : là, et quand
 * le test casse le lecteur, la piste perdue s'oublie. Ailleurs, le nom du son dit le détour.
 */
export async function listen(page: Page, ...homes: readonly SoundHome[]): Promise<Heard[]> {
  const tracks = (await Promise.all(homes.map((home) => (known[home.world] ??= tracksOf(home))))).flat();
  // Deux pas sur 32767 : un autre moteur peut arrondir autrement.
  const nameOf = (heard: Int16Array) =>
    tracks.find(
      ({ samples }) => samples.length === heard.length && samples.every((v, i) => Math.abs(v - heard[i]) <= 2),
    )?.name ?? 'un son inconnu';

  const heard: Heard[] = [];
  const byId = new Map<number, Heard>();
  const firefox = page.context().browser()?.browserType().name() === 'firefox';
  if (firefox) unsure.add(page);
  /** Personne ne l'a entendu. */
  const forget = (id: number) => {
    heard.splice(heard.indexOf(byId.get(id)!), 1);
    byId.delete(id);
  };
  let visit = 0;
  page.on('framenavigated', (frame) => void (frame === page.mainFrame() && visit++));
  await page.exposeFunction('tell', (id: number, state: State, samples?: Int16Array) => {
    if (samples) {
      const detour = state === 'joue' && !unsure.has(page) ? ', par Web Audio' : '';
      byId.set(id, [nameOf(samples) + detour, state]);
      heard.push(byId.get(id)!);
      // Le site laisse 2,5 s au lecteur, mais l'horloge de la page est arrêtée : on les lui rend. Un
      // son dont on a quitté la page ne répondra plus, et compte quand même.
      const here = visit;
      setTimeout(() => {
        if (!unsure.has(page) || visit !== here || byId.get(id)?.[1] !== 'demandé') return;
        forget(id);
        page.clock.runFor(3000).catch(() => {});
      }, 3000).unref();
      return;
    }
    const sound = byId.get(id);
    if (!sound) return;
    if (state === 'refusé' && sound[1] === 'demandé' && unsure.has(page)) forget(id);
    // La piste suivante vide aussi un lecteur qui avait fini, ou qui a cassé en plein son.
    else if (sound[1] !== 'fini' && sound[1] !== 'refusé') sound[1] = state;
  });
  await page.addInitScript(ear, firefox);
  return heard;
}

/** Les sons à venir ne sont plus figés : ils vont à leur fin, si rien ne les coupe. */
export const letPlay = (page: Page) => page.evaluate(() => void ((window as unknown as Ear).speed = 1));

export const names = (heard: readonly Heard[]) => heard.map(([name]) => name);

/** La liste est ici, pas dans la page : la relire souvent ne ralentit rien. */
export const soon = (read: () => unknown, message?: string) =>
  expect.poll(read, { message, intervals: [20], timeout: 10_000 });

/** Le WebKit de Playwright ne joue aucun son sous Windows. */
export const needSpeakers = async (page: Page) =>
  test.skip(!(await page.evaluate(() => 'AudioContext' in window)), 'ce navigateur ne joue aucun son ici');

/**
 * Sans sortie audio, Firefox laisse l'horloge de Web Audio à zéro : rien n'y finit jamais. Son
 * lecteur, muet, avance quand même. Les autres moteurs ne sautent pas : ce serait une panne.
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
