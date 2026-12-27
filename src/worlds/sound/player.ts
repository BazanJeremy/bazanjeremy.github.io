/**
 * The sound of a world of the home page: a button, and one sound for each gesture.
 *
 * It is off until the visitor turns it on, then on from one page to the next. A gesture
 * is a box that gets ticked, here as in the stylesheets: a mouse, a finger and the space
 * bar all end in a `click` on that box, so a single listener hears the three of them.
 * Nothing listens to a pointer that only passes by.
 *
 * This text runs twice: in the page, and in a worker that computes the sounds ahead of
 * time. It is the only script of the site: see `invariants/zero-js`.
 */
import { RATE, type Samples } from './synth';

export interface Gesture {
  /** The box, or the button, that the gesture acts on. */
  readonly on: string;
  readonly sound: () => Samples;
  /** Set by measuring, so that no sound is louder than the others. */
  readonly volume: number;
  /** Unticking sounds too: a string rings each time. Otherwise it only cuts the sound. */
  readonly always?: boolean;
  /** Sounds as soon as it is pressed, for what the page shows while it is held. */
  readonly from?: 'press';
  /** Stops when it is let go. */
  readonly held?: boolean;
}

/** What the browser remembers when the sound is on: nothing at all when it is off. */
const KEY = 'world-sound';
/** Let go sooner, it was a click, and the sound goes to its end. In milliseconds. */
const A_CLICK = 300;
/** Left without an answer by the player, in milliseconds. */
const TOO_LONG = 2500;

/** A WAV file, written in an address: 16 bits, one channel. */
function track({ sound, volume }: Gesture): string {
  const samples = sound();
  // Silence around it: some phones eat the first and the last milliseconds.
  const before = 0.04 * RATE;
  const size = 2 * (before + samples.length + 0.12 * RATE);
  const file = new ArrayBuffer(44 + size);
  // "RIFF", "WAVE", "fmt " and "data", as numbers.
  const head = [0x46464952, 36 + size, 0x45564157, 0x20746d66, 16, 0x10001, RATE, 2 * RATE, 0x100002, 0x61746164, size];
  new Uint32Array(file, 0, 11).set(head);
  const data = new Int16Array(file, 44);
  samples.forEach((v, i) => (data[before + i] = Math.round(32767 * Math.fround(v * volume))));

  const bytes = new Uint8Array(file);
  let address = 'data:audio/wav;base64,';
  for (let i = 0; i < bytes.length; i += 8190) address += btoa(String.fromCharCode(...bytes.subarray(i, i + 8190)));
  return address;
}

/** Call it once, from the script that `Sound.astro` writes in the page. */
export function play(gestures: readonly Gesture[]): void {
  if (typeof document === 'undefined') {
    const page = self as unknown as { onmessage: (event: MessageEvent<number>) => void; postMessage(made: [number, string]): void };
    page.onmessage = ({ data: i }) => page.postMessage([i, track(gestures[i])]);
    return;
  }

  // The button waits in a template, and this very script comes right after it.
  const template = document.querySelector('template')!;
  const button = template.content.firstElementChild!;
  const { text } = template.nextElementSibling as HTMLScriptElement;
  const tracks: string[] = [];
  let on = false;
  let worker: Worker | undefined;

  // An `<audio>` player, and not Web Audio, which was silent on a real phone. Web Audio is
  // the rescue, for a browser that refuses the player: from then on, it plays everything.
  const player = new Audio();
  let context: AudioContext | undefined;
  let source: AudioBufferSourceNode | undefined;
  let playing: object | undefined;
  let patience = 0;

  const stop = () => {
    playing = undefined;
    clearTimeout(patience);
    player.pause();
    source?.stop();
    source = undefined;
  };

  const start = (i: number) => {
    stop();
    const mine = (playing = {});
    const rescue = () => {
      if (playing !== mine || !window.AudioContext) return;
      // Only once: to pause a player that gave no answer makes it refuse as well.
      playing = undefined;
      player.pause();
      context ??= new AudioContext();
      context.resume().catch(() => {});
      const samples = gestures[i].sound().map((v) => v * gestures[i].volume);
      source = context.createBufferSource();
      source.buffer = context.createBuffer(1, samples.length, RATE);
      source.buffer.copyToChannel(samples, 0);
      source.connect(context.destination);
      source.start();
    };
    if (context) return rescue();
    player.src = tracks[i] ??= track(gestures[i]);
    player.play().then(() => playing === mine && clearTimeout(patience), rescue);
    patience = window.setTimeout(rescue, TOO_LONG);
  };

  /** Computes the sounds beside the page. Without a worker, each one waits for its gesture. */
  const prepare = () => {
    // Safari: a sound that was asked for is heard, even on a phone set to silent.
    const { audioSession } = navigator as { audioSession?: { type: string } };
    if (audioSession) audioSession.type = 'playback';
    try {
      worker = new Worker(URL.createObjectURL(new Blob([text], { type: 'text/javascript' })));
      worker.onmessage = ({ data: [i, made] }: MessageEvent<[number, string]>) => (tracks[i] = made);
      for (const i of gestures.keys()) if (!tracks[i]) worker.postMessage(i);
    } catch {}
  };

  const turn = (value: boolean) => {
    on = value;
    button.setAttribute('aria-pressed', String(on));
    if (on) return prepare();
    stop();
    worker?.terminate();
  };

  /** Storage can be refused: the button then works for this page only. */
  const remembered = () => {
    try {
      return localStorage.getItem(KEY) === 'on';
    } catch {
      return on;
    }
  };
  const remember = () => {
    try {
      if (on) localStorage.setItem(KEY, 'on');
      else localStorage.removeItem(KEY);
    } catch {}
  };

  const find = (box: Element | null) => gestures.findIndex((gesture) => box?.matches(gesture.on));
  /** What is under the pointer, or has the focus: a label, or a box. */
  const spotOf = ({ target }: Event) => (target instanceof Element ? target.closest('label, input, button') : null);

  /** What is being pressed, when its sound did not wait for the click. */
  let pressed: { spot: Element; box: Element; held?: boolean; since: number } | undefined;

  const press = (event: Event) => {
    pressed = undefined;
    const spot = spotOf(event);
    const box = spot instanceof HTMLLabelElement ? spot.control : spot;
    const { from, held } = gestures[find(box)] ?? {};
    if (!on || !spot || !box || !from) return;
    pressed = { spot, box, held, since: event.timeStamp };
    if ((box as HTMLInputElement).checked) stop();
    else start(find(box));
  };
  const letGo = (event: Event) => {
    if (!pressed) return;
    // Let go somewhere else, even on another label of the same box, no click follows.
    const givenUp = spotOf(event) !== pressed.spot;
    if (givenUp || (pressed.held && event.timeStamp - pressed.since > A_CLICK)) stop();
    if (givenUp) pressed = undefined;
  };

  addEventListener('pointerdown', (event) => {
    // A finger may be about to scroll: its sound waits for the click.
    if (event.pointerType === 'mouse' && event.button === 0) press(event);
  });
  addEventListener('pointerup', letGo);
  addEventListener('keydown', (event) => {
    if (event.key === ' ' && !event.repeat) press(event);
  });
  addEventListener('keyup', (event) => {
    if (event.key === ' ') letGo(event);
  });
  addEventListener('click', ({ target }) => {
    // A label passes its click on to its box: only that second click counts.
    const box = (target as Element).closest<HTMLInputElement>('input, button');
    const i = find(box);
    if (!on || !box || i < 0) return;
    const sounded = pressed?.box === box;
    pressed = undefined;
    if (sounded) return;
    if (gestures[i].always || box.checked !== false) start(i);
    else stop();
  });

  button.addEventListener('click', () => {
    turn(!on);
    remember();
  });
  // Going back, the browser may show a page as it was left: the end of a sound must not
  // come out of it, and the button may have changed on another page.
  addEventListener('pagehide', stop);
  addEventListener('pageshow', () => remembered() !== on && turn(!on));

  template.replaceWith(button);
  if (remembered()) turn(true);
}
