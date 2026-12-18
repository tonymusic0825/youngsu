// Case study for MicroFlowDiT. Facts come from the repo's code (model.py,
// train.py, prepare_data.py, generate_images.py) and its TensorBoard logs
// (checkpoints/logs), checked against the README. Rewrite anything in your
// own voice.
//
// The player uses the real GIFs in generated/: generate_images.py -s saved one
// frame per Heun step (steps=80, cfg=5.0, so 81 frames from t = 0 to t = 1).
// Every 4th frame is kept here, so frame j shows t = j / 20.

import { microflowLosses } from './microflow-losses'

const prompts = [
  ['a-sunny-street-in-the-summer', 'A sunny street in the summer', 'sunny street'],
  ['a-dark-street-on-a-snowy-winter', 'A dark street on a snowy winter', 'snowy street'],
  ['a-bright-night-street-with-christmas-lights', 'A bright night street with christmas lights', 'christmas lights'],
  ['very-plain-old-street-during-the-day', 'Very plain old street during the day', 'plain old street'],
  ['a-food-market-on-a-rainy-day', 'A food market on a rainy day', 'rainy market'],
  ['a-mediterranean-view', 'A mediterranean view', 'mediterranean'],
  ['mountain-peaks-on-a-sunny-day', 'Mountain peaks on a sunny day', 'mountain peaks'],
  ['mountain-peaks-with-a-waterfall-on-a-sunny-day', 'Mountain peaks with a waterfall on a sunny day', 'waterfall'],
  ['a-mysterious-magical-mountain-view-with-christma', 'A mysterious magical mountain view with christmas …', 'magical mountain'],
  ['a-floating-island-in-the-sky', 'A floating island in the sky', 'floating island'],
  ['a-floating-sky-castle-on-an-island-in-the-sky', 'A floating sky castle on an island in the sky', 'sky castle'],
  ['ship-at-sea-during-a-thunderstorm', 'Ship at sea during a thunderstorm', 'ship in a storm'],
].map(([slug, text, short]) => ({ slug, text, short }))

const DIR = 'images/microflow'

export const microFlowDit = {
  title: 'MicroFlowDiT',
  kicker: 'generative models',
  tagline:
    'A 180M-parameter text-to-image Diffusion Transformer, trained from scratch with rectified flow matching on a single 12 GB consumer GPU.',

  meta: [
    { label: 'Role', value: 'Solo: data pipeline, model, training, sampling' },
    { label: 'Stack', value: 'Python, PyTorch, diffusers, transformers, HDF5' },
    { label: 'Data', value: '1M image–caption pairs (Midjourney v6, 256×256)' },
    { label: 'Hardware', value: 'One RTX 5070 (12 GB VRAM)' },
  ],

  hero: {
    type: 'flow',
    dir: DIR,
    prompts,
    frames: 21,
    fps: 8,
    command: 'python generate_images.py -s',
    settings: 'Heun · 80 steps · CFG 5.0 · EMA weights',
    caption:
      'Pick a prompt and watch the image form, or drag the slider from noise to image. Every frame is real output, saved by the model while it generated that prompt. The first frames look patterned rather than like static because each one is the noisy latent decoded by the VAE.',
  },

  stats: [
    { value: '≈180M', label: 'parameters' },
    { value: '280K', label: 'optimizer steps' },
    { value: '≈49 h', label: 'of GPU time' },
    { value: '35.8M', label: 'images seen' },
  ],

  sections: [
    {
      id: 'idea',
      title: 'From digits to prompts',
      blocks: [
        {
          type: 'p',
          text: '[MNIST Diffusion](/projects/mnist-diffusion) taught me the mechanics of diffusion on 28×28 digits, with a label as the only condition. MicroFlowDiT is the step up: type any sentence and get a 256×256 image back. Everything between the raw dataset and the final pixels is in the repo, written and trained by me: downloading the data, pre-encoding it, the transformer itself, the training loop and the sampler.',
        },
        {
          type: 'p',
          text: 'The constraint was hardware. One consumer card with 12 GB of memory had to hold the model, its optimizer state and its activations, so most of the design choices below are about getting a real text-to-image model to fit and train in a few days.',
        },
      ],
    },
    {
      id: 'pipeline',
      title: 'Doing the expensive work once',
      blocks: [
        {
          type: 'p',
          text: 'The transformer never sees pixels or raw text. Two frozen models translate for it: the **Stable Diffusion VAE** (`sd-vae-ft-mse`) squeezes each 256×256 image into a 4×32×32 latent, and **CLIP ViT-L/14** turns each caption into 77 tokens of 768 numbers. Both are frozen, so their outputs never change, and running them every epoch would be wasted work.',
        },
        {
          type: 'p',
          text: '`prepare_data.py` runs both encoders over the whole dataset once, in fp16, and writes the results to a single LZF-compressed HDF5 file. Training then just streams tensors off disk. The trade-off is space: each sample is about 134 KB before compression, mostly the text tokens, so a million samples is well over 100 GB.',
        },
        {
          type: 'table',
          head: ['Stage', 'Script', 'Output'],
          rows: [
            ['Download', '`dl_data.py`', '1M JPEGs and their captions'],
            ['Encode', '`prepare_data.py`', 'Latents (4×32×32) and text tokens (77×768) in HDF5'],
            ['Train', '`train.py`', 'Checkpoints with model and EMA weights'],
            ['Sample', '`generate_images.py`', 'An interactive prompt loop and the GIFs above'],
          ],
        },
      ],
    },
    {
      id: 'architecture',
      title: 'The transformer',
      blocks: [
        {
          type: 'p',
          text: 'MicroFlowDiT is a **Diffusion Transformer**. It cuts the 32×32 latent into 2×2 patches, which gives a sequence of 256 tokens, adds fixed 2D sine-cosine position embeddings, and passes them through 12 transformer blocks. Each block does three things: self-attention between the image patches, **cross-attention** from the patches to the CLIP text tokens (this is how the prompt steers the image), and an MLP.',
        },
        {
          type: 'p',
          text: 'The timestep reaches every block through **adaptive LayerNorm**. A small network turns *t* into nine vectors per block: a shift, a scale and a gate for each of the three sub-layers. The layer that produces them starts at zero, so every block begins training as an identity function and learns how much to contribute. The final projection is zero-initialised too.',
        },
        {
          type: 'code',
          lang: 'python',
          caption: 'model.py: one DiT block. adaLN supplies shift, scale and gate for each sub-layer.',
          code: `def forward(self, x, c, text_tokens, mask=None):
    (
        shift_msa, scale_msa, gate_msa,
        shift_cross, scale_cross, gate_cross,
        shift_mlp, scale_mlp, gate_mlp
    ) = self.adaLN_modulation(c).chunk(9, dim=1)

    # Modulated Self-Attention
    normed = modulate(self.norm1(x), shift_msa, scale_msa)
    attn_out, _ = self.attn(normed, normed, normed, need_weights=False)
    x = x + gate_msa.unsqueeze(1) * attn_out

    # Modulated Cross-Attention
    normed = modulate(self.norm2(x), shift_cross, scale_cross)
    cross_out, _ = self.cross_attn(
        query=normed,
        key=text_tokens,
        value=text_tokens,
        key_padding_mask=(~mask.bool() if mask is not None else None),
        need_weights=False)
    x = x + gate_cross.unsqueeze(1) * cross_out

    # Modulated MLP
    normed = modulate(self.norm3(x), shift_mlp, scale_mlp)
    mlp_out = self.mlp(normed)
    x = x + gate_mlp.unsqueeze(1) * mlp_out

    return x`,
        },
        {
          type: 'table',
          head: ['Part', 'Setting', 'Parameters'],
          rows: [
            ['Patch embedding', '2×2 patches → 256 tokens of width 768', '≈13K'],
            ['Timestep embedding', 'Sinusoidal features → 2-layer MLP', '≈1.2M'],
            ['DiT blocks', '12 blocks, 12 heads, MLP ratio 4', '≈177M (14.76M each)'],
            ['… of which adaLN', '9 × 768 modulation values per block', '≈5.3M per block'],
            ['Final layer', 'adaLN + linear back to 2×2×4 patch values', '≈1.2M'],
            ['**Total**', '', '**≈179.5M**'],
          ],
        },
        {
          type: 'callout',
          text: 'More than a third of each block (5.3M of 14.76M parameters) is the adaLN layer, a big share for a model this size. It is the same design as the original DiT paper, and it is the first place I would look to save memory.',
        },
      ],
    },
    {
      id: 'flow',
      title: 'Rectified flow instead of noise prediction',
      blocks: [
        {
          type: 'p',
          text: 'MNIST Diffusion used the classic DDPM recipe: predict the noise, then remove it over 1,000 small steps. Here I used **rectified flow matching**, the formulation behind Stable Diffusion 3. Draw a straight line from a noise sample (*t* = 0) to a real latent (*t* = 1). The model sees a point on that line and learns to predict the **velocity**, which is just the direction of the line: image minus noise.',
        },
        {
          type: 'p',
          text: 'Two details matter. Timesteps are drawn from a **logit-normal** distribution (a sigmoid of a normal sample), so training spends more time around the middle of the path, where structure and detail are decided, and less at the trivial ends. And 10% of the time the caption is swapped for the embedding of an empty prompt, so the same network also learns an unconditional model. That is what makes classifier-free guidance possible later.',
        },
        {
          type: 'code',
          lang: 'python',
          caption: 'train.py: the whole training objective.',
          code: `def compute_flow_matching_loss(
    model, x1, text_tokens, attention_mask, uncond_tokens, uncond_mask, device
):
    b = x1.shape[0]
    x0 = torch.randn_like(x1)
    t = sample_timesteps(b, device)          # sigmoid(randn): logit-normal
    t_expand = t[:, None, None, None]
    xt = (1.0 - t_expand) * x0 + t_expand * x1
    target_v = x1 - x0

    drop = torch.rand(b, device=device) < CFG_DROPOUT

    if drop.any():
        text_tokens = text_tokens.clone()
        attention_mask = attention_mask.clone()
        text_tokens[drop] = uncond_tokens.expand(b, -1, -1)[drop]
        attention_mask[drop] = uncond_mask.expand(b, -1)[drop]

    predicted_v = model(xt, t, text_tokens, attention_mask)
    return F.mse_loss(predicted_v, target_v)`,
        },
      ],
    },
    {
      id: 'training',
      title: 'Fitting it on one GPU',
      blocks: [
        {
          type: 'p',
          text: 'The run used micro-batches of 16 to stay inside 12 GB. Gradients are accumulated over 8 micro-batches, so each optimizer step sees **128 images**. The forward pass runs under **bf16 autocast** and the model is compiled with `torch.compile`. AdamW (β = 0.9, 0.95) applies weight decay to weight matrices only; the learning rate warms up over 2,000 steps to 1e-4 and then follows a cosine down to 1e-5; gradients are clipped at 1.0. An **exponential moving average** of the weights is kept alongside the model, and that EMA copy is what generates images.',
        },
        {
          type: 'p',
          text: 'Checkpoints hold the model, the EMA weights, the optimizer and the random-number-generator states, and are written every 1,000 steps. That mattered: the run was stopped and **resumed 9 times** over four days, and each restart picked up where it left off.',
        },
        {
          type: 'table',
          head: ['', 'Value'],
          rows: [
            ['Dataset', '1M pairs from `brivangl/midjourney-v6-llava`'],
            ['Effective batch', '16 × 8 accumulation = 128'],
            ['Optimizer steps', '280,000 (35 epochs of ≈7,812 steps)'],
            ['Images seen', '≈35.8M'],
            ['GPU time', '≈49 h across 10 sessions (≈1.6 steps/s, ≈200 images/s)'],
            ['Final loss', 'training ≈0.81 (5k-step average), validation ≈0.78'],
            ['PC Specs', 'RTX 5070 (12GB VRAM) · 9800X3D · 32GB DDR5 @ 6000'],
          ],
        },
        {
          type: 'chart',
          data: microflowLosses,
          cap: 5,
          xLabel: 'steps',
          formatX: (k) => (k >= 1 ? `${Math.round(k)}k` : `${Math.round(k * 1000)}`),
          series: [
            { key: 'val', label: 'Validation (per session)', color: '#8b7cff', labelDy: 14 },
            { key: 'train', label: 'Training (5k-step average)', color: '#5cc8ff', bold: true, labelDy: -6 },
          ],
          caption:
            'Loss over the run, read straight from the TensorBoard logs. The validation line breaks at every resume, because each restart drew a different validation batch (see below), so only the drops inside one segment can be compared.',
        },
      ],
    },
    {
      id: 'troubles',
      title: 'Problems I had to solve',
      blocks: [
        {
          type: 'p',
          text: 'The final setup didn’t work the first time. Three problems shaped it, and each one shows up as a line in `train.py` today.',
        },
        {
          type: 'p',
          text: '**Training blew up without gradient clipping.** My early runs looked fine for a couple of epochs and then started to diverge, with the loss climbing instead of settling. The problem was a few very large gradient updates knocking the model off course. Clipping the gradient norm at 1.0 caps how far any single step can move the weights, and after I added it, training stayed stable for the rest of the run.',
        },
        {
          type: 'p',
          text: '**The images were too blurry until I added EMA.** Even after about 10 epochs, samples were soft and lacked detail. Reading up on how DiT and Stable Diffusion are trained led me to an **exponential moving average** of the weights: a second copy of the model that slowly follows the trained one and averages out the noise of individual updates. Sampling from the EMA weights instead of the raw ones made the images noticeably sharper.',
        },
        {
          type: 'p',
          text: '**250K images wasn’t enough.** My first attempt trained on 250,000 image–caption pairs, and the model seemed to overfit far too quickly. I scaled the dataset up to **1 million** pairs. Pre-encoding everything into one HDF5 file kept the larger dataset manageable, since training never has to touch the original images.',
        },
        {
          type: 'callout',
          text: 'Each fix came from watching how training failed (divergence, blur, overfitting) and finding the standard tool for that failure, rather than adding every trick up front.',
        },
      ],
    },
    {
      id: 'logs',
      title: 'What the logs told me afterwards',
      blocks: [
        {
          type: 'p',
          text: 'Going back through the logs for this write-up turned up two things the training printout never showed.',
        },
        {
          type: 'p',
          text: '**The “fixed” validation batch was not fixed across restarts.** Validation is meant to use the same batch, noise and timesteps every time, so it gives a smoother signal than the training loss. But the batch is drawn when the script starts, *after* the saved random state is restored, so every resume picked a different batch. The jumps in the purple line (up by 0.04 at step 109.5k, down by 0.02 at 245k) line up exactly with the resumes, and the batch also comes from the training data rather than a held-out split. The fix is to draw the batch once from a held-out set with its own seeded generator and save it with the checkpoint.',
        },
        {
          type: 'p',
          text: '**The schedule changed in the last session.** The first nine sessions ran with a 40-epoch cosine schedule. The final one, from step 245,000, was started with 35 epochs, so the learning rate dropped from 2.0e-5 to 1.2e-5 at the restart and reached its floor at step 273,420. A resume from a mid-epoch checkpoint also replays the start of that epoch, which is why 35 epochs took 280,000 steps instead of 273,420. After the floor, the cosine began to climb again, because the progress value isn’t clamped at 1.',
        },
        {
          type: 'callout',
          text: 'None of this changes the images, which look good, but it does change how much the validation curve can be trusted. Being able to explain every bump in your own training curve is the habit I took from this project.',
        },
      ],
    },
    {
      id: 'sampling',
      title: 'Sampling: following the flow',
      blocks: [
        {
          type: 'p',
          text: 'To generate, the model starts from Gaussian noise at *t* = 0 and integrates its own velocity field to *t* = 1 with **Heun’s method**, a second-order ODE solver: take an Euler step, look at the velocity at the end of it, and use the average of the two. Every velocity is **classifier-free guided**: the model runs with the prompt and with the empty prompt, and the difference is scaled up (×5 for the samples here). That makes four forward passes per step, and two on the last step, which is plain Euler.',
        },
        {
          type: 'code',
          lang: 'python',
          caption: 'generate_images.py: Heun steps with classifier-free guidance.',
          code: `for step in range(args.steps):
    t_val = step / args.steps
    t_next_val = (step + 1) / args.steps
    ...
    v_cond_1 = model(latents, t_tensor, cond_embed, cond_mask)
    v_uncond_1 = model(latents, t_tensor, uncond_embed, uncond_mask)
    v_1 = v_uncond_1 + args.cfg * (v_cond_1 - v_uncond_1)

    if step == args.steps - 1:
        latents = latents + v_1 * dt
    else:
        latent_temp = latents + v_1 * dt
        v_cond_2 = model(latent_temp, t_next_tensor, cond_embed, cond_mask)
        v_uncond_2 = model(latent_temp, t_next_tensor, uncond_embed, uncond_mask)
        v_2 = v_uncond_2 + args.cfg * (v_cond_2 - v_uncond_2)

        v_heun = (v_1 + v_2) / 2.0
        latents = latents + v_heun * dt`,
        },
        {
          type: 'image',
          src: `${DIR}/trajectory.webp`,
          alt: 'Six frames of one generation, from noisy patterns at t = 0 to a floating sky castle at t = 1',
          caption:
            '“A floating sky castle on an island in the sky” at six points along the path. The castle’s outline shows up around t = 0.6, and the last stretch of the path sharpens the detail.',
        },
      ],
    },
    {
      id: 'results',
      title: 'Results',
      blocks: [
        {
          type: 'gallery',
          aspect: '1 / 1',
          items: prompts.map((p) => ({ src: `${DIR}/${p.slug}-final.webp`, title: p.text, alt: `Generated image: ${p.text}` })),
          caption: 'All twelve sample prompts from the README, final frames. Same settings as the player: EMA weights, 80 Heun steps, guidance 5.0.',
        },
        {
          type: 'p',
          text: 'For a model trained from scratch in about two days of GPU time, it handles scenes well: streets, weather, lighting and landscapes all follow the prompt, and the style follows the Midjourney data it learned from. Fine structure is where it falls short. Buildings and ships are convincing at a glance but lose coherence up close, which is what you would expect from a 180M-parameter model at 256×256.',
        },
      ],
    },
    {
      id: 'next',
      title: 'What I would do next',
      blocks: [
        {
          type: 'list',
          items: [
            'Fix the validation batch: held out, seeded on its own, and saved with the checkpoint.',
            'Keep the EMA copy in fp32. In bf16, small updates are rounded away.',
            'Scale *t* (e.g. ×1000) before the sinusoidal timestep embedding, as DiT does. With *t* in [0, 1], most of the frequencies barely change.',
            'Clamp the cosine schedule at its floor, and resume mid-epoch without replaying data.',
            'Measure quality with FID or CLIP score instead of by eye, and compare checkpoints with `compare_epochs.py` on the same noise.',
            'Train for much longer. I stopped once general scenery outputs looked good, but close-ups of animals and people still come out with the correct structural parts but smeared together, a sign the model is under-trained on fine detail.',
          ],
        },
      ],
    },
  ],
}
