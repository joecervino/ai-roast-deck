# AI Roast Deck

Your AI looks back at how you used it over the past 365 days and roasts you for it, as a pack of 10 animated trading cards.

Nobody writes your jokes in advance. Your own AI writes every card from your own history, so no two decks are the same.

**Make yours:** https://joecervino.github.io/ai-roast-deck/
**See an example:** https://claude.ai/artifact/1zFeJR1gcT3hpswwC8GsPN

## What you get

- **10 cards.** The first card is the stuff you asked AI that didn't need AI, and the last one is a "Most likely to…" finale. In between are cards like "You're Absolutely Right", "Human-Equivalent Years Wasted" and "Ecosystems Destroyed".
- **A 3D pack** you open and flip through, with shiny cards.
- **A video** (vertical for Stories and Reels, square for LinkedIn and X) you can download and post.
- **A share link** with your deck built in. Cards you mark private never go in it.

## How to make yours (about 10 minutes)

Open the **Make yours** page: https://joecervino.github.io/ai-roast-deck/#make

You can also use the **Make yours** tab on the example deck inside Claude. Both work the same way. Only the GitHub page gives you a share link at the end. Inside Claude you get the video.

### 1. Gather what your AI knows about you

Pick each AI you use and copy its prompt:

- **ChatGPT, Claude, Gemini, Copilot or another chat app:** paste the prompt into a new chat. It looks back over your past chats and replies with a block of facts (counts, habits and a few short quotes of yours). Turn on memory or past-chat search first, or it has nothing to look at.
- **Coding tools (Claude Code, Codex, Cursor and others):** paste the prompt into your coding agent. It downloads a small script from this repo, reads it first, and runs it on your computer. The script only reads your AI tools' history on your own computer and sends nothing anywhere. It writes two files: a file of counts, and a sample of your messages with keys, emails and file paths removed. Delete the sample when you're done.

### 2. Paste the results into the page

Paste each block into step 2. Add as many AIs as you use. The page adds them up and works out a few numbers with fixed formulas so your AI can't make them up: years of human work, water and electricity, and what it would cost at full price.

### 3. Let your AI write the cards

Click **Copy for your AI** and paste it into any AI chat (the smartest model you have works best). It replies with your deck as a block of text. Nothing is written in advance: the jokes come from your own data.

### 4. Open your deck

Paste the reply into step 4 and open your pack. From there:

- **Make video** records it as a vertical or square video you can post.
- **Hide private** hides cards your AI marked as personal.
- **Copy share link** gives you a link to your deck that anyone can open. GitHub page only.

## Privacy

- The page runs in your browser, with no server and no account. It keeps your pasted text and your deck in that browser so a refresh doesn't lose them. Nothing is sent anywhere.
- What you paste only reaches an AI when you paste it there yourself.
- A share link puts your deck in the link itself. Cards marked private are left out.
- The coding-tools script makes no network requests. Read it before you run it: [collector.mjs](collector.mjs).

## Where the numbers come from

- **Human-Equivalent Years Wasted:** lines of code ÷ 11,500 a year (50 finished lines a day, 230 working days). For chats, about 350 words per reply ÷ 230,000 polished words a year.
- **Ecosystems Destroyed:** about 0.34 Wh of electricity and 0.32 mL of water per reply, from figures OpenAI's CEO published in June 2025. For coding tools, 0.3 Wh per 1,000 tokens of fresh work, which is this project's own rough assumption. It's a joke with a real basis, not a measurement.
- **Full price:** public prices to use each model directly, the way developers pay, not subscription prices.

## Run it yourself

You need Node 18 or newer. No installs.

```bash
node build.mjs --pages          # builds docs/index.html (the GitHub Pages site)
node server.mjs                 # preview at http://localhost:4321
node collector.mjs --pack       # gather your own coding-tool history
```

- **Build with a deck inside:** `node build.mjs my-deck.json --title "My AI Roast Deck" --out dist/mine.html`. It writes one copy for a Claude artifact and one standalone page.
- **Change the cards or the voice:** edit [prompts/deck-prompt.md](prompts/deck-prompt.md).
- **Change the gather prompts:** edit [prompts/gather-chat.md](prompts/gather-chat.md) and [prompts/gather-coding.md](prompts/gather-coding.md).

## License

MIT. See [LICENSE](LICENSE).
