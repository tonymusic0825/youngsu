// Case study for nanostory-10m. Every number here comes from the project's
// README and results/test_results.csv. Rewrite anything in your own voice.
//
// Text supports **bold**, `code` and [links](https://...).
// Block types: p, list, quote, callout, code, table, stats, chart, stream, image
// (see src/components/story/StoryBlocks.jsx).

import { lossCurves } from './nanostory-losses'

const TONY_STORY = `suddenly he heard a strange noise. He stopped and listened carefully. Then he heard a tiny voice coming from behind the tree. Tony stopped, smiled and carefully moved closer. He found a small, brown, orange creature.

The creature said, "Hello! I am an honest creature who can grant you a wish. What do you want?" Tony said, "I want to find a special treasure!" The creature said, "I can help you look for it. All you have to do is say the magic spell and all you have to do is say it three times."

Tony was so excited! He said the spell and said the magic word. He felt a warm and dusty feeling in his heart. He thanked the wise creature and kept exploring.

Tony and the creature eventually found the treasure. It glowed in the light! Tony was so happy and excited. He thanked the creature for his help and they said their goodbyes. Tony went on his way, feeling very grateful for the honest creature. He knew he had found a very special treasure.`

const CAT_STORY = `wander around the park. He was so excited to explore and he ran towards the meadow. As he was wandering around, he heard a voice saying, "Hey! What are you doing?" It was a little girl.

An orange cat jumped out from behind a tree. "It's just me!" said the little girl. "I'm wandering around the meadow. It's so much fun!"

An excitedly exclaimed, "Can I join you?"

The little girl smiled and said, "Sure! Come on!"

The orange cat and the little girl wandered around the meadow together. They had so much fun.`

export const nanostory = {
  title: 'nanostory-10m',
  kicker: 'language models',
  tagline:
    "A 10-million-parameter GPT-style language model, built and trained from scratch in PyTorch to write short children's stories.",

  meta: [
    { label: 'Role', value: 'Solo: model, training, evaluation' },
    { label: 'Stack', value: 'Python, PyTorch' },
    { label: 'Data', value: 'TinyStories (GPT-4 version)' },
  ],

  // Shown under the title: the model writing a story live
  hero: {
    type: 'stream',
    command: 'python sample.py --run final_modern_3ep',
    prompt: 'Tony was climbing a tree when',
    text: TONY_STORY,
    note: 'final model · temperature 0.8 · top-k 50',
  },

  stats: [
    { value: '10.1M', label: 'parameters' },
    { value: '1.64B', label: 'training tokens' },
    { value: '1.224', label: 'test loss' },
    { value: '3.40', label: 'perplexity' },
  ],

  sections: [
    {
      id: 'why',
      title: 'Why build a tiny LLM',
      blocks: [
        {
          type: 'p',
          text: 'I wanted to understand how language models work by building one myself: the tokenizer setup, the transformer, the training loop, evaluation and sampling. Everything is written by hand except PyTorch\'s fused attention kernel and the Hugging Face library that runs the BPE algorithm. There are no pretrained weights.',
        },
        {
          type: 'p',
          text: 'The project follows the **TinyStories** paper (Eldan & Li, 2023), which showed that models with only a few million parameters can write fluent, coherent stories when they\'re trained on simple text. That makes a real language model trainable on one consumer GPU: each 15k-step run takes about **20 minutes on an RTX 5070 (12GB VRAM)**.',
        },
      ],
    },
    {
      id: 'model',
      title: 'The model',
      blocks: [
        {
          type: 'p',
          text: 'A decoder-only transformer with pre-normalization and tied input and output embeddings: the same shape as GPT-2, just much smaller.',
        },
        {
          type: 'table',
          head: ['Setting', 'Value'],
          rows: [
            ['Layers', '9'],
            ['Attention heads', '6 × 48 dims'],
            ['Model width', '288'],
            ['Context length', '256 tokens'],
            ['Vocabulary', '4,096 (byte-level BPE)'],
            ['Parameters', '≈10.1M'],
          ],
        },
        {
          type: 'p',
          text: 'The tokenizer is byte-level BPE, the method GPT-2 uses, trained on the training split. It averages about 3.96 characters per token. Token ids are stored as `uint16` files and read with `numpy.memmap`, so the 552M training tokens are read from disk as needed instead of being loaded into memory.',
        },
      ],
    },
    {
      id: 'experiment',
      title: 'The experiment: GPT-2 vs Llama',
      blocks: [
        {
          type: 'p',
          text: 'Modern LLMs like Llama replaced three parts of the GPT-2 design. I wanted to know whether those changes still make a measurable difference at 10M parameters, so I ran a controlled comparison.',
        },
        {
          type: 'table',
          head: ['Component', 'GPT-2 style', 'Llama style'],
          rows: [
            ['Normalization', 'LayerNorm', 'RMSNorm'],
            ['Position information', 'Learned table', 'RoPE'],
            ['Feed-forward block', 'GELU MLP · 1152', 'SwiGLU · 768'],
            ['Parameters', '10,222,272', '10,143,072'],
          ],
        },
        {
          type: 'p',
          text: "To keep it fair, SwiGLU's hidden size is cut to 8/3 × width so it holds the same number of weights as the GELU MLP. RoPE removes the learned position table, so the modern model is actually slightly **smaller**. Both use the same data, tokenizer, optimizer, learning-rate schedule and 15,000 steps, and each was trained with three seeds. A seed fixes both the starting weights and the batch order, so paired runs see exactly the same data.",
        },
        {
          type: 'stats',
          items: [
            { value: '−0.030', label: 'test loss for the Llama-style model (−2.3%)' },
            { value: '~20×', label: 'larger than the seed-to-seed spread' },
            { value: '3 / 3', label: 'modern runs beat every baseline run' },
          ],
        },
        {
          type: 'chart',
          data: lossCurves.short,
          caption:
            'Validation loss, mean of 3 seeds per architecture, over 492M training tokens. The Llama-style model leads for the whole run by a roughly constant margin. Drawn from the project\'s run logs.',
        },
        {
          type: 'p',
          text: "Runs with different seeds differ by only about 0.0015, so a 0.030 gap is far outside run-to-run noise (Welch's t ≈ 26). Training loss shows the same pattern, so it isn't just a quirk of the validation set.",
        },
      ],
    },
    {
      id: 'longer',
      title: 'Training for longer',
      blocks: [
        {
          type: 'p',
          text: 'Next I trained both architectures for **50,000 steps**: 1.64B tokens, about three passes over the training data, with everything else unchanged. The modern run became the final model.',
        },
        {
          type: 'table',
          head: ['', '15k steps', '50k steps'],
          rows: [
            ['GPT-2 style test loss', '1.3253', '1.2467'],
            ['Llama style test loss', '1.2952', '**1.2244**'],
            ['Llama-style advantage', '0.030', '0.022'],
          ],
        },
        {
          type: 'chart',
          data: lossCurves.long,
          caption: 'Validation loss for the two 50k-step runs (one seed each). Use "Zoom on end" to see the gap.',
        },
        {
          type: 'list',
          items: [
            "**The advantage holds, but shrinks a little** with more training, from 0.030 to 0.022. The long runs use one seed each, but with seed noise around 0.0015, a 0.022 gap is very unlikely to be chance.",
            "**Neither model had stopped improving.** Validation loss was still falling at the end, and training and validation loss track each other, so there's no sign of overfitting.",
          ],
        },
      ],
    },
    {
      id: 'samples',
      title: 'What it writes',
      blocks: [
        {
          type: 'p',
          text: 'Grammar, spelling and story structure are consistently good. Stories have an opening, a goal or problem, dialogue in quotation marks and a happy ending. Here is another story from the final model:',
        },
        {
          type: 'stream',
          prompt: 'An orange cat decided to',
          text: CAT_STORY,
          note: 'final model · temperature 0.8 · top-k 50',
        },
        {
          type: 'p',
          text: 'The mistakes are mostly about keeping track of things across several sentences, which is typical for models this small:',
        },
        {
          type: 'list',
          items: [
            '**Losing track of characters.** In the story above, the cat "jumps out from behind a tree" as if it were new, and one sentence loses its subject entirely ("An excitedly exclaimed").',
            '**Small logic slips.** In another story, a key "would keep the big toy box safe and open" at the same time.',
            '**Repetition.** Phrases like "the big toy box" and "all you have to do is" come back more often than a human writer would use them.',
          ],
        },
      ],
    },
    {
      id: 'cost',
      title: 'The cost of going modern',
      blocks: [
        {
          type: 'p',
          text: 'The Llama-style model was about **8% slower per step** in the 15k-step runs (≈411k vs ≈446k tokens/s) and used 4.58 GB of peak GPU memory against 4.09 GB. The likely cause is the RoPE rotation, which runs in float32 and isn\'t fused into the attention kernel. In the long runs the speed gap narrowed to about 2%.',
        },
      ],
    },
    {
      id: 'next',
      title: "What I'd do next",
      blocks: [
        {
          type: 'list',
          items: [
            '**Test each change on its own.** RMSNorm, RoPE and SwiGLU were only tested together. The `rmsnorm` and `rope` presets are already in the code, so it would take two more 20-minute runs.',
            '**Tune the learning rate for each architecture.** Both used the same settings, and tuning each one could change the size of the gap.',
            '**Grade the stories, not just the loss.** Loss measures how well the model predicts text, not how good its stories are. The TinyStories paper had GPT-4 grade grammar, creativity and consistency.',
            '**Teach it to follow instructions** by fine-tuning on TinyStoriesInstruct, so it can be asked for a topic.',
            '**Win back the speed** by fusing the RoPE rotation into the attention kernel or computing it in bf16.',
          ],
        },
        {
          type: 'callout',
          title: 'Try it yourself',
          text: 'The trained model is attached to the [GitHub release](https://github.com/tonymusic0825/nanostory-10m/releases/latest). Sampling works on a CPU, taking a few seconds per story.',
        },
      ],
    },
  ],
}
