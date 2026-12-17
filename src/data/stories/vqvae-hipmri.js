// Case study for the COMP3710 VQ-VAE project (PatternAnalysis-2025,
// recognition/VQVAE-s4518282). Facts are checked against the code (config.py,
// modules.py, dataset.py, train.py, predict.py); where the README disagreed
// with the code, this follows the code. Images are cut from the README figures.
// Rewrite anything in your own voice.

const pairs = Array.from({ length: 8 }, (_, i) => ({
  orig: `images/vqvae/final-${i}-orig.webp`,
  recon: `images/vqvae/final-${i}-recon.webp`,
}))

export const vqvaeHipmri = {
  title: 'VQ-VAE for Prostate MRI',
  kicker: 'medical imaging',
  tagline:
    'A Vector-Quantised Variational Autoencoder that compresses prostate MRI slices into a grid of learned codes and rebuilds them, reaching an SSIM of 0.91 on unseen scans.',

  meta: [
    { label: 'Context', value: 'COMP3710 project, University of Queensland' },
    { label: 'Stack', value: 'Python, PyTorch' },
    { label: 'Data', value: 'CSIRO HipMRI prostate study (2D slices)' },
  ],

  hero: {
    type: 'compare',
    command: 'python predict.py --eval',
    pairs,
    metric: { value: '0.912', label: 'average SSIM on the test set, against a target of 0.6' },
    caption:
      'Real test-set slices (left of the line) and the model\'s reconstructions (right). Images from the CSIRO HipMRI study.',
  },

  stats: [
    { value: '0.912', label: 'test-set SSIM' },
    { value: '≈5.0M', label: 'parameters' },
    { value: '1,024', label: 'codebook entries' },
    { value: '64 × 32', label: 'grid of codes per image' },
  ],

  sections: [
    {
      id: 'goal',
      title: 'The goal',
      blocks: [
        {
          type: 'p',
          text: 'For my COMP3710 project at UQ, I built a **VQ-VAE** for 2D MRI slices from the CSIRO HipMRI study on prostate cancer. The target was reconstructions with a **Structural Similarity (SSIM)** of at least 0.6 on scans the model had never seen.',
        },
        {
          type: 'p',
          text: 'SSIM compares two images on brightness, contrast and structure, the way a person would judge whether they look alike. A score of 1 means identical. Unlike plain pixel error, it rewards keeping edges and fine detail, which matters in medical images.',
        },
      ],
    },
    {
      id: 'why',
      title: 'Why a VQ-VAE',
      blocks: [
        {
          type: 'p',
          text: 'A plain **autoencoder** squeezes an image into a small code and rebuilds it, but its code space has no structure, so it can\'t be used to create new images, and its outputs tend to be blurry. A **VAE** adds structure by making the code a probability distribution, but the regularisation that makes this work also blurs the results.',
        },
        {
          type: 'p',
          text: 'A **VQ-VAE** takes a different route: the code is **discrete**. Every position in the compressed image is snapped to the nearest entry in a learned dictionary of vectors, called the codebook. That keeps reconstructions sharp while still giving a structured representation that a second model can later learn to generate from.',
        },
      ],
    },
    {
      id: 'model',
      title: 'How the model works',
      blocks: [
        {
          type: 'p',
          text: 'The **encoder** shrinks a 256 × 128 slice to a 64 × 32 grid of feature vectors. A 1×1 convolution projects each one to 64 dimensions, and the **quantizer** replaces it with the nearest of the 1,024 codebook vectors. The **decoder** rebuilds the image from that grid of codes.',
        },
        {
          type: 'table',
          head: ['Part', 'Design'],
          rows: [
            ['Input', '256 × 128 greyscale, scaled to −1…1'],
            ['Encoder', 'Conv 3×3 → 2 downsampling blocks → 5 residual blocks'],
            ['Downsampling block', 'Conv 4×4 stride 2, InstanceNorm, LeakyReLU'],
            ['Codebook', '1,024 vectors × 64 dimensions'],
            ['Decoder', '2 upsampling blocks with 2 residual blocks → Tanh'],
            ['Parameters', '≈5.0M'],
          ],
        },
        {
          type: 'p',
          text: 'Picking the nearest code isn\'t differentiable, so gradients can\'t flow through it. The standard fix is the **straight-through estimator**: in the backward pass, the decoder\'s gradient is copied straight to the encoder as if no snapping had happened.',
        },
        {
          type: 'code',
          file: 'modules.py',
          code: `dist = torch.cdist(x_flat, self.embedding.weight[None, :].expand(B, -1, -1))
indices = torch.argmin(dist, dim=-1)            # nearest codebook entry
quantized = self.embedding(indices.view(-1))

# Straight-through estimator: forward uses the code,
# backward passes the gradient straight to the encoder
quantized = x_perm + (quantized - x_perm).detach()`,
        },
        {
          type: 'p',
          text: 'The loss has three parts: an **L1 reconstruction loss** between the image and its rebuild, a **codebook loss** that pulls the chosen codes towards the encoder\'s outputs, and a **commitment loss** (weighted by β = 0.25) that keeps the encoder\'s outputs close to the codes they pick.',
        },
      ],
    },
    {
      id: 'data',
      title: 'The data',
      blocks: [
        {
          type: 'p',
          text: 'The dataset is the processed 2D slice version of the CSIRO HipMRI study: greyscale pelvic MRI slices, split into **11,460** training, **672** validation and **544** test images. The model uses slices that are 256 × 128 and skips any other size, and each slice is scaled to the range −1 to 1 on its own.',
        },
      ],
    },
    {
      id: 'iterations',
      title: 'Three iterations',
      blocks: [
        {
          type: 'p',
          text: 'I got there in three steps, each judged by SSIM on held-out data:',
        },
        {
          type: 'gallery',
          items: [
            { src: 'images/vqvae/attempt1-recon.webp', title: 'Baseline: plain conv encoder and decoder', value: '< 0.4', note: 'blurry, fine detail lost' },
            { src: 'images/vqvae/residual-recon.webp', title: 'Added residual blocks', value: '0.62', note: 'test-set SSIM' },
            { src: 'images/vqvae/final-0-recon.webp', title: 'Tuned on the validation set', value: '0.912', note: 'test-set SSIM' },
          ],
          caption: 'A reconstruction from each stage, with its SSIM.',
        },
        {
          type: 'list',
          items: [
            '**Baseline.** A minimal VQ-VAE with a plain convolutional encoder and a mirrored decoder. Reconstructions were blurry, with an SSIM under 0.4.',
            '**Residual blocks.** Adding residual blocks to the encoder and decoder, as the original VQ-VAE paper does, gave the biggest jump. SSIM rose to 0.62 and small anatomical details started to appear.',
            '**Tuning.** All tuning used the validation set. Downsampling too far made images blurry, and downsampling too little made training converge slowly. Shrinking the code vectors from 256 to 64 dimensions noticeably improved SSIM later in training and helped the model generalise.',
          ],
        },
        {
          type: 'p',
          text: 'The final model trained for 50 epochs with Adam (AMSGrad) at a learning rate of 3×10⁻⁴ and batches of 16. Training and validation loss fell together throughout, with no sign of overfitting.',
        },
      ],
    },
    {
      id: 'results',
      title: 'Results',
      blocks: [
        {
          type: 'stats',
          items: [
            { value: '0.912', label: 'average SSIM on the 544 test slices' },
            { value: '0.899–0.923', label: 'range of per-batch averages (16 slices each)' },
            { value: '1.5×', label: 'above the 0.6 target' },
          ],
        },
        {
          type: 'p',
          text: 'The model clears the target comfortably. Reconstructions keep the shapes of organs and bone and most of the soft-tissue texture, though the finest grain is slightly smoothed, which is typical for a model trained with a pixel-wise loss.',
        },
      ],
    },
    {
      id: 'inside',
      title: 'Looking inside the model',
      blocks: [
        {
          type: 'gallery',
          items: [
            { src: 'images/vqvae/indexmap-orig.webp', title: 'Original slice' },
            { src: 'images/vqvae/indexmap-codes.webp', title: 'Grid of codes (one colour per code)' },
            { src: 'images/vqvae/indexmap-recon.webp', title: 'Reconstruction' },
          ],
          caption: 'Every slice is stored as a 64 × 32 grid of codebook indices; the decoder rebuilds the image from that grid alone.',
        },
        {
          type: 'p',
          text: 'Colouring each position by the code it picked shows what the model has learned. Codes form regions that follow anatomical boundaries, and similar tissue tends to get the same code, so the encoder assigns codes consistently rather than at random.',
        },
        {
          type: 'p',
          text: 'Tracking how often each code is used showed that the distribution settled after the first few epochs and looked the same on the training and test sets. It also showed that many of the 1,024 codes were rarely or never used, so a smaller codebook would likely do just as well.',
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
            '**Generate new scans.** A VQ-VAE only reconstructs on its own. Training a second model, such as a PixelCNN or a small transformer, on the 64 × 32 code grids would let it sample brand-new slices.',
            '**Use the codebook better.** A smaller codebook, or resetting unused codes during training, would put more of the model\'s capacity to work.',
            '**Sharper detail.** Adding a perceptual or adversarial loss, as VQGAN does, would help recover the finest texture.',
          ],
        },
      ],
    },
  ],
}
