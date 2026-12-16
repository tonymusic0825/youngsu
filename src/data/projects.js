// All projects live here. The home page shows the ones with `featured: true`.
// The future Projects page can show the full list from this same file.
//
// status: 'complete' | 'in-progress'
// link:   GitHub/demo URL, or null for private / unfinished work
// image:  file in /public/images

export const projects = [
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
    featured: true,
  },
  {
    id: 'snake-ai',
    title: 'Snake Game AI',
    blurb:
      'A neural network that teaches itself to play Snake. Both the game and the agent are built from scratch, trained with Q-learning in PyTorch.',
    image: 'images/snake-ai.webp',
    tags: ['Python', 'PyTorch', 'Reinforcement Learning'],
    kind: 'Personal',
    status: 'complete',
    link: 'https://github.com/tonymusic0825/snake-game-AI',
    featured: true,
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
    featured: true,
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
    id: 'csse2310',
    title: 'CSSE2310: Computer Systems Programming',
    blurb:
      'Systems programming in C: string processing, process management, and a multi-threaded client–server image transformer.',
    image: 'images/csse2310.webp',
    tags: ['C', 'Systems', 'Networking'],
    kind: 'School',
    status: 'complete',
    link: 'https://github.com/tonymusic0825/CSSE2310',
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
