// Builds the URL for a file in /public.
// Use asset('images/nst.webp') instead of '/images/nst.webp' so links keep
// working when the site is hosted under a sub-path on GitHub Pages
// (e.g. https://you.github.io/portfolio/).
export const asset = (path) => import.meta.env.BASE_URL + path.replace(/^\//, '')
