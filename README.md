# Quiz Maker

**[Try the live demo](https://arhamj951.github.io/quiz-maker/)**

Turn any article into a multiple-choice quiz. Every answer comes with a quote, and the app shows you that quote in its place in the article. It opens with a sample quiz ready to take, so you can try it without waiting for the AI.

![Quiz Maker: the article on the left with the supporting quote highlighted; the checked quiz on the right](docs/screenshot.png)

An original app, designed and written from scratch. It explores how to trust AI-written questions by checking every answer against the source.

## What you can do

- **Take a quiz** one question at a time. Press 1 to 4 to answer and Enter to go on. You see straight away whether you were right, with the supporting quote highlighted in the article. At the end, review every answer and retry only the ones you missed.
- **Make a quiz** from your own article with AI, or write the questions yourself.
- **Edit it.** Change the question, options, correct answer or quote, reorder questions, and delete with undo. The quote is checked again as you type and marked verified or not verified.
- **Share it.** Copy a link that holds the whole quiz, or download it as JSON, Markdown or CSV. JSON files can be opened again.
- **Come back later.** Quizzes and your best scores are saved in your browser.

Only making a new quiz needs the AI. Everything else works without it, including three sample articles with ready-made quizzes.

## How it keeps the AI honest

AI writes the questions, but code checks each one before you see it:

- **Exactly four options, exactly one answer.** The answer must point at a real option, and two options can't say the same thing.
- **No lazy options.** "All of the above" and "None of the above" are rejected.
- **The quote has to be real.** Each question must come with a quote copied from the article. The app searches the article for those words (ignoring case, curly quotes and punctuation), and drops the question if they aren't there.
- **No repeats.** Duplicate questions are removed.

The app asks for a couple of spare questions so the quiz is more likely to be full after the checks. Anything thrown out is listed under the quiz with the reason.

"Verified" means the quote was found in the article. It doesn't prove that the quote supports the answer, which is why the app always shows you the quote so you can judge.

## How it works

- **Finding a quote** (`src/lib/quiz.ts`). The article is simplified to plain lowercase words, and each character remembers where it came from. A quote is matched against the simple version, then mapped back to the exact span in the original, so the highlight lands correctly even around emoji and odd punctuation. The AI check, the editor and the highlight all use this same function.
- **Links without a server** (`src/lib/share.ts`). The article and questions are compressed with the browser's own `CompressionStream` and put in the part of the URL after `#`, which browsers don't send to the server. Links that are cut short, damaged or unpack to something huge are refused with a clear message.
- **Undo instead of "are you sure?"** Deleting or replacing something keeps a snapshot, so one click brings it back.
- **CSV that is safe to open.** Cells that a spreadsheet would run as a formula are turned into plain text.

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
