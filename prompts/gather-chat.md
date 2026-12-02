I'm making an "AI Roast Deck": a set of trading cards where my AI roasts how I used AI over the past 365 days ({{FROM}} to {{TO}}). Right now your only job is to gather facts about how I used **{{TOOL}}**. A later step writes the jokes, so don't write any yet.

1. Look back over my conversations with you from {{FROM}} to {{TO}}. {{HOW}} Use only what you can actually see. If you can't see my past conversations at all, say so in "notes" and leave the counts out.
2. Count what you can. For each number, set "how" to "exact" if you counted it, or "estimate" if you inferred it. Leave out anything you can't support. Never make up a number.
3. Count the messages that didn't need AI at all: math a calculator does, a word definition, the time or weather, a spelling, a unit conversion, "how do I turn on X" for a setting. Then pick up to 6 short quotes of **my own** messages, 12 words max each, that are funny, lazy, chaotic or revealing: a question that didn't need AI, a desperate late-night message, an all-caps moment, a "do it" with no explanation. Mark a quote "private": true if it touches health, money, relationships, family, work secrets or anything I wouldn't want posted.
4. List up to 5 themes I used you for most, and up to 5 habits you noticed (for example "says please every time", "asks the same question three ways", "pastes errors with no explanation").
5. Reply with **only** the JSON below in one code block, nothing before or after, so I can paste it into my deck page. Remove any field you have nothing for.

```json
{
  "aiRoastContext": 1,
  "source": "{{TOOL}}",
  "window": { "from": "{{FROM}}", "to": "{{TO}}" },
  "counts": {
    "conversations": { "n": 0, "how": "exact" },
    "messages": { "n": 0, "how": "estimate" },
    "activeDays": { "n": 0, "how": "estimate" },
    "lateNightShare": { "n": 0, "how": "estimate", "unit": "percent of my messages sent 10 PM to 5 AM" },
    "please": { "n": 0, "how": "estimate" },
    "thanks": { "n": 0, "how": "estimate" },
    "apologies": { "n": 0, "how": "estimate", "unit": "times I said sorry to you" },
    "youreRight": { "n": 0, "how": "estimate", "unit": "times you told me I was right" },
    "stillBroken": { "n": 0, "how": "estimate", "unit": "times I said your answer was wrong or still didn't work" },
    "longestMessageWords": { "n": 0, "how": "estimate" },
    "didntNeedAI": { "n": 0, "how": "estimate", "unit": "messages a search, calculator, dictionary or settings menu could have answered" }
  },
  "busiestMonth": "Month YYYY",
  "shortReplies": { "ok": 0, "yes": 0, "continue": 0 },
  "themes": [ { "name": "short theme", "share": "rough percent" } ],
  "habits": [ "short habit" ],
  "quotes": [ { "text": "my exact words, 12 max", "why": "why it's funny", "didntNeedAI": false, "private": false } ],
  "notes": "anything I should know about what you could and couldn't see"
}
```
