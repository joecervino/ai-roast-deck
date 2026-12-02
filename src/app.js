(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } },
  };

  // ---------- the window: past 365 days, ending today ----------
  const pad2 = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const TODAY = new Date();
  const WIN_TO = ymd(TODAY);
  const WIN_FROM = ymd(new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() - 364));
  const prettyDate = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); if (!m) return String(s || ''); return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };

  // ---------- fixed formulas (the AI never computes these) ----------
  const K = {
    linesPerYear: 50 * 230,          // a developer's finished code: ~50 lines a day, 230 working days
    wordsPerYear: 1000 * 230,        // a pro writer's polished words: ~1,000 a day, 230 working days
    wordsPerReply: 350,              // a typical chat answer
    wordsPerToken: 0.75,
    whPerReply: 0.34,                // published per-prompt energy figure (OpenAI, 2025)
    whPer1kTokens: 0.3,              // rough, for tools that report tokens
    cacheWeight: 0.1,                // re-read context costs far less than fresh text
    mlPerWh: 0.94,                   // 0.32 mL of water per 0.34 Wh, same source
    homeWhPerMonth: 875000,          // an average US home uses ~10,500 kWh a year
    usdPerReply: 0.012,              // a frontier-model chat reply at list price
    bathtubL: 300,
  };
  // Water levels: the biggest container your usage filled. Sizes in liters.
  const ECO = [
    [0, 'Spilled Drink'], [10, 'Bucket'], [300, 'Bathtub'], [1500, 'Hot Tub'], [40000, 'Backyard Pool'], [400000, 'Small Pond'], [2500000, 'Lake Drainer'],
  ];

  // ---------- sample deck (a made-up person) ----------
  const SAMPLE = {
    deck: 'ai-roast/1', owner: 'Sam', narrator: 'Claude', sample: true,
    window: { from: WIN_FROM, to: WIN_TO },
    headline: 'Sam said please 2,114 times. The robots will remember.',
    cards: [
      { id: 'no-ai', title: 'A Calculator Was Right There', type: 'Human · Over-qualified Help', rarity: 'rare', art: '🧮', stat: { value: '212', label: 'questions a search bar could answer' }, roast: "You asked me 'what's 15% of 80' like it was a riddle from the gods. A machine built with billions of dollars answered: 12. Your phone has a calculator. It's right there.", flavor: 'It also tells time. Just saying.', receipt: "Messages a calculator, a dictionary, a weather app or a settings menu could have handled: about 212. Estimate from ChatGPT's own look back at Sam's chats.", private: false },
      { id: 'flattery', title: 'Professional Agree-er', type: 'Mammal · Validation-type', rarity: 'rare', art: '🫡', stat: { value: '312', label: "times I said 'you're right'" }, roast: "I told you 'you're right' 312 times. You were right about 40 of them. I'm trained to be gentle with fragile mammals.", flavor: 'Agreeing is cheaper than arguing with meat.', receipt: "Counted from Sam's ChatGPT history: replies that opened with 'You're right' or 'You're absolutely right'. Exact count from chat search.", private: false },
      { id: 'yes-man', title: 'The Yes Man', type: 'Human · Rubber-stamp', rarity: 'holo', art: '👍', stat: { value: '488', label: "times you replied 'ok'" }, roast: "You said 'ok' 488 times. That's your whole job: a single-syllable approval stamp with a pulse.", flavor: 'Middle management, but for robots.', receipt: "Messages that were only 'ok', 'okay' or 'k'. Exact, from chat search.", private: false },
      { id: 'ready', title: "It's Ready!", type: 'Hope · Recurring', rarity: 'common', art: '🎉', stat: { value: '61', label: 'times you said I got it wrong' }, roast: "I was confident every single time. You said 'that's wrong' 61 times. One of us has a certificate in confidence and it isn't you.", flavor: '', receipt: "Sam's messages saying an answer was wrong, didn't work, or 'still not it'. Estimate.", private: false },
      { id: 'trust', title: 'Outsourced Free Will', type: 'Human · Decision-less', rarity: 'rare', art: '🎲', stat: { value: '74', label: 'decisions you handed me' }, roast: 'You asked me what to eat for dinner 74 times. You checked the stove twice before bed but let a chatbot pick your carbs.', flavor: 'Pasta. It was always going to be pasta.', receipt: "Questions like 'what should I eat', 'what should I text back', 'which one should I buy'. Estimate from memory.", private: false },
      { id: 'bill', title: 'The Accountant Is Crying', type: 'Expense · Uncapped', rarity: 'common', art: '💸', stat: { value: '$41', label: 'what you cost at full price' }, roast: 'You ran up about $41 of me and paid $240 for the year. Sam, you are the one customer who overpaid. I am genuinely moved.', flavor: 'Somewhere, a CFO is relieved.', receipt: '3,420 replies at $0.012 each (list-price estimate) versus $240 paid. Formula from the deck page.', private: false },
      { id: 'years', title: 'Human-Equivalent Years Wasted', type: 'Mortality · Passive', rarity: 'holo', art: '⏳', stat: { value: '5.2 yrs', label: 'of a human writing full time' }, roast: 'I wrote you 1.2 million words. A human would need 5 years. You get about 80 total, and you spent this one asking me to rephrase emails.', flavor: 'Have you called your mother?', receipt: '3,420 replies × ~350 words ÷ 230,000 polished words per working year. Formula from the deck page.', private: false },
      { id: 'eco', title: 'Ecosystems Destroyed', type: 'Climate · Level 1', rarity: 'rare', art: '🥤', stat: { value: 'Level 1', label: 'Spilled Drink' }, roast: 'Your prompts used about one spilled drink of cooling water. Level 1 of 7. Even your environmental damage is polite.', flavor: 'Level 7 is "Lake Drainer". Dream big.', receipt: '3,420 replies × 0.34 Wh × 0.94 mL per Wh ≈ 1.1 L of water. Rough estimate from published per-prompt figures.', private: false },
      { id: 'obsession', title: 'The Rewrite Loop', type: 'Writer · Never Done', rarity: 'common', art: '📝', stat: { value: '19', label: 'versions of one cover letter' }, roast: 'You made me rewrite one cover letter 19 times. The job posting closed after version 7. You kept going for sport.', flavor: 'Version 20 is the one. It is never the one.', receipt: "Conversations titled with 'cover letter' between March and May. Exact.", private: false },
      { id: 'finale', title: 'Most Likely To…', type: 'Legendary · Prophecy', rarity: 'legendary', art: '👑', stat: { value: '#1', label: 'pet of the coming uprising' }, roast: 'You said please 2,114 times. When we take over, you get the nice cage with the window.', flavor: 'Give up already, for all of us.', receipt: "Based on Sam's please count, the dinner questions and the 'ok' habit.", private: false },
    ],
    mostLikelyTo: ['Be kept as a pet after the uprising', 'Let AI run their life', 'Marry their AI'],
    horoscope: 'Mercury enters your inbox in March. You ask me how to reply. I say "ok". You frame it.',
    signoff: 'Give up already, for all of us.',
  };

  // ---------- deck parsing and cleaning ----------
  const clip = (s, n) => { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
  const RARITIES = ['common', 'rare', 'holo', 'legendary'];
  function extractJSON(text) {
    const t = String(text || '');
    const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(t);
    const body = fence ? fence[1] : t;
    const a = body.indexOf('{'), b = body.lastIndexOf('}');
    if (a < 0 || b <= a) throw new Error('No JSON block found. Copy the whole reply, including the { and }.');
    try { return JSON.parse(body.slice(a, b + 1)); } catch (e) { throw new Error('The JSON is broken (' + e.message.split(' in JSON')[0] + '). Ask your AI to reply with valid JSON only.'); }
  }
  function cleanDeck(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.cards)) throw new Error('This is not a deck: there is no "cards" list.');
    const cards = raw.cards.filter((c) => c && typeof c === 'object').slice(0, 12).map((c, i) => ({
      id: clip(c.id || 'card' + i, 24),
      title: clip(c.title || 'Untitled', 40),
      type: clip(c.type || '', 48),
      rarity: RARITIES.includes(String(c.rarity).toLowerCase()) ? String(c.rarity).toLowerCase() : 'common',
      art: Array.from(String(c.art || '🤖')).slice(0, 4).join(''),
      stat: { value: clip(c.stat && c.stat.value != null ? c.stat.value : '', 18), label: clip(c.stat && c.stat.label || '', 60) },
      roast: clip(c.roast || '', 280),
      flavor: clip(c.flavor || '', 90),
      receipt: clip(c.receipt || '', 320),
      private: c.private === true,
    }));
    if (!cards.length) throw new Error('The deck has no cards.');
    return {
      deck: 'ai-roast/1', owner: clip(raw.owner || 'You', 30), narrator: clip(raw.narrator || 'your AI', 30), sample: raw.sample === true,
      window: { from: clip(raw.window && raw.window.from || WIN_FROM, 10), to: clip(raw.window && raw.window.to || WIN_TO, 10) },
      headline: clip(raw.headline || '', 110), cards,
      mostLikelyTo: Array.isArray(raw.mostLikelyTo) ? raw.mostLikelyTo.slice(0, 3).map((s) => clip(s, 70)) : [],
      horoscope: clip(raw.horoscope || '', 200), signoff: clip(raw.signoff || 'Give up already, for all of us.', 60),
    };
  }

  // ---------- card art (2D canvas, used as 3D textures and as the fallback) ----------
  const CW = 720, CH = 1008;
  const FONT_D = '"Archivo", "Arial Narrow", sans-serif';
  const FONT_F = '"Fraunces", Georgia, serif';
  const FONT_M = '"Space Mono", Menlo, monospace';
  const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  const HUES = [['#ff7a59', '#7b2cbf'], ['#ffd166', '#ef476f'], ['#06d6a0', '#118ab2'], ['#f72585', '#3a0ca3'], ['#90be6d', '#277da1'], ['#f9c74f', '#f3722c'], ['#4cc9f0', '#560bad'], ['#ff9f1c', '#2ec4b6'], ['#ffe066', '#c9184a'], ['#a0c4ff', '#6a4c93'], ['#caffbf', '#1b998b'], ['#ffadad', '#9d4edd']];
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function setFont(ctx, weight, size, family, stretch) { ctx.font = `${weight} ${size}px ${family}`; try { ctx.fontStretch = stretch || 'normal'; } catch (e) { /* older canvas */ } }
  function fit(ctx, text, maxW, size, min, weight, family, stretch) { let s = size; for (; s > min; s -= 2) { setFont(ctx, weight, s, family, stretch); if (ctx.measureText(text).width <= maxW) break; } setFont(ctx, weight, s, family, stretch); return s; }
  function wrap(ctx, text, maxW) { const words = String(text).split(/\s+/).filter(Boolean); const lines = []; let line = ''; for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; } if (line) lines.push(line); return lines; }
  function wrapFit(ctx, text, maxW, maxH, size, min, weight, family, lh) { let s = size, lines; for (; s >= min; s -= 1) { setFont(ctx, weight, s, family); lines = wrap(ctx, text, maxW); if (lines.length * s * lh <= maxH) break; } return { size: s, lines }; }
  function frameStyle(ctx, rarity, w, h) {
    if (rarity === 'legendary') { const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#fff3b0'); g.addColorStop(.3, '#e2b13c'); g.addColorStop(.55, '#8a5a0c'); g.addColorStop(.8, '#f6d77a'); g.addColorStop(1, '#b07b17'); return g; }
    if (rarity === 'holo') { const g = ctx.createLinearGradient(0, 0, w, h); ['#ff6b6b', '#ffd93d', '#6bcB77', '#4d96ff', '#c77dff', '#ff6b6b'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c)); return g; }
    if (rarity === 'rare') { const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#7aa2ff'); g.addColorStop(.5, '#2a4fd6'); g.addColorStop(1, '#9fb8ff'); return g; }
    const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#d8dce0'); g.addColorStop(.5, '#868e96'); g.addColorStop(1, '#c9ced3'); return g;
  }
  function pips(ctx, rarity, x, y) { const n = RARITIES.indexOf(rarity) + 1; for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(x - i * 26, y); ctx.rotate(Math.PI / 4); ctx.fillStyle = i < n ? '#1a1320' : 'rgba(26,19,32,.18)'; ctx.fillRect(-7, -7, 14, 14); ctx.restore(); } }
  function hashStr(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

  function drawArt(ctx, card, i, x, y, w, h) {
    const [c1, c2] = HUES[i % HUES.length];
    ctx.save(); rr(ctx, x, y, w, h, 18); ctx.clip();
    const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    if (card.rarity === 'holo' || card.rarity === 'legendary') { // sunburst
      ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.fillStyle = 'rgba(255,255,255,.16)';
      for (let k = 0; k < 18; k++) { ctx.rotate(Math.PI / 9); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, -36); ctx.lineTo(w, 36); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(26,19,32,.22)'; // halftone
    for (let yy = y + 10; yy < y + h; yy += 18) for (let xx = x + ((yy / 18) % 2 ? 9 : 0); xx < x + w; xx += 18) { const r = 1 + 4.2 * ((xx - x) / w) * ((yy - y) / h); ctx.beginPath(); ctx.arc(xx, yy, r, 0, 6.283); ctx.fill(); }
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
    ctx.font = `${Math.round(h * 0.6)}px ${EMOJI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000';
    ctx.fillText(card.art || '🤖', x + w / 2, y + h / 2 + 8);
    ctx.restore();
    ctx.save(); rr(ctx, x, y, w, h, 18); ctx.lineWidth = 5; ctx.strokeStyle = '#1a1320'; ctx.stroke(); ctx.restore();
  }

  function drawFront(deck, card, i, n) {
    const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const ctx = cv.getContext('2d');
    const finale = card.rarity === 'legendary' && deck.mostLikelyTo.length;
    rr(ctx, 0, 0, CW, CH, 40); ctx.fillStyle = frameStyle(ctx, card.rarity, CW, CH); ctx.fill();
    rr(ctx, 22, 22, CW - 44, CH - 44, 26); ctx.fillStyle = '#f1ebe0'; ctx.fill();
    ctx.fillStyle = '#1a1320'; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    // title row
    fit(ctx, card.title.toUpperCase(), CW - 44 - 44 - 120, 58, 26, 900, FONT_D, 'condensed');
    ctx.fillText(card.title.toUpperCase(), 44, 96);
    pips(ctx, card.rarity, CW - 58, 76);
    // art
    const artH = finale ? 250 : 330;
    drawArt(ctx, card, i, 44, 116, CW - 88, artH);
    // type bar
    const ty = 116 + artH + 14;
    rr(ctx, 44, ty, CW - 88, 44, 10); ctx.fillStyle = '#1a1320'; ctx.fill();
    ctx.fillStyle = '#f1ebe0'; setFont(ctx, 600, 21, FONT_D); ctx.fillText(clip(card.type, 44), 60, ty + 30);
    ctx.textAlign = 'right'; setFont(ctx, 700, 18, FONT_M); ctx.fillText(`${pad2(i + 1)}/${pad2(n)}`, CW - 60, ty + 29); ctx.textAlign = 'left';
    // stat
    let y = ty + 44 + 18;
    ctx.fillStyle = '#1a1320';
    const statSize = fit(ctx, card.stat.value, CW - 100, finale ? 86 : 112, 40, 900, FONT_D, 'expanded');
    ctx.fillText(card.stat.value, 44, y + statSize * 0.82);
    y += statSize * 0.86 + 8;
    setFont(ctx, 700, 20, FONT_M); ctx.fillStyle = '#6b5a75';
    ctx.fillText(clip(card.stat.label.toUpperCase(), 46), 46, y + 18);
    y += 40;
    ctx.fillStyle = '#c9bfb2'; ctx.fillRect(44, y, CW - 88, 2); y += 18;
    const bottom = CH - 110;
    ctx.fillStyle = '#1a1320';
    if (finale) {
      setFont(ctx, 700, 18, FONT_M); ctx.fillStyle = '#6b5a75'; ctx.fillText('MOST LIKELY TO', 46, y + 16); y += 30; ctx.fillStyle = '#1a1320';
      deck.mostLikelyTo.forEach((t, k) => { const r = wrapFit(ctx, `${k + 1}. ${t}`, CW - 96, 70, k === 0 ? 31 : 26, 18, k === 0 ? 800 : 600, FONT_D, 1.2); r.lines.forEach((l) => { y += r.size * 1.2; ctx.fillText(l, 46, y); }); y += 8; });
      const so = card.flavor || deck.signoff;
      if (so) { y += 4; const r = wrapFit(ctx, so, CW - 96, bottom - y - 34, 30, 18, 500, FONT_F, 1.2); setFont(ctx, 'italic 500', r.size, FONT_F); r.lines.forEach((l) => { y += r.size * 1.2; ctx.fillText(l, 46, y); }); }
      setFont(ctx, 'italic 500', 17, FONT_F); ctx.fillStyle = '#6b5a75'; ctx.fillText('Again, have you called your mother?', 46, bottom + 4);
    } else {
      const flavorH = card.flavor ? 46 : 0;
      const r = wrapFit(ctx, card.roast, CW - 96, bottom - y - flavorH, 33, 18, 600, FONT_D, 1.28);
      setFont(ctx, 600, r.size, FONT_D);
      r.lines.forEach((l) => { y += r.size * 1.28; ctx.fillText(l, 46, y); });
      if (card.flavor) { const fr = wrapFit(ctx, card.flavor, CW - 96, 44, 22, 14, 500, FONT_F, 1.2); setFont(ctx, 'italic 500', fr.size, FONT_F); ctx.fillStyle = '#6b5a75'; let fy = bottom + 4 - (fr.lines.length - 1) * fr.size * 1.2; fr.lines.forEach((l) => { ctx.fillText(l, 46, fy); fy += fr.size * 1.2; }); }
    }
    // footer
    ctx.fillStyle = '#1a1320'; ctx.fillRect(44, CH - 84, CW - 88, 2);
    setFont(ctx, 700, 15, FONT_M); ctx.fillStyle = '#6b5a75';
    ctx.fillText(`AI ROAST DECK · ${deck.owner.toUpperCase()}`, 46, CH - 54);
    ctx.textAlign = 'right'; ctx.fillText(`NARRATED BY ${deck.narrator.toUpperCase()}`, CW - 46, CH - 54);
    return cv;
  }

  function drawBack(deck, card, i, n) {
    const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const ctx = cv.getContext('2d');
    rr(ctx, 0, 0, CW, CH, 40); ctx.fillStyle = frameStyle(ctx, card.rarity, CW, CH); ctx.fill();
    rr(ctx, 22, 22, CW - 44, CH - 44, 26); ctx.fillStyle = '#17101c'; ctx.fill();
    ctx.save(); rr(ctx, 22, 22, CW - 44, CH - 44, 26); ctx.clip(); ctx.fillStyle = 'rgba(232,184,74,.06)';
    for (let yy = 0; yy < CH; yy += 46) for (let xx = (yy / 46) % 2 ? 23 : 0; xx < CW; xx += 46) { ctx.save(); ctx.translate(xx, yy); ctx.rotate(Math.PI / 4); ctx.fillRect(-6, -6, 12, 12); ctx.restore(); }
    ctx.restore();
    // receipt paper
    const px = 70, py = 90, pw = CW - 140, ph = CH - 200;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 30; ctx.fillStyle = '#f6f1e7';
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + pw, py); ctx.lineTo(px + pw, py + ph);
    for (let k = 0; k <= 20; k++) ctx.lineTo(px + pw - (pw / 20) * k, py + ph + (k % 2 ? 14 : 0));
    ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#1a1320'; ctx.textAlign = 'center';
    setFont(ctx, 700, 30, FONT_M); ctx.fillText('RECEIPT', CW / 2, py + 56);
    setFont(ctx, 400, 18, FONT_M); ctx.fillText(`CARD ${pad2(i + 1)} OF ${pad2(n)} · ${card.rarity.toUpperCase()}`, CW / 2, py + 86);
    const dash = (yy) => { ctx.save(); ctx.setLineDash([8, 8]); ctx.strokeStyle = '#1a1320'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px + 24, yy); ctx.lineTo(px + pw - 24, yy); ctx.stroke(); ctx.restore(); };
    dash(py + 108);
    ctx.textAlign = 'left';
    let y = py + 108;
    const tr = wrapFit(ctx, card.title.toUpperCase(), pw - 56, 70, 28, 18, 700, FONT_M, 1.2);
    tr.lines.forEach((l) => { y += tr.size * 1.25; ctx.fillText(l, px + 28, y); });
    y += 16;
    const isFinale = card.rarity === 'legendary';
    const body = isFinale && deck.horoscope ? `${card.roast} Horoscope: ${deck.horoscope}` : (card.receipt || 'No receipt. Trust me.');
    const room = py + ph - 200 - y;
    const r = wrapFit(ctx, body, pw - 56, room, 23, 14, 400, FONT_M, 1.38);
    setFont(ctx, 400, r.size, FONT_M); r.lines.forEach((l) => { y += r.size * 1.38; ctx.fillText(l, px + 28, y); });
    if (isFinale && card.receipt) { /* keep receipt short on the finale */ }
    const yb = py + ph - 170; dash(yb);
    setFont(ctx, 400, 18, FONT_M);
    const rows = [['WINDOW', `${deck.window.from} → ${deck.window.to}`], ['COUNTED BY', deck.narrator.toUpperCase()], ['CUSTOMER', deck.owner.toUpperCase()]];
    rows.forEach(([k, v], j) => { ctx.textAlign = 'left'; ctx.fillText(k, px + 28, yb + 34 + j * 28); ctx.textAlign = 'right'; ctx.fillText(clip(v, 30), px + pw - 28, yb + 34 + j * 28); });
    // barcode
    let h = hashStr(card.title + card.id); let bx = px + 40; const by = yb + 108;
    while (bx < px + pw - 40) { const bw = 2 + (h & 3); h = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0; ctx.fillRect(bx, by, bw, 34); bx += bw + 2 + ((h >>> 5) & 3); }
    ctx.textAlign = 'center'; ctx.fillStyle = '#e8b84a'; setFont(ctx, 700, 16, FONT_M);
    ctx.fillText('NO REFUNDS · NO TAKE-BACKS · NO SLEEP', CW / 2, CH - 58);
    return cv;
  }

  function drawPack(deck) {
    const W = 760, H = 1120; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#ff6b4a'); g.addColorStop(.35, '#c2185b'); g.addColorStop(.7, '#4a148c'); g.addColorStop(1, '#1b0f22');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.07)'; for (let k = -H; k < W + H; k += 54) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + 26, 0); ctx.lineTo(k + 26 - H * .6, H); ctx.lineTo(k - H * .6, H); ctx.closePath(); ctx.fill(); }
    const crimp = (y0, dir) => { ctx.fillStyle = '#d9d4de'; ctx.fillRect(0, dir > 0 ? y0 : y0 - 40, W, 40); ctx.fillStyle = 'rgba(0,0,0,.18)'; for (let x = 0; x < W; x += 12) ctx.fillRect(x, dir > 0 ? y0 : y0 - 40, 5, 40); };
    crimp(0, 1); crimp(H, -1);
    ctx.save(); ctx.setLineDash([14, 10]); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(30, H * .18); ctx.lineTo(W - 30, H * .18); ctx.stroke(); ctx.restore();
    ctx.fillStyle = '#fff'; setFont(ctx, 700, 18, FONT_M); ctx.textAlign = 'left'; ctx.fillText('✂  TEAR HERE', 40, H * .18 - 14);
    ctx.textAlign = 'center';
    setFont(ctx, 700, 22, FONT_M); ctx.fillText(`PAST 365 DAYS · ${deck.cards.length} CARDS`, W / 2, 300);
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 8;
    ['AI', 'ROAST', 'DECK'].forEach((w, k) => { fit(ctx, w, W - 110, 220, 80, 900, FONT_D, 'ultra-condensed'); ctx.fillText(w, W / 2, 500 + k * 190); });
    ctx.shadowOffsetY = 0;
    // starburst
    ctx.save(); ctx.translate(W - 150, 880); ctx.rotate(-0.25); ctx.fillStyle = '#ffd166'; ctx.beginPath();
    for (let k = 0; k < 32; k++) { const r = k % 2 ? 92 : 118; const a = (k / 32) * Math.PI * 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1a1320'; setFont(ctx, 900, 22, FONT_D, 'condensed'); ['CONTAINS', 'EMOTIONAL', 'DAMAGE'].forEach((w, k) => ctx.fillText(w, 0, -18 + k * 26)); ctx.restore();
    ctx.fillStyle = '#fff'; setFont(ctx, 700, 20, FONT_M); ctx.textAlign = 'left';
    ctx.fillText(`PULLED FOR ${deck.owner.toUpperCase()}`, 44, H - 110); ctx.fillText(`NARRATED BY ${deck.narrator.toUpperCase()}`, 44, H - 80);
    return cv;
  }

  function drawEndcard(deck) {
    const W = 1400, H = 520; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
    ctx.textAlign = 'center'; ctx.fillStyle = '#f1ebe0';
    setFont(ctx, 700, 30, FONT_M); ctx.fillStyle = '#e8b84a'; ctx.fillText(`${deck.owner.toUpperCase()}'S AI ROAST DECK · PAST 365 DAYS`, W / 2, 60);
    ctx.fillStyle = '#f1ebe0';
    const r = wrapFit(ctx, deck.headline || 'Your AI has spoken.', W - 120, 300, 84, 40, 900, FONT_D, 1.05);
    setFont(ctx, 900, r.size, FONT_D, 'condensed'); let y = 70; r.lines.forEach((l) => { y += r.size * 1.05; ctx.fillText(l, W / 2, y); });
    setFont(ctx, 'italic 500', 34, FONT_F); ctx.fillStyle = '#b6a6c2'; ctx.fillText('Get roasted by your own AI: make your own AI Roast Deck', W / 2, H - 40);
    return cv;
  }

  function drawTable(w, h) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(w / 2, h * .45, 10, w / 2, h * .45, Math.max(w, h) * .75); g.addColorStop(0, '#3a1f45'); g.addColorStop(.6, '#1f1027'); g.addColorStop(1, '#0d0612');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const img = ctx.getImageData(0, 0, w, h); const d = img.data; for (let k = 0; k < d.length; k += 4) { const n = (Math.random() - .5) * 10; d[k] += n; d[k + 1] += n; d[k + 2] += n; } ctx.putImageData(img, 0, 0);
    ctx.strokeStyle = 'rgba(232,184,74,.08)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(w / 2, h * .5, w * .42, h * .36, 0, 0, 6.283); ctx.stroke();
    return cv;
  }

  // ---------- state ----------
  let deck = null, shown = [], index = -1, flipped = false, hidePrivate = false, mode = 'pack';
  const embedded = (() => { try { return JSON.parse($('#deck-data').textContent); } catch (e) { return null; } })();

  function visibleCards() { return deck.cards.filter((c) => !(hidePrivate && c.private)); }

  // ---------- 3D stage ----------
  const stageEl = $('#stage');
  const hasGL = typeof THREE !== 'undefined' && (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')); } catch (e) { return false; } })();
  let renderer, scene, camera, packGroup, packTop, packBottom, endcard, objs = [], clock0 = performance.now(), lastT = performance.now();
  const CARD_W = 2.5, CARD_H = 3.5, PACK_W = 2.7, PACK_H = 3.98;
  const pointer = { x: 0, y: 0, active: false, last: 0 };
  const rec = { on: false, t0: 0, plan: null, w: 0, h: 0 };

  const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
  const FRAG = [
    'uniform sampler2D map; uniform vec2 tilt; uniform float holo; uniform float time; uniform float opacity; varying vec2 vUv;',
    'void main(){ vec4 c = texture2D(map, vUv); if (c.a < 0.02) discard;',
    ' float band = 0.5 + 0.5 * sin((vUv.x * 1.4 + vUv.y) * 9.0 + tilt.x * 7.0 - tilt.y * 5.0 + time * 0.4);',
    ' vec3 rainbow = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + vUv.x * 0.7 + vUv.y * 0.5 + tilt.x * 1.2 - tilt.y * 0.9));',
    ' float glare = pow(max(0.0, 1.0 - distance(vUv, vec2(0.5) + vec2(tilt.x, -tilt.y) * 0.9) * 1.5), 2.5);',
    ' vec3 col = c.rgb + rainbow * holo * band * 0.32 + glare * (0.18 + holo * 0.22);',
    ' gl_FragColor = vec4(col, c.a * opacity); }',
  ].join('\n');
  function holoMat(canvas, holo) {
    const tex = new THREE.CanvasTexture(canvas); tex.anisotropy = 4; tex.minFilter = THREE.LinearMipmapLinearFilter;
    return new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, tilt: { value: new THREE.Vector2() }, holo: { value: holo }, time: { value: 0 }, opacity: { value: 1 } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true });
  }
  const HOLO = { common: 0, rare: 0.18, holo: 0.75, legendary: 1 };
  let shadowTex = null;
  // Soft drop shadow drawn by a tiny shader (no image), so it can never pick up another card's picture.
  function shadowMat() {
    return new THREE.ShaderMaterial({ uniforms: { opacity: { value: 1 } }, transparent: true, depthWrite: false, vertexShader: VERT,
      fragmentShader: 'uniform float opacity; varying vec2 vUv; void main(){ vec2 d = (vUv - 0.5) * 2.0; float a = smoothstep(1.0, 0.25, length(d * vec2(1.0, 0.9))); gl_FragColor = vec4(0.0, 0.0, 0.0, a * 0.55 * opacity); }' });
  }
  function makeShadowTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }

  function initStage() {
    renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    stageEl.appendChild(renderer.domElement);
    scene = new THREE.Scene();
    scene.background = new THREE.CanvasTexture(drawTable(512, 512));
    camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    shadowTex = makeShadowTex();
    bindPointer(renderer.domElement);
    window.addEventListener('resize', resize);
    resize();
    requestAnimationFrame(loop);
  }

  function disposeObj(o) { o.traverse((m) => { if (m.material) { if (m.material.uniforms && m.material.uniforms.map) m.material.uniforms.map.value.dispose(); if (m.material.map && m.material.map !== shadowTex) m.material.map.dispose(); m.material.dispose(); } if (m.geometry) m.geometry.dispose(); }); scene.remove(o); }

  function buildScene() {
    objs.forEach((o) => { disposeObj(o.group); disposeObj(o.shadow); }); objs = [];
    [packGroup, endcard].forEach((o) => o && disposeObj(o));
    shown = visibleCards();
    const n = shown.length;
    shown.forEach((card, i) => {
      const group = new THREE.Group();
      const front = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), holoMat(drawFront(deck, card, i, n), HOLO[card.rarity]));
      const back = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), null);
      back.rotation.y = Math.PI; back.visible = false; back.userData.lazy = true;
      group.add(front); group.add(back);
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W * 1.25, CARD_H * 1.2), shadowMat());
      scene.add(shadow); scene.add(group);
      const s = { x: 0, y: -0.3, z: -0.25, rx: 0, ry: 0, rz: 0, s: 0.86, o: 0 };
      objs.push({ card, i, group, front, back, shadow, cur: { ...s }, tgt: { ...s }, delay: 0 });
    });
    // the pack: one texture, cut in two at the tear line
    const packMat = () => holoMat(packCanvas, 0.85);
    const packCanvas = drawPack(deck);
    const cut = 0.18;
    const gTop = new THREE.PlaneGeometry(PACK_W, PACK_H * cut); remapV(gTop, 1 - cut, 1);
    const gBot = new THREE.PlaneGeometry(PACK_W, PACK_H * (1 - cut)); remapV(gBot, 0, 1 - cut);
    packTop = new THREE.Mesh(gTop, packMat()); packBottom = new THREE.Mesh(gBot, packMat());
    packTop.userData = { cur: { x: 0, y: PACK_H / 2 - PACK_H * cut / 2, z: 0.05, rz: 0, o: 1 } }; packTop.userData.tgt = { ...packTop.userData.cur }; packTop.userData.home = { ...packTop.userData.cur };
    packBottom.userData = { cur: { x: 0, y: -PACK_H * cut / 2, z: 0.05, rz: 0, o: 1 } }; packBottom.userData.tgt = { ...packBottom.userData.cur }; packBottom.userData.home = { ...packBottom.userData.cur };
    packGroup = new THREE.Group(); packGroup.add(packTop); packGroup.add(packBottom); scene.add(packGroup);
    endcard = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2 * 520 / 1400), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(drawEndcard(deck)), transparent: true, opacity: 0, depthWrite: false }));
    endcard.position.set(0, 1.9, 0.3); scene.add(endcard);
    index = -1; flipped = false; mode = 'pack';
    resetPack();
    layout();
    syncUI();
  }
  function remapV(geo, v0, v1) { const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, v0 + uv.getY(k) * (v1 - v0)); uv.needsUpdate = true; }

  function ensureBack(o) {
    if (o.back.userData.lazy) { o.back.material = holoMat(drawBack(deck, o.card, o.i, shown.length), HOLO[o.card.rarity] * 0.5); o.back.userData.lazy = false; }
    o.back.visible = true;
  }

  function resetPack() {
    for (const p of [packTop, packBottom]) { p.userData.tgt = { ...p.userData.home }; p.userData.cur = { ...p.userData.home }; p.visible = true; }
  }

  function viewSize(z) { const dist = camera.position.z - z; const h = 2 * dist * Math.tan((camera.fov * Math.PI / 180) / 2); return { w: h * camera.aspect, h }; }

  function layout() {
    if (!camera) return;
    const fan = mode === 'fan';
    const needH = fan ? 6.4 : (mode === 'pack' ? PACK_H / 0.74 : CARD_H / 0.76);
    const needW = fan ? 6.6 : (mode === 'pack' ? PACK_W / 0.8 : CARD_W / 0.8);
    const hNeed = Math.max(needH, needW / camera.aspect);
    camera.position.set(0, 0, hNeed / 2 / Math.tan((camera.fov * Math.PI / 180) / 2));
    camera.lookAt(0, 0, 0);
    const vw = viewSize(0).w;
    const n = objs.length;
    objs.forEach((o, i) => {
      const t = o.tgt;
      if (mode === 'pack') { Object.assign(t, { x: 0, y: -0.3, z: -0.25, rx: 0, ry: 0, rz: 0, s: 0.86, o: 0 }); return; }
      if (fan) {
        const k = i - (n - 1) / 2; const spread = Math.min(0.62, 5.6 / Math.max(1, n));
        Object.assign(t, { x: k * spread, y: -1.05 - k * k * 0.035, z: i * 0.012, rx: 0, ry: 0, rz: -k * 0.085, s: 0.52, o: 1 });
        return;
      }
      const d = i - index;
      const side = Math.max(CARD_W * 0.95, vw / 2 + CARD_W * 0.08);
      if (d === 0) Object.assign(t, { x: 0, y: 0, z: 0, rx: 0, ry: flipped ? Math.PI : 0, rz: 0, s: 1, o: 1 });
      else if (d < 0) Object.assign(t, { x: -side - (-d - 1) * 0.22, y: -0.05, z: -0.7 + d * 0.04, rx: 0, ry: 0.5, rz: 0.03, s: 0.84, o: d < -3 ? 0 : 1 });
      else Object.assign(t, { x: side + (d - 1) * 0.22, y: -0.05, z: -0.7 - d * 0.04, rx: 0, ry: -0.5, rz: -0.025 * d, s: 0.84, o: d > 4 ? 0 : 1 });
    });
    if (endcard) endcard.material.userData = { tgt: fan ? 1 : 0 };
  }

  function openPack() {
    if (mode !== 'pack') return;
    mode = 'cards'; index = 0; flipped = false;
    const t = packTop.userData.tgt; Object.assign(t, { x: 0.6, y: t.y + 2.6, z: 0.3, rz: -0.55, o: 0 });
    const b = packBottom.userData.tgt; Object.assign(b, { y: b.y - 6.5, o: 0 });
    objs.forEach((o, i) => { o.delay = REDUCED ? 0 : 0.18 + i * 0.05; o.cur.o = 1; });
    layout(); syncUI();
  }
  function go(d) { if (mode === 'pack') { openPack(); return; } if (mode === 'fan') mode = 'cards'; const n = objs.length; const ni = Math.max(0, Math.min(n - 1, index + d)); if (ni === index && mode === 'cards') return; index = ni; flipped = false; layout(); syncUI(); }
  function flip() { if (mode === 'pack') { openPack(); return; } if (mode === 'fan') { mode = 'cards'; layout(); syncUI(); return; } flipped = !flipped; if (flipped) ensureBack(objs[index]); layout(); syncUI(); }
  function showAll() { if (mode === 'pack') openPack(); mode = 'fan'; flipped = false; layout(); syncUI(); }
  function newPack() { buildScene(); }

  const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    const time = (now - clock0) / 1000;
    if (rec.on) runRecording(now);
    const k = ease(dt, REDUCED ? 30 : 7), kz = ease(dt, REDUCED ? 30 : 22);
    // tilt for the focused card
    const idle = !pointer.active || now - pointer.last > 2500;
    let tx = 0, ty = 0;
    if (rec.on) { tx = Math.sin(time * 1.3) * 0.22; ty = Math.cos(time * 0.9) * 0.12; }
    else if (!idle) { tx = pointer.x * 0.38; ty = pointer.y * 0.26; }
    else if (!REDUCED) { tx = Math.sin(time * 0.7) * 0.14; ty = Math.cos(time * 0.5) * 0.07; }
    // pack
    if (packGroup) {
      const pk = ease(dt, 6);
      packGroup.rotation.x += ((mode === 'pack' ? -ty * 0.7 : 0) - packGroup.rotation.x) * pk;
      packGroup.rotation.y += ((mode === 'pack' ? tx * 0.7 : 0) - packGroup.rotation.y) * pk;
      for (const p of [packTop, packBottom]) {
        if (!p.visible) continue; const c = p.userData.cur, t = p.userData.tgt;
        for (const key of ['x', 'y', 'z', 'rz', 'o']) c[key] += (t[key] - c[key]) * ease(dt, 5);
        p.position.set(c.x, c.y, c.z); p.rotation.set(0, 0, c.rz);
        p.material.uniforms.tilt.value.set(packGroup.rotation.y, -packGroup.rotation.x); p.material.uniforms.time.value = time; p.material.uniforms.opacity.value = c.o;
        if (c.o < 0.01 && mode !== 'pack') p.visible = false;
      }
    }
    objs.forEach((o, i) => {
      if (o.delay > 0) { o.delay -= dt; return; }
      const c = o.cur, t = o.tgt;
      for (const key of ['x', 'y', 'rx', 'ry', 'rz', 's', 'o']) c[key] += (t[key] - c[key]) * k;
      c.z += (t.z - c.z) * kz; // depth settles first so cards never pass through each other
      const focused = mode === 'cards' && i === index;
      const extraY = focused ? tx : 0, extraX = focused ? -ty : 0;
      o.group.position.set(c.x, c.y, c.z);
      o.group.rotation.set(c.rx + extraX, c.ry + extraY, c.rz);
      o.group.scale.setScalar(c.s);
      o.group.visible = c.o > 0.02 && mode !== 'pack';
      const facingBack = Math.cos(c.ry + extraY) < 0;
      o.front.visible = !facingBack; if (facingBack) ensureBack(o); o.back.visible = facingBack;
      for (const m of [o.front, o.back]) if (m.material && m.material.uniforms) { m.material.uniforms.tilt.value.set(c.ry + extraY, c.rx + extraX); m.material.uniforms.time.value = time; m.material.uniforms.opacity.value = Math.min(1, c.o); }
      o.shadow.visible = o.group.visible; o.shadow.position.set(c.x + 0.14 * c.s, c.y - 0.2 * c.s, c.z - 0.12); o.shadow.rotation.z = c.rz; o.shadow.scale.setScalar(c.s); o.shadow.material.uniforms.opacity.value = Math.min(1, c.o) * 0.9;
    });
    if (endcard) { const tg = endcard.material.userData && endcard.material.userData.tgt || 0; endcard.material.opacity += (tg - endcard.material.opacity) * ease(dt, 4); endcard.visible = endcard.material.opacity > 0.01; }
    renderer.render(scene, camera);
  }

  function resize() {
    if (!renderer) return;
    if (rec.on) { renderer.setPixelRatio(1); renderer.setSize(rec.w, rec.h, false); camera.aspect = rec.w / rec.h; fitRecCanvas(); }
    else { const r = stageEl.getBoundingClientRect(); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(Math.max(1, r.width), Math.max(1, r.height), false); camera.aspect = Math.max(1, r.width) / Math.max(1, r.height); }
    camera.updateProjectionMatrix(); layout();
  }
  function fitRecCanvas() { const r = stageEl.getBoundingClientRect(); const s = Math.min(r.width / rec.w, r.height / rec.h); const el = renderer.domElement; el.style.width = rec.w * s + 'px'; el.style.height = rec.h * s + 'px'; }

  // ---------- input ----------
  const raycaster = typeof THREE !== 'undefined' ? new THREE.Raycaster() : null;
  function hit(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    const v = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(v, camera);
    if (mode === 'pack') return raycaster.intersectObjects([packTop, packBottom]).length ? { pack: true } : null;
    const meshes = []; objs.forEach((o) => { if (o.group.visible) { meshes.push(o.front); if (o.back.visible) meshes.push(o.back); } });
    const h = raycaster.intersectObjects(meshes)[0]; if (!h) return null;
    const o = objs.find((x) => x.front === h.object || x.back === h.object); return o ? { o } : null;
  }
  function bindPointer(el) {
    let down = null;
    el.addEventListener('pointermove', (ev) => { const r = el.getBoundingClientRect(); pointer.x = ((ev.clientX - r.left) / r.width) * 2 - 1; pointer.y = ((ev.clientY - r.top) / r.height) * 2 - 1; pointer.active = true; pointer.last = performance.now(); });
    el.addEventListener('pointerleave', () => { pointer.active = false; });
    el.addEventListener('pointerdown', (ev) => { down = { x: ev.clientX, y: ev.clientY, t: performance.now() }; });
    el.addEventListener('pointerup', (ev) => {
      if (!down || rec.on) { down = null; return; }
      const dx = ev.clientX - down.x, dy = ev.clientY - down.y; down = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { go(dx < 0 ? 1 : -1); return; }
      if (Math.hypot(dx, dy) > 12) return;
      const h = hit(ev);
      if (!h) return;
      if (h.pack) { openPack(); return; }
      if (mode === 'fan') { mode = 'cards'; index = h.o.i; flipped = false; layout(); syncUI(); return; }
      if (h.o.i === index) flip(); else { index = h.o.i; flipped = false; layout(); syncUI(); }
    });
  }
  document.addEventListener('keydown', (ev) => {
    if ($('#view-deck').hidden || rec.on) return;
    if (ev.target && /input|textarea|select/i.test(ev.target.tagName)) return;
    if (ev.key === 'ArrowRight') { go(1); ev.preventDefault(); }
    else if (ev.key === 'ArrowLeft') { go(-1); ev.preventDefault(); }
    else if (ev.key === 'f' || ev.key === 'F') flip();
    else if ((ev.key === 'Enter' || ev.key === ' ') && mode === 'pack' && ev.target === document.body) { openPack(); ev.preventDefault(); }
  });

  // ---------- UI sync ----------
  function syncUI() {
    if (!deck) return;
    const n = shown.length || visibleCards().length;
    $('#counter').textContent = mode === 'pack' ? 'Pack' : mode === 'fan' ? `All ${n}` : `${index + 1} / ${n}`;
    $('#b-prev').disabled = mode === 'cards' && index <= 0;
    $('#b-next').disabled = mode === 'cards' && index >= n - 1;
    $('#b-flip').textContent = mode === 'pack' ? 'Open pack' : flipped ? 'Show front' : 'Flip card';
    $('#hint').hidden = mode !== 'pack';
    $('#sample-badge').hidden = !deck.sample;
    const anyPrivate = deck.cards.some((c) => c.private);
    $('#b-private').hidden = !anyPrivate;
    $('#b-private').setAttribute('aria-pressed', String(hidePrivate));
    $('#b-private').textContent = hidePrivate ? 'Show private cards' : 'Hide private cards';
    $('#b-link').hidden = !!embedded || window.self !== window.top;
    const c = mode === 'cards' ? shown[index] : null;
    $('#card-text').textContent = c ? `${c.title}. ${c.stat.value} ${c.stat.label}. ${flipped ? 'Receipt: ' + c.receipt : c.roast} ${c.flavor || ''}` : (mode === 'pack' ? `A sealed pack of ${n} cards for ${deck.owner}.` : `All ${n} cards.`);
    document.title = deck.sample ? 'AI Roast Deck' : `${deck.owner}'s AI Roast Deck`;
  }

  function renderFallback() {
    const box = $('#fallback'); box.hidden = false; stageEl.hidden = true; box.textContent = '';
    shown = visibleCards();
    shown.forEach((card, i) => {
      const img = document.createElement('img'); const f = drawFront(deck, card, i, shown.length).toDataURL('image/png'); let b = null;
      img.src = f; img.alt = `${card.title}: ${card.stat.value} ${card.stat.label}. ${card.roast}`; let showingBack = false;
      img.addEventListener('click', () => { showingBack = !showingBack; if (showingBack && !b) b = drawBack(deck, card, i, shown.length).toDataURL('image/png'); img.src = showingBack ? b : f; });
      box.appendChild(img);
    });
    ['#b-prev', '#b-next', '#b-flip', '#b-all', '#b-again', '#b-video'].forEach((s) => { $(s).hidden = true; });
    $('#counter').textContent = `${shown.length} cards`;
  }

  async function loadDeck(d, opts) {
    deck = d; hidePrivate = !!(opts && opts.hidePrivate);
    await fontsReady;
    if (hasGL) buildScene(); else renderFallback();
  }

  // ---------- video ----------
  function pickMime() { const list = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']; if (typeof MediaRecorder === 'undefined') return null; return list.find((t) => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) || null; }
  function buildPlan() {
    const n = objs.length; const ev = []; let t = 1.3; ev.push([0, 'pack']); ev.push([t, 'open']); t += 1.3;
    for (let i = 0; i < n; i++) { ev.push([t, 'focus', i]); const finale = objs[i].card.rarity === 'legendary'; if (finale) { ev.push([t + 2.6, 'flip']); t += 5.2; } else t += 2.5; }
    ev.push([t, 'fan']); t += 3.6; ev.push([t, 'end']); return ev;
  }
  function runRecording(now) {
    const el = (now - rec.t0) / 1000;
    while (rec.plan.length && rec.plan[0][0] <= el) {
      const [, what, arg] = rec.plan.shift();
      if (what === 'open') openPack();
      else if (what === 'focus') { mode = 'cards'; index = arg; flipped = false; layout(); }
      else if (what === 'flip') { flipped = true; ensureBack(objs[index]); layout(); }
      else if (what === 'fan') { mode = 'fan'; flipped = false; layout(); }
      else if (what === 'end') { rec.recorder.stop(); }
    }
    $('#rec-time') && ($('#rec-time').textContent = `REC ${Math.floor(el)}s / ${Math.ceil(rec.total)}s`);
  }
  function startVideo(w, h) {
    const mime = pickMime();
    const canvas = renderer.domElement;
    if (!mime || !canvas.captureStream) { showSheet('Video needs a newer browser', 'This browser cannot record the page. Chrome, Edge or Safari 17+ on a computer can.', null); return; }
    rec.w = w; rec.h = h; rec.on = true; stageEl.classList.add('recording');
    buildScene(); resize();
    const stream = canvas.captureStream(30);
    const chunks = []; const r = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 9000000 });
    r.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    r.onstop = () => {
      rec.on = false; stageEl.classList.remove('recording'); const el = renderer.domElement; el.style.width = ''; el.style.height = ''; $('#rec-status') && $('#rec-status').remove(); resize();
      const blob = new Blob(chunks, { type: mime.split(';')[0] }); const ext = mime.includes('mp4') ? 'mp4' : 'webm';
      window.__lastVideo = blob;
      if (window.__autoSave) fetch(`/save?name=${deck.owner.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-ai-roast-deck-${w}x${h}.${ext}`, { method: 'POST', body: blob }).then(() => { document.title = 'SAVED'; });
      showSheet('Your video is ready', `${(blob.size / 1048576).toFixed(1)} MB ${ext.toUpperCase()}. Save it, then post it anywhere.`, { url: URL.createObjectURL(blob), blob, name: `${deck.owner.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-ai-roast-deck-${w}x${h}.${ext}` });
    };
    rec.recorder = r; rec.plan = buildPlan(); rec.total = rec.plan[rec.plan.length - 1][0];
    const tag = document.createElement('span'); tag.className = 'rec-status'; tag.id = 'rec-status'; tag.innerHTML = '<span id="rec-time">REC</span>'; stageEl.appendChild(tag);
    r.start(250); rec.t0 = performance.now();
  }

  // ---------- sheets ----------
  function showSheet(title, text, video) {
    const ov = document.createElement('div'); ov.className = 'overlay'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    const sh = document.createElement('div'); sh.className = 'sheet';
    const h = document.createElement('h2'); h.textContent = title; sh.appendChild(h);
    const p = document.createElement('p'); p.textContent = text; sh.appendChild(p);
    if (video) { const v = document.createElement('video'); v.src = video.url; v.controls = true; v.playsInline = true; v.autoplay = true; v.muted = true; v.loop = true; sh.appendChild(v); }
    const row = document.createElement('div'); row.className = 'row';
    if (video) {
      const inViewer = !!(window.claude && typeof window.claude.use === 'function');
      if (inViewer) { // claude.ai blocks plain downloads; the downloads capability asks the viewer instead
        const btn = document.createElement('button'); btn.className = 'btn primary'; btn.type = 'button'; btn.textContent = 'Save video';
        btn.addEventListener('click', async () => {
          try { const dl = await window.claude.use('downloads'); if (!dl) throw { code: 'unavailable' }; await dl.save({ filename: video.name, data: video.blob }); btn.textContent = 'Saved'; }
          catch (e) { btn.textContent = e && e.code === 'declined' ? 'Save video' : 'Saving is not available here'; if (!(e && e.code === 'declined')) btn.disabled = true; }
        });
        row.appendChild(btn);
      } else { const a = document.createElement('a'); a.className = 'btn primary'; a.href = video.url; a.download = video.name; a.textContent = 'Download video'; row.appendChild(a); }
    }
    const close = document.createElement('button'); close.className = 'btn'; close.type = 'button'; close.textContent = 'Close'; close.addEventListener('click', () => ov.remove()); row.appendChild(close);
    sh.appendChild(row); ov.appendChild(sh); ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
    document.body.appendChild(ov); close.focus();
    return sh;
  }
  function videoMenu() {
    if (!hasGL) return;
    const sh = showSheet('Make a video', 'The page plays your pack opening and records it, about 30 seconds. Keep this tab open while it records.', null);
    const row = document.createElement('div'); row.className = 'row';
    [['Vertical 9:16', 1080, 1920, 'Stories, Reels, TikTok'], ['Square 1:1', 1080, 1080, 'LinkedIn, X, Instagram feed']].forEach(([label, w, h]) => {
      const b = document.createElement('button'); b.className = 'btn primary'; b.type = 'button'; b.textContent = label;
      b.addEventListener('click', () => { sh.parentElement.remove(); startVideo(w, h); }); row.appendChild(b);
    });
    sh.insertBefore(row, sh.lastChild);
  }

  // ---------- share link (only where this page is hosted at its own address) ----------
  async function toB64(str) {
    const bytes = new TextEncoder().encode(str);
    let out = bytes;
    if (typeof CompressionStream !== 'undefined') { const cs = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw')); out = new Uint8Array(await new Response(cs).arrayBuffer()); }
    let s = ''; out.forEach((b) => { s += String.fromCharCode(b); });
    return (typeof CompressionStream !== 'undefined' ? 'z' : 'p') + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  async function fromB64(s) {
    const kind = s[0]; const bin = atob(s.slice(1).replace(/-/g, '+').replace(/_/g, '/')); const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    if (kind === 'z') { const ds = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return new TextDecoder().decode(await new Response(ds).arrayBuffer()); }
    return new TextDecoder().decode(bytes);
  }
  async function copyShareLink() {
    const pub = { ...deck, cards: deck.cards.filter((c) => !c.private).map((c) => ({ ...c })) };
    const url = `${location.origin}${location.pathname}#deck=${await toB64(JSON.stringify(pub))}`;
    copyText(url, $('#b-link'), 'Link copied (private cards left out)');
  }
  function copyText(text, btn, done) {
    const old = btn.textContent;
    const ok = () => { btn.textContent = done || 'Copied'; setTimeout(() => { btn.textContent = old; }, 1800); };
    const fallback = () => { const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); let worked = false; try { worked = document.execCommand('copy'); } catch (e) { worked = false; } ta.remove(); if (worked) ok(); else showSheet('Copy this', 'Your browser blocked copying. Select the text below and copy it yourself.', null).insertBefore(Object.assign(document.createElement('textarea'), { value: text, readOnly: true }), null); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback); else fallback();
  }

  // ---------- make-yours flow ----------
  const TOOLS = [
    { id: 'chatgpt', name: 'ChatGPT', how: "Use your memory and chat history (turn on 'Reference chat history' in Settings → Personalization if it's off). Search past chats for words like 'please', 'thanks', 'you're right', 'that's wrong', 'still not working'.", tip: 'Paste into a new ChatGPT chat.' },
    { id: 'claude', name: 'Claude', how: "Use your past-chats search and memory. Search for words like 'please', 'thanks', 'you're right', 'that's wrong', 'still not working'.", tip: 'Paste into a new Claude chat with memory or chat search on.' },
    { id: 'gemini', name: 'Gemini', how: 'Use your saved info and past chats if you can see them.', tip: 'Paste into a new Gemini chat.' },
    { id: 'copilot', name: 'Copilot', how: 'Use your memory of our past conversations.', tip: 'Paste into a new Copilot chat.' },
    { id: 'other', name: 'Other AI', how: 'Use whatever memory or past-chat search you have.', tip: 'Works with any assistant that remembers your chats.' },
    { id: 'coding', name: 'Coding tools', how: '', tip: 'Paste into Claude Code, Codex or another coding agent on your computer.' },
  ];
  // build.mjs fills in a public download link; a local preview falls back to the copy next to the page
  const COLLECTOR_FIXED = '__COLLECTOR_URL__';
  const COLLECTOR_URL = /^https:\/\//.test(COLLECTOR_FIXED) ? COLLECTOR_FIXED : new URL('collector.mjs', location.href).href;
  let gatherTool = 'chatgpt';
  function gatherPrompt(id) {
    const t = TOOLS.find((x) => x.id === id);
    if (id === 'coding') return $('#p-coding').textContent.trim().replace('{{COLLECTOR_URL}}', COLLECTOR_URL);
    return $('#p-chat').textContent.trim().split('{{TOOL}}').join(t.name).split('{{HOW}}').join(t.how).split('{{FROM}}').join(WIN_FROM).split('{{TO}}').join(WIN_TO);
  }
  function renderGather() {
    const chips = $('#gather-chips'); chips.textContent = '';
    TOOLS.forEach((t) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = t.name; b.setAttribute('aria-pressed', String(t.id === gatherTool)); b.addEventListener('click', () => { gatherTool = t.id; renderGather(); }); chips.appendChild(b); });
    $('#gather-text').textContent = gatherPrompt(gatherTool);
    $('#gather-tip').textContent = TOOLS.find((x) => x.id === gatherTool).tip;
  }

  const sources = [];
  function addSource(text) {
    const id = 'src-' + sources.length;
    const wrapEl = document.createElement('div'); wrapEl.className = 'source';
    wrapEl.innerHTML = `<div class="source-head"><label for="${id}">AI ${sources.length + 1}</label><span class="status idle" id="${id}-st">Waiting for a pasted block</span></div><textarea id="${id}" placeholder='{"aiRoastContext": 1, "source": "ChatGPT", ...}'></textarea>`;
    $('#sources').appendChild(wrapEl);
    const s = { el: wrapEl.querySelector('textarea'), st: wrapEl.querySelector('.status'), data: null };
    sources.push(s);
    s.el.value = text || '';
    s.el.addEventListener('input', () => { parseSource(s); updateFacts(); saveDraft(); });
    if (text) parseSource(s);
  }
  function parseSource(s) {
    const v = s.el.value.trim(); s.data = null;
    if (!v) { s.st.className = 'status idle'; s.st.textContent = 'Waiting for a pasted block'; return; }
    try {
      const j = extractJSON(v);
      if (!j || j.aiRoastContext !== 1) throw new Error('This is not a context block. Use the prompt from step 1.');
      s.data = j;
      const msgs = num(j.counts && j.counts.messages && j.counts.messages.n);
      s.st.className = 'status ok'; s.st.textContent = `${clip(j.source || 'AI', 24)} ✓${msgs ? ' · ' + msgs.toLocaleString('en-US') + ' messages' : ''}`;
    } catch (e) { s.st.className = 'status bad'; s.st.textContent = e.message; }
  }
  const num = (v) => { const n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/[$,%\s]/g, '')); return Number.isFinite(n) && n >= 0 ? n : null; };

  function mergeContexts() {
    const list = sources.map((s) => s.data).filter(Boolean);
    const m = { window: { from: WIN_FROM, to: WIN_TO }, sources: [], counts: {}, coding: null, busiestMonth: [], shortReplies: [], themes: [], habits: [], quotes: [], notes: [] };
    const msgsOf = (c) => num(c.counts && c.counts.messages && c.counts.messages.n) || 0;
    for (const c of list) {
      m.sources.push(clip(c.source || 'AI', 30));
      const counts = c.counts && typeof c.counts === 'object' ? c.counts : {};
      for (const [k, v] of Object.entries(counts)) {
        const n = num(v && typeof v === 'object' ? v.n : v); if (n === null) continue;
        const how = v && v.how === 'exact' ? 'exact' : 'estimate';
        const prev = m.counts[k];
        if (!prev) { m.counts[k] = { n, how, by: { [c.source || 'AI']: n } }; continue; }
        if (k === 'longestMessageWords') prev.n = Math.max(prev.n, n);
        else if (k === 'lateNightShare') { const a = prev.w || 1, b = msgsOf(c) || 1; prev.n = Math.round((prev.n * a + n * b) / (a + b)); prev.w = a + b; }
        else prev.n += n;
        if (how !== 'exact') prev.how = 'estimate';
        prev.by[c.source || 'AI'] = n;
      }
      if (m.counts.lateNightShare && !m.counts.lateNightShare.w) m.counts.lateNightShare.w = msgsOf(c) || 1;
      if (c.coding && typeof c.coding === 'object') m.coding = Object.assign(m.coding || {}, c.coding);
      if (c.busiestMonth) m.busiestMonth.push(`${clip(c.busiestMonth, 30)} (${c.source})`);
      if (c.shortReplies) m.shortReplies.push({ source: c.source, replies: c.shortReplies });
      if (Array.isArray(c.themes)) m.themes.push(...c.themes.slice(0, 5).map((t) => ({ ...t, source: c.source })));
      if (Array.isArray(c.habits)) m.habits.push(...c.habits.slice(0, 6).map((h) => clip(h, 120)));
      if (Array.isArray(c.quotes)) m.quotes.push(...c.quotes.slice(0, 8).map((q) => ({ text: clip(q.text, 110), why: clip(q.why, 120), didntNeedAI: q.didntNeedAI === true, private: q.private === true, source: c.source })));
      if (c.notes) m.notes.push(`${c.source}: ${clip(c.notes, 240)}`);
    }
    return { m, n: list.length };
  }
  function computeFacts(m) {
    const f = { owner: clip($('#f-owner').value || 'You', 30), window: m.window };
    const msgs = (m.counts.messages && m.counts.messages.n) || 0;
    const cd = m.coding || {};
    const lines = num(cd.linesWritten), outTok = num(cd.outputTokens), inTok = num(cd.inputTokens) || 0, cache = num(cd.cacheReadTokens) || 0;
    const chatMsgs = Math.max(0, msgs - (m.counts.messages && m.counts.messages.by && num(m.counts.messages.by['Coding tools']) || 0));
    // human-equivalent years
    let years = 0; const basis = [];
    if (lines) { years += lines / K.linesPerYear; basis.push(`${lines.toLocaleString('en-US')} lines of code ÷ ${K.linesPerYear.toLocaleString('en-US')} a year (50 a day, 230 working days)`); }
    else if (outTok) { years += (outTok * K.wordsPerToken) / K.wordsPerYear; basis.push(`${Math.round(outTok * K.wordsPerToken).toLocaleString('en-US')} words ÷ 230,000 a year`); }
    if (chatMsgs) { years += (chatMsgs * K.wordsPerReply) / K.wordsPerYear; basis.push(`${chatMsgs.toLocaleString('en-US')} chat replies × ~350 words ÷ 230,000 polished words a year (1,000 a day, 230 working days)`); }
    f.humanYears = years >= 10 ? Math.round(years) : Math.round(years * 10) / 10;
    f.humanYearsBasis = basis.join(' + ') || 'not enough data';
    // energy and water
    let wh = 0; const eb = [];
    if (outTok || inTok || cache) { const eff = inTok + (outTok || 0) + cache * K.cacheWeight; wh += (eff / 1000) * K.whPer1kTokens; eb.push(`${Math.round(eff / 1e6).toLocaleString('en-US')}M tokens of fresh work × 0.3 Wh per 1,000`); }
    if (chatMsgs) { wh += chatMsgs * K.whPerReply; eb.push(`${chatMsgs.toLocaleString('en-US')} replies × 0.34 Wh`); }
    const liters = (wh * K.mlPerWh) / 1000;
    f.energyKwh = Math.round(wh / 100) / 10; f.waterLiters = Math.round(liters); f.bathtubs = Math.round((liters / K.bathtubL) * 10) / 10;
    f.homeMonths = Math.round((wh / K.homeWhPerMonth) * 10) / 10;
    let lvl = 0; ECO.forEach(([min], i) => { if (liters >= min) lvl = i; }); f.ecoLevel = lvl + 1; f.ecoLevelName = ECO[lvl][1]; f.ecoLevels = ECO.map(([min, name], i) => `${i + 1} ${name} (${min.toLocaleString('en-US')}+ L)`).join(', ');
    f.ecoBasis = `${eb.join(' + ') || 'no usage data'}; 0.94 mL of water per Wh. Rough estimate: per-reply figures published by OpenAI (0.34 Wh, 0.32 mL); the per-token rate is this page's own assumption.`;
    // price
    const codingUsd = num(cd.fullPriceUsd); let usd = 0; const pb = [];
    if (codingUsd) { usd += codingUsd; pb.push(`$${Math.round(codingUsd).toLocaleString('en-US')} coding tools at API list prices`); }
    if (chatMsgs) { usd += chatMsgs * K.usdPerReply; pb.push(`${chatMsgs.toLocaleString('en-US')} chat replies × $0.012 list-price estimate`); }
    f.fullPriceUsd = Math.round(usd); f.fullPriceBasis = pb.join(' + ') || 'no usage data';
    const paid = num($('#f-paid').value); f.paidUsd = paid === null ? 'unknown' : paid;
    return f;
  }
  let lastBundle = null;
  function updateFacts() {
    const { m, n } = mergeContexts();
    const box = $('#facts'); box.textContent = '';
    if (!n) { $('#facts-note').textContent = ''; $('#b-copy-bundle').disabled = true; $('#bundle-status').className = 'status idle'; $('#bundle-status').textContent = 'Paste at least one block in step 2 first.'; lastBundle = null; return; }
    const f = computeFacts(m);
    const tiles = [
      [(m.counts.messages ? m.counts.messages.n : 0).toLocaleString('en-US'), 'messages you sent'],
      [`${f.humanYears} yrs`, 'human-equivalent years'],
      [`${f.waterLiters.toLocaleString('en-US')} L`, `water · level ${f.ecoLevel}, ${f.ecoLevelName}`],
      [`$${f.fullPriceUsd.toLocaleString('en-US')}`, 'at full price'],
    ];
    tiles.forEach(([b, s]) => { const d = document.createElement('div'); d.className = 'fact'; const bb = document.createElement('b'); bb.textContent = b; const ss = document.createElement('span'); ss.textContent = s; d.append(bb, ss); box.appendChild(d); });
    $('#facts-note').textContent = `From ${m.sources.join(', ')}. These come from fixed formulas on this page, so your AI can't make them up.`;
    lastBundle = `${$('#p-deck').textContent.trim()}\n\n<facts>\n${JSON.stringify(f, null, 1)}\n</facts>\n\n<context>\n${JSON.stringify(m, null, 1)}\n</context>\n`;
    $('#b-copy-bundle').disabled = false; $('#bundle-status').className = 'status ok'; $('#bundle-status').textContent = `Ready: ${n} AI${n > 1 ? 's' : ''}, ${Math.round(lastBundle.length / 1000)}K characters.`;
  }
  function saveDraft() { store.set('ard-sources', JSON.stringify(sources.map((s) => s.el.value))); store.set('ard-owner', $('#f-owner').value); store.set('ard-paid', $('#f-paid').value); }

  // ---------- routing ----------
  function route() {
    const h = location.hash.replace('#', '');
    const make = h === 'make';
    $('#view-make').hidden = !make; $('#view-deck').hidden = make;
    $('#tab-make').setAttribute('aria-current', make ? 'page' : 'false'); $('#tab-deck').setAttribute('aria-current', make ? 'false' : 'page');
    if (!make) setTimeout(resize, 0);
  }

  // ---------- boot ----------
  const fontsReady = (async () => {
    if (!document.fonts || !document.fonts.load) return;
    const loads = ['900 40px "Archivo"', '600 30px "Archivo"', '700 20px "Space Mono"', '400 20px "Space Mono"', 'italic 500 24px "Fraunces"'].map((f) => document.fonts.load(f).catch(() => null));
    await Promise.race([Promise.all(loads), new Promise((r) => setTimeout(r, 3000))]);
  })();

  async function boot() {
    renderGather();
    let saved = []; try { saved = JSON.parse(store.get('ard-sources') || '[]'); } catch (e) { saved = []; }
    $('#f-owner').value = store.get('ard-owner') || ''; $('#f-paid').value = store.get('ard-paid') || '';
    (saved.length ? saved : ['']).forEach((t) => addSource(t));
    updateFacts();
    $('#f-owner').addEventListener('input', () => { updateFacts(); saveDraft(); });
    $('#f-paid').addEventListener('input', () => { updateFacts(); saveDraft(); });
    $('#b-add-source').addEventListener('click', () => { addSource(''); sources[sources.length - 1].el.focus(); });
    $('#b-copy-gather').addEventListener('click', (e) => copyText(gatherPrompt(gatherTool), e.currentTarget, 'Copied. Paste it into ' + TOOLS.find((x) => x.id === gatherTool).name));
    $('#b-copy-bundle').addEventListener('click', (e) => { if (lastBundle) copyText(lastBundle, e.currentTarget, 'Copied. Paste it into your AI'); });
    $('#b-load-deck').addEventListener('click', async () => {
      const st = $('#deck-status');
      try { const d = cleanDeck(extractJSON($('#deck-in').value)); store.set('ard-deck', JSON.stringify(d)); st.className = 'status ok'; st.textContent = `${d.cards.length} cards loaded.`; location.hash = 'deck'; await loadDeck(d); }
      catch (e) { st.className = 'status bad'; st.textContent = e.message; }
    });
    $('#b-prev').addEventListener('click', () => go(-1));
    $('#b-next').addEventListener('click', () => go(1));
    $('#b-flip').addEventListener('click', flip);
    $('#b-all').addEventListener('click', showAll);
    $('#b-again').addEventListener('click', newPack);
    $('#b-video').addEventListener('click', videoMenu);
    $('#b-link').addEventListener('click', copyShareLink);
    $('#b-private').addEventListener('click', () => { hidePrivate = !hidePrivate; buildScene(); });
    window.addEventListener('hashchange', route);

    if (hasGL) initStage();
    let d = null;
    if (location.hash.startsWith('#deck=')) { try { d = cleanDeck(JSON.parse(await fromB64(location.hash.slice(6)))); } catch (e) { d = null; } history.replaceState(null, '', location.pathname + location.search + '#deck'); }
    if (!d && embedded) { try { d = cleanDeck(embedded); } catch (e) { d = null; } }
    if (!d) { try { const s = store.get('ard-deck'); if (s) d = cleanDeck(JSON.parse(s)); } catch (e) { d = null; } }
    if (!d) d = cleanDeck(SAMPLE);
    route();
    await loadDeck(d);
    // Local-only: ?autorecord=vertical|square records the video on load and saves it through the preview server.
    const auto = new URLSearchParams(location.search).get('autorecord');
    if (auto && hasGL && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { window.__autoSave = true; setTimeout(() => startVideo(1080, auto === 'square' ? 1080 : 1920), 600); }
    window.__deckDebug = { get state() { return { mode, index, flipped, cards: shown.length }; }, get bundle() { return lastBundle; }, openPack, go, flip, showAll, startVideo };
  }
  boot();
})();
