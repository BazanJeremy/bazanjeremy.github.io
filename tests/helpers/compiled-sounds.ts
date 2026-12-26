/**
 * Le script d'un univers, compilé comme au build, et ses pistes calculées ici, sans
 * navigateur : hors d'une page, ce script se croit dans le calculateur que la page ouvre
 * à côté d'elle. On lui donne un numéro de geste, il rend un fichier WAV.
 */
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { scriptText } from '../../src/plugins/vite-script-text.mjs';
import { repoRoot } from '../fixtures/paths.ts';
import type { World } from '../fixtures/pages.ts';

export async function compiledSounds(world: World) {
  const { code, files } = await scriptText(join(repoRoot, 'src', 'worlds', world, 'sound.ts'));
  let made: [number, string] | undefined;
  const self: { onmessage?: (event: { data: number }) => void; postMessage: (message: [number, string]) => void } = {
    postMessage: (message) => (made = message),
  };
  runInNewContext(code, { self, btoa });

  return {
    /** Le texte écrit dans la page. */
    code,
    /** Les fichiers dont il est fait. */
    files,
    /** La piste d'un geste, par son numéro dans la table. */
    wav(i: number): Buffer {
      self.onmessage!({ data: i });
      return Buffer.from(made![1].split(',')[1], 'base64');
    },
  };
}
