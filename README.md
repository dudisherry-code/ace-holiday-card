# Holiday cards in Ace: concept prototype

A playable desktop prototype for a product design home assignment. Rachel makes a holiday card in Ace, a browser with a built-in AI chat, and keeps going from there.

**[Watch the walkthrough](https://ace-holiday-card.vercel.app/?demo)**: open it and press Play. It takes under 3 minutes. It drives the real interface through the whole journey in 25 steps. You can pause, change the speed or pick another path at any time. Close the bar to try it yourself. Made for desktop.

## What is real and what is simulated

- **Works here:** the guided composer, layered card editing with undo, versions, the PNG and video downloads.
- **Simulated:** Ace's replies and understanding (rules, not a model), image generation (artwork made in advance), and all sending, posting and buying.
- **Other sites:** Canva, Gmail, Facebook, Amazon, Pinterest, Google Images and WhatsApp are simplified stand-ins. They aren't connected to or affiliated with those companies.
- **People:** the family photos are generated and the contacts are fictional.

## Images

| Folder | What's in it |
| --- | --- |
| `public/photos` | The 13 family photos used in the prototype |
| `public/media` | The homepage scene: day, night and the transition |
| `src/assets/frames` | Painted card frames and their photo windows |
| `src/assets/inspo` | Inspiration images: public domain or CC0 from Wikimedia Commons, plus supplied Santa artwork |
| `src/assets/effects`, `bonus`, `presents` | Generated photo styles, follow-up ideas and gift images |
| `source-assets` | Originals: all 47 generated family photos and the full-size homepage artwork |

## Run it

```sh
npm install
npm run dev
```

`npm run build` makes the standard build. `npx vite build --mode hosted` adds the notice shown on the public site.

React, TypeScript and Vite. Built with Claude Code.
