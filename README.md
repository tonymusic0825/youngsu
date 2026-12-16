# Youngsu Choi · Portfolio

My personal portfolio site: who I am, what I've built, and how to reach me.

**Live:** https://tonymusic0825.github.io

## Features

- **Animated neural network hero.** Drifting nodes, signal pulses between them, and connections that react to your cursor, drawn on a plain `<canvas>`.
- **Typing tagline** that streams text like a model generating a response.
- **About section** with a timeline, highlight stats and animated skill bars.
- **Project cards** with a cursor-following glow, status badges and private-repo support.
- **Contact card** with one-click copy for my email.
- **Responsive** from phones to wide screens, and **respects reduced-motion** settings.

## Tech stack

- [React](https://react.dev) + [Vite](https://vite.dev)
- [Tailwind CSS v4](https://tailwindcss.com)
- [Motion](https://motion.dev) for animations
- [Lucide](https://lucide.dev) icons
- [Oxlint](https://oxc.rs) for linting

## Running it locally

Requires Node.js 20.19+ (I use [nvm](https://github.com/nvm-sh/nvm)).

```bash
git clone https://github.com/tonymusic0825/<repo-name>.git
cd <repo-name>
npm install
npm run dev
```

Then open http://localhost:5173.

| Command           | What it does                                |
| ----------------- | ------------------------------------------- |
| `npm run dev`     | Start the dev server with live reload       |
| `npm run build`   | Build the production site into `dist/`      |
| `npm run preview` | Serve the production build locally          |
| `npm run lint`    | Check the code with Oxlint                  |

## Project structure

```
src/
├── components/   # UI sections: Navbar, Hero, About, FeaturedProjects, Footer, ...
├── data/         # All site content: profile, about, projects
├── hooks/        # useTypewriter
├── lib/          # Small helpers (asset paths)
├── App.jsx       # Page layout
└── index.css     # Tailwind setup and theme colours/fonts
public/
├── images/       # Project and section images (WebP)
└── favicon.svg
```

## Editing content

Text and projects live in `src/data/`, separate from the layout:

- `profile.js`: name, tagline, intro, links, email
- `about.js`: story, highlights, timeline, skills, interests
- `projects.js`: all projects; set `featured: true` to show one on the home page

Images go in `public/images/` and are referenced with `asset('images/name.webp')`.
