// Case study for MNIST-Diffusion. Facts come from the repo's README and code
// (diffusion.py, model_cond.py, train_cond.py, sample_cond.py).
// Rewrite anything in your own voice.
//
// The player uses real frames from the README GIFs: sample_cond.py saved one
// frame every 10 steps (t = 990 … 0); every second one is kept here, so
// frame j shows step t = 980 − 20j.

const frames = {
  sprite: 'images/mnist-diffusion/frames.webp',
  frames: 50,
  timestep: (j) => 980 - 20 * j,
}

export const mnistDiffusion = {
  title: 'MNIST Diffusion',
  kicker: 'generative models',
  tagline:
    'A conditional diffusion model, built from scratch in PyTorch, that turns pure noise into whichever handwritten digit you ask for.',

  meta: [
    { label: 'Role', value: 'Solo: model, training, sampling' },
    { label: 'Stack', value: 'Python, PyTorch' },
    { label: 'Data', value: 'MNIST (60,000 handwritten digits)' },
  ],

  hero: {
    type: 'diffusion',
    ...frames,
    startDigit: 3,
    caption:
      "Pick a digit and watch it form, or drag the slider through the steps. Every frame is real output from the model, saved while it generated each digit.",
  },

  stats: [
    { value: '≈563K', label: 'parameters' },
    { value: '1,000', label: 'denoising steps' },
    { value: '10', label: 'digits on demand' },
    { value: '28×28', label: 'pixels per image' },
  ],

  sections: [
    {
      id: 'idea',
      title: 'From random digits to digits on demand',
      blocks: [
        {
          type: 'p',
          text: 'A diffusion model learns to create images by learning to remove noise. During training it takes a real image, buries it under a random amount of Gaussian noise, and learns to predict exactly which noise was added. To generate, it starts from pure static and removes noise one small step at a time until an image is left.',
        },
        {
          type: 'p',
          text: "My first version was **unconditional**. It learned to draw convincing digits, but it chose which digit itself, so every run produced a random number. I rebuilt it as a **conditional** model that takes the digit you want as an extra input, which is what you're controlling above.",
        },
      ],
    },
    {
      id: 'noise',
      title: 'Adding noise',
      blocks: [
        {
          type: 'p',
          text: 'Images are scaled to the range −1 to 1 to match the noise. The amount of noise added at each step, β, rises linearly from 0.0001 to 0.02 over **1,000 steps**. The useful trick is that you never have to simulate those steps one by one: a closed-form formula jumps straight from a clean image to any step t.',
        },
        {
          type: 'code',
          file: 'diffusion.py',
          code: `self.beta = torch.linspace(1e-4, 0.02, T)
self.alpha = 1.0 - self.beta
self.alpha_cumprod = torch.cumprod(self.alpha, dim=0)

# Jump straight to step t:  x_t = √ᾱ·x₀ + √(1 − ᾱ)·ε
acp = self.alpha_cumprod[t].view(-1, 1, 1, 1)
noisy = torch.sqrt(acp) * x + torch.sqrt(1 - acp) * noise`,
        },
      ],
    },
    {
      id: 'model',
      title: 'The model: a conditional U-Net',
      blocks: [
        {
          type: 'p',
          text: 'The network that predicts the noise is a **U-Net**. It shrinks the image from 28×28 to 14×14 to 7×7 while growing the channels from 32 to 64 to 128, then expands back. Each level has two convolution blocks (convolution, BatchNorm, SiLU), and **skip connections** carry the encoder\'s features across to the decoder to restore fine detail lost in pooling.',
        },
        {
          type: 'table',
          head: ['Setting', 'Value'],
          rows: [
            ['Input', '28×28 greyscale'],
            ['Resolutions', '28 → 14 → 7 → 14 → 28'],
            ['Channels', '32 / 64 / 128'],
            ['Bottleneck attention', '4 heads over 7×7 = 49 positions'],
            ['Activations', 'SiLU'],
            ['Parameters', '≈563K'],
          ],
        },
        {
          type: 'p',
          text: "A 3×3 convolution only sees its immediate neighbours. At the 7×7 bottleneck I added **multi-head self-attention**, which lets every position look at every other one, so the model can relate distant parts of a digit, like the top and bottom loops of an 8.",
        },
      ],
    },
    {
      id: 'conditioning',
      title: 'Telling it which digit to draw',
      blocks: [
        {
          type: 'p',
          text: 'The network needs two extra pieces of information: **when** it is in the process, and **what** it\'s drawing. The timestep goes through Transformer-style sinusoidal embeddings and a small MLP. The digit goes through a learned lookup table, `nn.Embedding(10, 32)`. The two vectors are added together into one signal.',
        },
        {
          type: 'code',
          file: 'model_cond.py',
          code: `t_emb = self.time_mlp(t)        # when: sinusoidal timestep → MLP
c_emb = self.class_emb(labels)  # what: a learned vector per digit
emb = t_emb + c_emb             # one signal for every block`,
        },
        {
          type: 'p',
          text: 'Every convolution block in the U-Net, on the way down and on the way up, gets that signal. Each block has its own linear layer that turns it into a per-channel shift added to its feature maps, so the digit and the timestep shape every layer rather than only the input.',
        },
      ],
    },
    {
      id: 'training',
      title: 'Training',
      blocks: [
        {
          type: 'p',
          text: 'Each training step takes a batch of real digits with their labels, picks a random timestep for each image, adds the matching noise in one jump, and asks the model to predict that noise. The loss is the mean squared error between the predicted and the real noise. By default it trains with Adam at a learning rate of 2×10⁻⁴, batches of 128, for 50 epochs.',
        },
        {
          type: 'code',
          file: 'train_cond.py',
          code: `t = torch.randint(0, T - 1, (images.shape[0],))
noisy_images, real_noise = noise_schedule.forward(images, t)

pred_noise = model(noisy_images, t, labels)
pred_loss = loss(pred_noise, real_noise)   # MSE`,
        },
      ],
    },
    {
      id: 'sampling',
      title: 'Generating a digit',
      blocks: [
        {
          type: 'p',
          text: 'Generation runs the process backwards. It starts from 28×28 pure Gaussian noise and, for t = 999 down to 0, predicts the noise for the chosen digit, removes the right fraction of it, and adds a little fresh noise back on every step except the last. That is the DDPM sampling rule: **1,000 passes through the network** for every image.',
        },
        {
          type: 'code',
          file: 'sample_cond.py',
          code: `for i in reversed(range(T)):
    pred_noise = model(x, t, digit)

    scaling_fac = 1.0 / torch.sqrt(alpha_t)
    noise_weight = (1.0 - alpha_t) / torch.sqrt(1.0 - alpha_cumprod_t)
    x = scaling_fac * (x - noise_weight * pred_noise)

    if i > 0:
        x = x + torch.sqrt(beta_t) * torch.randn_like(x)`,
        },
        {
          type: 'digits',
          ...frames,
          caption: 'The finished result for each digit, 0 to 9.',
        },
        {
          type: 'p',
          text: '`sample_cond.py` is interactive: type a digit and it generates it. It can save the whole denoising process as a GIF, and on Linux it shows the finished digit right in the terminal as a sixel image using `chafa`.',
        },
      ],
    },
    {
      // TODO: these are suggestions. Keep the ones you'd actually do, and add your own.
      id: 'next',
      title: "What I'd do next",
      blocks: [
        {
          type: 'list',
          items: [
            '**Classifier-free guidance.** Train with the label sometimes dropped, then blend the conditional and unconditional predictions while sampling to control how strongly the model sticks to the requested digit.',
            '**Measure the results.** Run generated digits through a separately trained MNIST classifier to check how often they come out as the digit that was asked for.',
            '**Sample faster.** A DDIM-style sampler can produce comparable images in tens of steps instead of 1,000.',
            '**Publish the trained weights** so anyone can generate digits without training the model first.',
          ],
        },
      ],
    },
  ],
}
