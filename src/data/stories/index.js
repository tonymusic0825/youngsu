// Case studies, keyed by the project's `id` in projects.js.
// A project with an entry here opens its story page at /projects/<id>;
// projects without one still link straight to GitHub.
//
// To add a story: copy nanostory.js, edit it, and add it below.

import { nanostory } from './nanostory'
import { mnistDiffusion } from './mnist-diffusion'
import { snakeAi } from './snake-ai'
import { vqvaeHipmri } from './vqvae-hipmri'
import { elgis } from './elgis'
import { csse2310 } from './csse2310'
import { microFlowDit } from './micro-flow-dit'
import { microflow512 } from './microflow-512'

export const stories = {
  nanostory,
  'mnist-diffusion': mnistDiffusion,
  'snake-ai': snakeAi,
  'vqvae-hipmri': vqvaeHipmri,
  elgis,
  csse2310,
  'micro-flow-dit': microFlowDit,
  'microflow-512': microflow512,
}

export const hasStory = (id) => Object.hasOwn(stories, id)
