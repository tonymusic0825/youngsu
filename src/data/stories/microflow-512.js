// Case study for the 512px resolution fine-tune of MicroFlowDiT. Facts come
// from the MicroFlowDIT-180m repo (finetune/resolution_512/, microflowdit/model.py,
// scripts/generate_images.py), its README, and the fine-tune's TensorBoard log.
// Rewrite anything in your own voice.
//
// Before/after images are from ftvsorig/ in the repo: same prompt, same seed (1307).

import { ft512Losses } from './microflow-512-losses'

const DIR = 'images/microflow-512'

const resPairs = [
  ['mountain-peaks-on-a-sunny-day', 'Mountain peaks on a sunny day'],
  ['snowy-mountain-peaks-with-magical-lights', 'Snowy mountain peaks with magical lights'],
  ['ship-at-sea-during-a-thunderstorm', 'Ship at sea during a thunderstorm'],
  ['a-bright-night-street-with-christmas-lig', 'A bright night street with christmas lights'],
  ['mediterranean-view-on-a-sunny-day', 'Mediterranean view on a sunny day'],
].map(([slug, title]) => ({
  orig: `${DIR}/res-${slug}-before.webp`,
  recon: `${DIR}/res-${slug}-after.webp`,
  title,
}))

const stylePairs = [
  ['a-photograph-of-a-food-market-on-a-sunny', 'a photograph of a food market on a sunny day, sharp focus, DSLR'],
  ['an-oil-painting-of-a-food-market-on-a-su', 'an oil painting of a food market on a sunny day'],
  [
    'a-digital-painting-of-a-food-market-on-a',
    'a digital painting of a food market on a sunny day, smooth shading, soft lighting, highly detailed',
  ],
  [
    'a-gouache-illustration-of-a-food-market',
    'a gouache illustration of a food market on a sunny day, smooth flat colors, warm sunlight',
  ],
  ['an-anime-background-painting-of-a-food-m', 'an anime background painting of a food market on a sunny day, clean lines, soft colors'],
].map(([slug, title]) => ({
  orig: `${DIR}/style-${slug}-before.webp`,
  recon: `${DIR}/style-${slug}-after.webp`,
  title,
}))

export const microflow512 = {
  title: 'MicroFlowDiT: 256 → 512 Fine-tune',
  kicker: 'generative models · fine-tuning',
  tagline:
    'Teaching my from-scratch text-to-image model to paint at 4× the pixels, in under 10 hours on the same 12 GB GPU.',

  meta: [
    { label: 'Role', value: 'Solo: data, model changes, training, evaluation' },
    { label: 'Stack', value: 'Python, PyTorch, diffusers, transformers, HDF5' },
    { label: 'Data', value: '249,536 images at 512×512, one per prompt' },
    { label: 'Hardware', value: 'One RTX 5070 (12 GB VRAM)' },
  ],

  hero: {
    type: 'compare',
    command: 'python -m scripts.generate_images --res 512 --checkpoint checkpoints/ft512/latest.pt --seed 1307 -sd',
    pairs: resPairs,
    labels: ['Base model', 'Fine-tuned'],
    aspect: '1 / 1',
    boxWidth: 440,
    thumbCols: 5,
    listLabel: 'Prompts',
    metric: { value: '−16%', label: 'held-out validation loss at 512×512 (0.877 → 0.735)' },
    caption:
      'Drag across the image. Left of the line is the base model run directly at 512×512 with no training at that size; right is the fine-tuned model. Same prompt, same seed (1307), so both start from exactly the same noise.',
  },

  stats: [
    { value: '1,024', label: 'image tokens (4× the base)' },
    { value: '15.6K', label: 'optimizer steps' },
    { value: '≈9.6 h', label: 'of GPU time' },
    { value: '≈2.0M', label: 'images seen' },
  ],

  sections: [
    {
      id: 'why',
      title: 'Why fine-tune instead of retrain',
      blocks: [
        {
          type: 'p',
          text: 'The [base MicroFlowDiT](/projects/micro-flow-dit) learned to generate 256×256 images from scratch in about 49 hours of GPU time. The next step was 512×512. Training a second model at that size from scratch wasn’t realistic on one consumer GPU: every image becomes **1,024 tokens instead of 256**, and attention cost grows with the square of that.',
        },
        {
          type: 'p',
          text: 'But most of what the base model knows doesn’t depend on resolution: what a mountain looks like, how a prompt maps to a layout, how light falls on a street. So I started from its weights and trained only long enough for it to learn what detail looks like at the new scale. That took about **2 million images, against the 35.8 million** the base model saw.',
        },
      ],
    },
    {
      id: 'before',
      title: 'What goes wrong without training',
      blocks: [
        {
          type: 'p',
          text: 'The "before" images in the slider are the base model run directly at 512×512, with the two changes below already applied but no training at that size. The overall layout is roughly there, but the texture falls apart into smears and speckles. The model has never seen what a sail, a ridge or a street light looks like when it covers four times as many pixels.',
        },
      ],
    },
    {
      id: 'changes',
      title: 'Three changes to the model',
      blocks: [
        {
          type: 'p',
          text: '**1. A resolution-flexible model.** The base code had the 32×32 latent size hard-coded. `MicroFlowDiT(latent_size=...)` now takes 32 for 256 px or 64 for 512 px, and the patch grid, token count and output shape follow from it. Every learned weight has the same shape at either size, so the 256 checkpoint loads straight into the 512 model.',
        },
        {
          type: 'p',
          text: '**2. Positional-embedding interpolation.** The base model only ever saw positions 0 to 15 on its 16×16 token grid. A 32×32 grid with positions 0 to 31 would send it coordinates it has never seen. Instead, positions are scaled by 16/32, so the grid runs 0, 0.5, 1.0, … 15.5: the same range, just more finely spaced (the approach used by PixArt-α). At 256 the scale is exactly 1, so the base model behaves as before.',
        },
        {
          type: 'code',
          lang: 'python',
          caption: 'microflowdit/model.py: one new argument, one new line of scaling.',
          code: `def get_2d_sincos_pos_embed(embed_dim, grid_size, base_grid_size=16):
    """Generates a 2D sine-cosine positional embedding grid."""
    assert embed_dim % 4 == 0

    scale = base_grid_size / grid_size
    grid_h = torch.arange(grid_size, dtype=torch.float32) * scale
    grid_w = torch.arange(grid_size, dtype=torch.float32) * scale
    grid = torch.meshgrid(grid_h, grid_w, indexing="ij")
    ...`,
        },
        {
          type: 'p',
          text: '**3. A timestep shift, as in Stable Diffusion 3.** At higher resolution, neighbouring pixels are more alike, so the same amount of noise hides less of the image: a half-noised 512 image still gives away its layout. The fix is to push timesteps toward the noisy end with σ′ = s·σ / (1 + (s − 1)·σ), using s = √(1024 / 256) = **2**. The same shift is used in training and in sampling.',
        },
        {
          type: 'code',
          lang: 'python',
          caption: 'train_512_finetune.py: the shift, applied on top of the logit-normal sampling from pretraining.',
          code: `def shift_t(t, shift):
    """SD3-style timestep shift (t=0 noise, t=1 data). Same function as in generate_images.py."""
    sigma = 1.0 - t
    sigma = shift * sigma / (1.0 + (shift - 1.0) * sigma)
    return 1.0 - sigma


def sample_timesteps(b, device):
    """Logit-normal like pretraining, then shifted toward high noise for 512px."""
    return shift_t(torch.sigmoid(torch.randn(b, device=device)), TIMESTEP_SHIFT)`,
        },
        {
          type: 'table',
          head: ['Share of training samples', 'High noise (t < ⅓)', 'Mid', 'Low noise (t ≥ ⅔)'],
          rows: [
            ['Pretraining, no shift', '24%', '51%', '24%'],
            ['Fine-tune, shift 2', '**50%**', '42%', '**8%**'],
          ],
        },
        {
          type: 'callout',
          text: 'With the shift, half of all training samples are heavily noised, and the typical sample moves from t = 0.5 to t = 0.33. (These shares are computed from the sampling formula; they aren’t logged.)',
        },
      ],
    },
    {
      id: 'data',
      title: 'A cleaner dataset',
      blocks: [
        {
          type: 'p',
          text: 'The source dataset stores **4 images per prompt** in a row. For pretraining I used all of them. For the fine-tune, the downloader keeps only the first image of each block, which gives the most variety per gigabyte. It skips images smaller than 512 px instead of upscaling them, and centre-crops the rest to 512×512.',
        },
        {
          type: 'p',
          text: 'It also holds out about **1 in 500 prompts** for validation. The split is decided by an MD5 hash of the prompt text, so the same prompt always lands on the same side, and no near-duplicate of a validation image can leak into training. (In pretraining, the validation batch came from the training data; here it is properly held out.) The downloader and encoder can both be stopped and restarted at any point without losing or repeating data.',
        },
        {
          type: 'table',
          head: ['', 'Pretraining', 'Fine-tune'],
          rows: [
            ['Images', '1M at 256×256', '249,536 at 512×512'],
            ['Per prompt', 'all 4', '1'],
            ['Latent per image', '4×32×32', '4×64×64'],
            ['Validation', 'a batch of training data', '256 held-out images, split by prompt'],
          ],
        },
      ],
    },
    {
      id: 'training',
      title: 'Training setup',
      blocks: [
        {
          type: 'p',
          text: 'The fine-tune starts from the base model’s **EMA weights**, with a fresh optimizer. The learning rate is half of pretraining’s, with a short warmup, because the goal is to adjust a model that already works, not to relearn it. To keep 1,024 tokens inside 12 GB, the micro-batch drops to 8 and gradient accumulation goes up to 16, so each optimizer step still sees 128 images.',
        },
        {
          type: 'table',
          head: ['Setting', 'Pretraining (256)', 'Fine-tune (512)'],
          rows: [
            ['Start from', 'random weights', 'EMA weights of the 256 model'],
            ['Peak learning rate', '1e-4', '**5e-5**'],
            ['Warmup', '2,000 steps', '**500** steps'],
            ['Batch', '16 × 8 = 128', '**8 × 16** = 128'],
            ['EMA decay', '0.9999', '**0.9995**'],
            ['Timestep shift', '1 (none)', '**2**'],
            ['Optimizer steps', '280,000', '**15,592** (8 epochs × 1,949)'],
            ['Speed', '≈1.6 steps/s', '≈0.45 steps/s'],
            ['GPU time', '≈49 h', '**≈9.6 h**, one uninterrupted session'],
          ],
        },
        {
          type: 'p',
          text: 'The EMA decay is lower because 0.9999 averages over roughly the last 10,000 steps, which is most of this fine-tune; the average would still have looked mostly like the 256 model at the end. Validation runs every 250 steps on **both** the active and the EMA model, split into high, mid and low noise, and once at step 0, so every curve starts from the "before" value.',
        },
      ],
    },
    {
      id: 'curves',
      title: 'Where the improvement came from',
      blocks: [
        {
          type: 'chart',
          data: ft512Losses,
          cap: 5,
          xLabel: 'steps',
          formatX: (k) => (k >= 1 ? `${+k.toFixed(1)}k` : `${Math.round(k * 1000)}`),
          series: [
            { key: 'low', label: 'Low noise (detail)', color: '#f2b35b', labelDy: 4 },
            { key: 'mid', label: 'Mid noise', color: '#8b7cff', labelDy: -6 },
            { key: 'high', label: 'High noise (layout)', color: '#94a3b8', labelDy: 4 },
            { key: 'all', label: 'Overall', color: '#5cc8ff', bold: true, labelDy: 14 },
          ],
          caption:
            'Held-out validation loss of the EMA model at 512×512, from the fine-tune’s TensorBoard log. Step 0 is the base model before any 512 training. Switch to "Zoom on end" to see how flat the rest of the run is.',
        },
        {
          type: 'table',
          head: ['Noise level', 'Before (step 0)', 'After (step 15,500)', 'Change'],
          rows: [
            ['High noise: layout', '0.620', '0.575', '−7%'],
            ['Mid noise', '0.911', '0.742', '−19%'],
            ['Low noise: fine detail', '1.099', '0.887', '−19%'],
            ['**Overall**', '**0.877**', '**0.735**', '**−16%**'],
          ],
        },
        {
          type: 'list',
          items: [
            '**Almost all of it happened in the first 500 steps.** About 70% of the total drop came in the first 250 steps and about 95% by step 500, while the learning rate was still warming up. The base model mostly needed recalibrating to the new resolution, not new knowledge. Samples from epoch 4 and epoch 8 look practically the same, so the run could have stopped much earlier.',
            '**Layout was already there; texture was the problem.** High-noise loss, which reflects composition, barely moved (−7%) and was flat for the second half of the run. Mid- and low-noise loss, which reflect detail, dropped about 19% each. That matches the slider: same layout, much sharper detail.',
            '**No overfitting.** The held-out loss never rose by more than a few ten-thousandths between checks and finished at its lowest value.',
          ],
        },
        {
          type: 'callout',
          text: 'Low-noise loss improved the most even though the shift left only 8% of training samples in that range. One likely reason: what the model learned at the noisier steps carried over to the cleaner ones.',
        },
      ],
    },
    {
      id: 'logs',
      title: 'What the logs showed afterwards',
      blocks: [
        {
          type: 'p',
          text: '**The EMA model and the active model ended up identical.** Across all 63 validation checks, their losses never differed by more than 0.0007. With the learning rate this low and the run this short, the raw weights were already as smooth as an average of them would be. In pretraining, EMA made a visible difference; here it was a safety net that wasn’t needed.',
        },
        {
          type: 'p',
          text: '**Training and validation loss can’t be compared directly.** The training loss (about 0.66 at the end) is lower than the validation loss (0.735), but that isn’t a sign of a gap between them: training draws shifted timesteps, half of them in the easy high-noise range, while validation spreads its timesteps evenly from 0 to 1.',
        },
      ],
    },
    {
      id: 'style',
      title: 'An unexpected result: style control',
      blocks: [
        {
          type: 'p',
          text: 'The fine-tune also made the model much better at **following a style in the prompt**. In the slider below, only the style words change: same subject, same seed. The base model (at its native 256×256, enlarged to match) renders oil painting, digital painting, gouache and anime almost identically, as one generic painted look. The fine-tuned model separates them: brush strokes for oil, smooth shading for digital painting, flat colours for gouache, clean lines for anime, and a realistic photo with shallow depth of field for "photograph".',
        },
        {
          type: 'compare',
          command: 'python -m scripts.generate_images --res 512 --seed 1307 -sd',
          pairs: stylePairs,
          labels: ['Base (256)', 'Fine-tuned'],
          aspect: '1 / 1',
          boxWidth: 440,
          thumbCols: 5,
          listLabel: 'Styles',
          caption:
            'Same seed (1307) and subject, five styles. The base model’s 256×256 outputs are enlarged to 512 for the comparison, so they are softer partly because of the lower resolution.',
        },
        {
          type: 'p',
          text: 'There’s a practical lesson in this too. The Midjourney training data mixes photos, digital art and paintings. With no style in the prompt, the model picks one per seed, so some images come out painterly and others clean. Naming a style ("a photograph of …", "a digital painting of …") gives much more consistent results.',
        },
      ],
    },
    {
      id: 'cities',
      title: 'One word, six cities',
      blocks: [
        {
          type: 'p',
          text: 'Another way to test how well the fine-tuned model follows a prompt: keep everything else fixed and change a single word. Each image below comes from a two-word prompt, “*___* city”, with the same seed (1307) at 512×512.',
        },
        {
          type: 'viewer',
          command: 'python -m scripts.generate_images --res 512 --checkpoint checkpoints/ft512/latest.pt --seed 1307 -sd',
          listLabel: 'City types',
          items: [
            ['peaceful', 'Peaceful city'],
            ['cyberpunk', 'Cyberpunk city'],
            ['steampunk', 'Steampunk city'],
            ['biopunk', 'Biopunk city'],
            ['nordic', 'Nordic city'],
            ['oasis', 'Oasis city'],
          ].map(([slug, title]) => ({ src: `${DIR}/city-${slug}.webp`, title, alt: `Generated image: ${title.toLowerCase()}` })),
          caption: 'Fine-tuned model at full 512×512, seed 1307. Only the first word of the prompt changes. Use the arrows, the thumbnails or the arrow keys to switch.',
        },
        {
          type: 'p',
          text: 'One adjective changes the architecture, the palette and even the climate. **Nordic** brings snow, steep gabled houses and mountains; **oasis** turns the city into sandstone and domes around a pool of water; **steampunk** fills it with brass, clock faces and lamplight; **cyberpunk** stacks dark towers full of lit windows. **Biopunk** is the miss: it comes out as a green-tinted city with none of the organic, grown architecture the word implies, possibly because the word is rare in the training captions.',
        },
      ],
    },
    {
      id: 'next',
      title: 'Limits and what’s next',
      blocks: [
        {
          type: 'p',
          text: 'Small details such as faces, hands and distant people are still rough. That’s expected for a 180M-parameter model working through a 4-channel SD VAE, and more fine-tuning at the same size won’t fix it. The next stages on the roadmap target other things:',
        },
        {
          type: 'list',
          items: [
            '**Reflow / step distillation:** a flow-matching fine-tune that straightens the paths from noise to image, so the same quality takes far fewer sampling steps than the current 80 Heun steps (about 318 model calls per image with guidance).',
            '**Quality-tuning** on a smaller, curated set of sharp images.',
            '**Preference tuning** with Diffusion-DPO.',
            'Releasing the weights on the Hugging Face Hub.',
          ],
        },
      ],
    },
  ],
}
