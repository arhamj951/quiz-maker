# Quiz Maker

**[Try the live demo](https://arhamj951.github.io/quiz-maker/)**

Paste any article and get a multiple-choice quiz about it. Every answer comes with a quote from the article, and you can jump to that quote to see where the answer comes from.

![Quiz Maker: the article on the left with the supporting quote highlighted; the checked quiz on the right](docs/screenshot.png)

I built quiz generation from published content in production. This is a standalone rebuild of the idea, written from scratch.

## How it keeps the AI honest

AI writes the questions, but nothing reaches the reader until code has checked it:

- **Exactly four options, exactly one answer.** The answer must point at a real option, and two options can't say the same thing.
- **No lazy options.** "All of the above" and "None of the above" are rejected.
- **The proof has to be real.** Each question must come with a quote copied from the article. The app searches the article for that quote (ignoring case, curly quotes and punctuation), and drops the question if it isn't there. This is what stops questions built on things the article never said.
- **No repeats.** Duplicate questions are removed.

The app asks for a couple of spare questions so the quiz is still full after the checks. Anything thrown out is listed under the quiz with the reason, so you can see the checks working.

## Run it yourself

```sh
npm install
npm run dev      # http://localhost:5173
npm test
```

The AI runs on a small Cloudflare Worker using the free Workers AI tier (`worker/`), with JSON mode so replies always match the quiz shape. To use your own:

```sh
cd worker && npx wrangler deploy
VITE_AI_URL=https://<your-worker>.workers.dev npm run dev
```

Add your site's address to `ALLOWED` in `worker/src/index.js`.

## Stack

React 19, TypeScript, Vite, Vitest, Cloudflare Workers AI (Llama 3.3 70B).

## License

MIT
