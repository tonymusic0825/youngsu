// Case study for snake-game-AI. Facts come from the repo's code (src/, old/)
// and its git history. All scores were measured by replaying the saved
// checkpoints without random moves (current agent: 1,000 games on the repo's
// own env.py; 2023 agent: 100 games on its own Pygame game).
// Rewrite anything in your own voice.

export const snakeAi = {
  title: 'Snake Game AI',
  kicker: 'reinforcement learning',
  tagline:
    'An agent that teaches itself to play Snake with deep Q-learning, first built in 2023, then rebuilt from the ground up in 2026.',

  meta: [
    { label: 'Role', value: 'Solo: game, environment, agent' },
    { label: 'Stack', value: 'Python, PyTorch, Pygame' },
    { label: 'Method', value: 'Dueling Double DQN' },
  ],

  hero: {
    type: 'snake',
    weights: 'models/snake-dueling-dqn.f16',
    caption:
      'The trained agent playing live in browser, using real model weights. The panel shows the 16 numbers it sees each move and how highly it rates each possible move.',
  },

  stats: [
    { value: '22.8', label: 'average score, 1,000 games' },
    { value: '56', label: 'best score' },
    { value: '2.5×', label: 'the original MLP version' },
    { value: '≈137K', label: 'parameters' },
  ],

  sections: [
    {
      id: 'v1',
      title: 'Version one (2023)',
      blocks: [
        {
          type: 'p',
          text: 'I first built this in 2023. I wrote the Snake game in Pygame and an agent that learned to play it with **deep Q-learning**: a neural network that estimates how good each move is, trained from the rewards the game gives back.',
        },
        {
          type: 'p',
          text: 'The first agent was simple: 13 inputs, one hidden layer of 500 units, and 4 outputs for up, down, left and right. The same network chose the moves and computed its own training targets. Because it trained inside the game loop, which was capped at 30 frames a second, training ran in real time.',
        },
        {
          type: 'p',
          text: 'Absolute directions also caused a quieter problem. One of the four moves is always straight back into the snake\'s own neck, so the agent needed an extra input just to warn it about the impossible move.',
        },
      ],
    },
    {
      id: 'rebuild',
      title: 'Rebuilding it (2025)',
      blocks: [
        {
          type: 'p',
          text: 'Coming back to it, I rebuilt the project around a cleaner design:',
        },
        {
          type: 'list',
          items: [
            '**The game logic was separated from the graphics.** `env.py` is a headless environment with a Gym-style `reset()` and `step()`, and Pygame only draws it when you want to watch. Without drawing, the game logic runs far faster than 30 frames a second: over 100,000 steps a second when I measured it with random moves.',
            '**Moves became relative:** go straight, turn right, or turn left. Reversing into yourself is now impossible by design, so the agent has three moves to choose from instead of four, and no warning flag is needed.',
            '**The learning algorithm was upgraded** to a Dueling Double DQN, described below.',
          ],
        },
      ],
    },
    {
      id: 'senses',
      title: 'What the agent sees',
      blocks: [
        {
          type: 'p',
          text: 'The agent never sees the board. Each move it gets **16 numbers**, all relative to where the snake is heading. You can watch them light up in the demo above.',
        },
        {
          type: 'table',
          head: ['Inputs', 'What they say', 'Count'],
          rows: [
            ['Danger, 1 step', 'Would going straight / right / left hit a wall or the body next move?', '3'],
            ['Danger, 2 steps', 'The same check, two squares ahead', '3'],
            ['Heading', 'Which way the snake is facing (left, right, up, down)', '4'],
            ['Food direction', 'Is the food to the left / right / above / below?', '4'],
            ['Food offset', 'Distance to the food in x and y, scaled by the board size', '2'],
          ],
        },
        {
          type: 'p',
          text: 'Rewards teach it what matters: **+10** for eating, **−10** for crashing or running out of time, and a small **+1 / −1** each move for getting closer to or further from the food. That last one, called reward shaping, gives the agent feedback on every move instead of only when something happens.',
        },
      ],
    },
    {
      id: 'network',
      title: 'The network: a Dueling Double DQN',
      blocks: [
        {
          type: 'p',
          text: 'A **dueling** network splits its answer in two. After a shared layer of 256 units, one stream estimates how good the current situation is overall (the value), and another estimates how much better or worse each move is than average (the advantage). They are combined into the Q-value for each move:',
        },
        {
          type: 'code',
          file: 'src/model.py',
          code: `features = self.feature(x)                  # 16 → 256
value = self.value_stream(features)         # how good is this situation?
advantage = self.advantage_stream(features) # how much better is each move?
return value + (advantage - advantage.mean(dim=1, keepdim=True))`,
        },
        {
          type: 'p',
          text: "**Double DQN** reduces a known flaw of Q-learning: taking the maximum of noisy estimates tends to overestimate how good moves are. The online network picks the best next move, and a separate, slowly-updated target network judges how good that move is. The target network follows the online one through soft updates (τ = 0.005) after every training step.",
        },
        {
          type: 'code',
          file: 'src/model.py',
          code: `next_actions = self.model(next_state_t).argmax(dim=1, keepdim=True)    # online net picks
next_q_values = self.target_model(next_state_t).gather(1, next_actions)  # target net judges
expected = reward_t + self.gamma * next_q_values  # 0 for the final move`,
        },
        {
          type: 'p',
          text: 'Training uses the Huber loss, which is gentler than squared error on large mistakes, and clips gradients to a norm of 10 to keep updates stable.',
        },
      ],
    },
    {
      id: 'training',
      title: 'Training',
      blocks: [
        {
          type: 'list',
          items: [
            '**Every move:** the agent picks an action (sometimes a random one, to explore), learns from that single step straight away, and stores it in a replay memory of up to 100,000 moves.',
            '**After every game:** it trains on a random batch of 1,000 stored moves, which breaks up the strong correlation between consecutive moves.',
            '**Exploration fades:** the chance of a random move starts at 100% and is multiplied by 0.995 after each game, down to a floor of 1%.',
            '**Settings:** discount factor γ = 0.9, Adam with a learning rate of 0.001, 1,000 games by default. A checkpoint is saved whenever a game sets a new record score.',
          ],
        },
      ],
    },
    {
      id: 'results',
      title: 'Results',
      blocks: [
        {
          type: 'p',
          text: 'To measure the saved agent fairly, I let it play **1,000 games with no random moves**. It averaged **22.8** points, with a median of 22 and a best of 56.',
        },
        {
          type: 'bars',
          yLabel: 'games',
          xLabel: 'score',
          bars: [
            { label: '0–4', value: 10 },
            { label: '5–9', value: 54 },
            { label: '10–14', value: 114 },
            { label: '15–19', value: 198 },
            { label: '20–24', value: 206, highlight: true },
            { label: '25–29', value: 200 },
            { label: '30–34', value: 119 },
            { label: '35–39', value: 59 },
            { label: '40–44', value: 26 },
            { label: '45–49', value: 10 },
            { label: '50–54', value: 3 },
            { label: '55+', value: 1 },
          ],
          caption: 'Scores from 1,000 games played by the saved agent on a 20×20 board.',
        },
        {
          type: 'table',
          head: ['', '2023', '2026'],
          rows: [
            ['Average score', '9.1', '**22.8**'],
            ['Best score', '26', '**56**'],
            ['Moves', 'up / down / left / right', 'straight / right / left'],
            ['Inputs', '13', '16'],
            ['Network', '13 → 500 → 4', 'dueling, 16 → 256 → 3'],
            ['Board', '33 × 25', '20 × 20'],
          ],
        },
        {
          type: 'p',
          text: 'The 2023 numbers come from 100 games of the old saved agent on its own game. The boards are different sizes, so the comparison isn\'t perfectly like for like, but the rebuilt agent scores about **2.5 times higher** on average.',
        },
      ],
    },
    {
      id: 'limits',
      title: 'How it fails',
      blocks: [
        {
          type: 'p',
          text: "Almost every game ends with the snake running into its own body, at an average length of about 26. In about **1 in 5** games it has boxed itself in, with no safe square left. In the other **4 in 5**, a free square was right next to its head, but the agent turned into its body anyway.",
        },
        {
          type: 'p',
          text: "The likely reason is how little it can see. Its inputs only cover two squares in each direction, so it can't tell whether a free square leads into a dead end, and a longer body makes those traps more common.",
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
            '**Let it see more of the board,** for example a small grid around the head, or a count of how much free space each move leads into, so it can avoid trapping itself.',
            '**Pick the checkpoint by average score,** not by a single record game. A record can come from one lucky game during training.',
            '**Prioritised experience replay,** so rare but important moments like near-crashes are replayed more often.',
          ],
        },
      ],
    },
  ],
}
