// All projects live here. The home page shows the ones with `featured: true`.
// The future Projects page can show the full list from this same file.
//
// status: 'complete' | 'in-progress'
// link:   GitHub/demo URL, or null for private / unfinished work
// image:  file in /public/images

export const projects = [
  {
    id: 'microflow-512',
    title: 'MicroFlowDiT: Fine-tune',
    blurb:
      'Fine-tuning my from-scratch text-to-image model, resolution scaling and rectified-flow finetuning',
    image: 'images/microflow-512/cover.webp',
    tags: ['Python', 'PyTorch', 'Fine-tuning', 'Flow Matching'],
    kind: 'Personal',
    status: 'complete',
    link: 'https://github.com/tonymusic0825/MicroFlowDIT-180m',
    featured: true,
  },
  {
    id: 'micro-flow-dit',
    title: 'MicroFlowDiT-180m',
    blurb:
      'A 180M-parameter text-to-image Diffusion Transformer, trained from scratch with rectified flow matching.',
    image: 'images/microflow/cover.webp',
    tags: ['Python', 'PyTorch', 'Diffusion Transformer', 'Flow Matching'],
    kind: 'Personal',
    status: 'complete',
    link: 'https://github.com/tonymusic0825/micro-flow-dit',
    featured: true,
  },
  {
    id: 'nanostory',
    title: 'nanostory-10m',
    blurb:
      "A 10M-parameter GPT-style language model, built from scratch in PyTorch, that writes short children's stories. Includes a controlled GPT-2 vs Llama architecture experiment.",
    image: 'images/nanostory/cover.webp',
    tags: ['Python', 'PyTorch', 'Transformers', 'LLMs'],
    kind: 'Personal',
    status: 'complete',
    link: 'https://github.com/tonymusic0825/nanostory-10m',
    featured: true,
  },
  {
    id: 'mnist-diffusion',
    title: 'MNIST Diffusion',
    blurb:
      'A conditional diffusion model, built from scratch in PyTorch, that turns pure noise into whichever handwritten digit you ask for.',
    image: 'images/mnist-diffusion/cover.webp',
    tags: ['Python', 'PyTorch', 'Diffusion', 'Generative AI'],
    kind: 'Personal',
    status: 'complete',
    link: 'https://github.com/tonymusic0825/MNIST-Diffusion',
    featured: true,
  },
  {
    id: 'elgis',
    title: 'ELGIS: Power Load Forecasting',
    blurb:
      "Capstone with GridQube: an interactive map for planning Queensland's electricity network, with a PyTorch model that forecasts daily load under different scenarios.",
    image: 'images/elgis/cover.webp',
    tags: ['PyTorch', 'Flask', 'React', 'PostGIS', 'Docker'],
    kind: 'School',
    status: 'complete',
    link: 'https://github.com/DeadmanJ/elgis',
    featured: true,
  },
  {
    id: 'snake-ai',
    title: 'Snake Game AI',
    blurb:
      'A neural network that teaches itself to play Snake. Both the game and the agent are built from scratch, trained with Q-learning in PyTorch.',
    image: 'images/snake-ai/cover.webp',
    tags: ['Python', 'PyTorch', 'Reinforcement Learning'],
    kind: 'Personal',
    status: 'complete',
    link: 'https://github.com/tonymusic0825/snake-game-AI',
    featured: true,
  },
  {
    id: 'vqvae-hipmri',
    title: 'VQ-VAE for Prostate MRI',
    blurb:
      'A Vector-Quantised VAE that compresses prostate MRI slices into a grid of learned codes and rebuilds them with a test-set SSIM of 0.91.',
    image: 'images/vqvae/cover.webp',
    tags: ['Python', 'PyTorch', 'VQ-VAE', 'Medical Imaging'],
    kind: 'School',
    status: 'complete',
    link: 'https://github.com/tonymusic0825/PatternAnalysis-2025/tree/topic-recognition/recognition/VQVAE-s4518282',
    featured: true,
  },
  {
    id: 'csse2310',
    title: 'Systems Programming in C',
    blurb:
      'A multi-threaded image-processing server and client, a parallel find-and-run tool built on processes and pipes, and a word game, written in C for CSSE2310.',
    image: 'images/csse2310/cover.webp',
    tags: ['C', 'pthreads', 'Sockets', 'Linux'],
    kind: 'School',
    status: 'complete',
    link: 'https://github.com/tonymusic0825/CSSE2310',
    featured: true,
  },
  {
    id: 'nst',
    title: 'Neural Style Transfer',
    blurb:
      'Combines the content of one image with the artistic style of another to create visually unique outputs.',
    image: 'images/nst.webp',
    tags: ['Python', 'Deep Learning', 'Computer Vision'],
    kind: 'Personal',
    status: 'complete',
    link: 'https://github.com/tonymusic0825/NST',
  },
  {
    id: 'flashcards',
    title: 'AI Flashcard Generator',
    blurb:
      'Upload lecture slides or paste notes and get flashcards for active recall, generated with the OpenAI API.',
    image: 'images/flashcards.webp',
    tags: ['JavaScript', 'OpenAI API', 'HTML/CSS'],
    kind: 'Personal',
    status: 'complete',
    link: null, // private repo
  },
  {
    id: 'sentiment',
    title: 'Sentiment Sleuth',
    blurb:
      'Sentiment analysis with a fine-tuned BERT model, classifying reviews and posts and charting emotional trends.',
    image: 'images/sentiment.webp',
    tags: ['Python', 'BERT', 'NLP'],
    kind: 'Personal',
    status: 'in-progress',
    link: null,
  },
  {
    id: 'stylegan',
    title: 'Image Generation with StyleGAN',
    blurb: 'Exploring StyleGAN to generate realistic images from noise, with control over features at different levels.',
    image: 'images/stylegan.webp',
    tags: ['Python', 'GANs'],
    kind: 'Personal',
    status: 'in-progress',
    link: null,
  },
  {
    id: 'astar',
    title: 'A* Algorithm Visualisation',
    blurb: 'An interactive visualisation of A* search, built after learning it in a data structures and algorithms course.',
    image: 'images/astar-algo.webp',
    tags: ['Python', 'Algorithms'],
    kind: 'Personal',
    status: 'complete',
    link: 'https://github.com/tonymusic0825/A-Star-Search-Algorithm-',
  },
  {
    id: 'ml-basics',
    title: 'Simple Machine Learning',
    blurb: 'Classic machine learning algorithms implemented step by step.', // TODO: write a proper description
    image: 'images/machinelearning.webp',
    tags: ['Python', 'ML'],
    kind: 'Personal',
    status: 'complete',
    link: 'https://github.com/tonymusic0825/Simple-Machine-Learning',
  },
]
