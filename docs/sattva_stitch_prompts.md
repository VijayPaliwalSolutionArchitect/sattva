# Sattva — Google Stitch Prompt Pack
Companion to `Sattva_PRD.pdf` (Chapter 6). Paste one prompt per screen into https://stitch.google.com (mobile mode, 390×844). Generate **SP-02 Home first** — it establishes the design language — then iterate the rest, referencing it.

## How to use
1. Copy the **Global Preamble** below and paste it as the first part of your first prompt (Stitch keeps project context across the session).
2. Append the individual screen prompt.
3. Iterate with short follow-ups ("make the hero gradient stronger, keep everything else").
4. Export to Figma (Standard Mode) or copy the HTML/CSS as starter components for React Native / React.

---

## Global Preamble (paste before every screen prompt)

> Design a premium dark-mode mobile app called "Sattva — Osho's Wisdom". PRIMARY COLOR: Azure #007FFF with its gradients (#0057B8 deep, #339DFF light, #66B2FF pale, #E6F2FF mist). BACKGROUND: very dark navy-ink #0A1626; card surfaces #132436 with 1px rgba(51,157,255,0.28) borders, border-radius 16–20px, subtle 135deg azure gradients on hero cards only. TYPOGRAPHY: literary serif (Fraunces/Playfair Display) for quotes and headlines; Inter for UI; uppercase letter-spaced eyebrows (11pt, +8% tracking). STYLE: ultra-modern bento-grid layout, generous whitespace, glassmorphic soft cards, soft glow, no clutter, calm contemplative premium feel like a luxury philosophy app. NAVIGATION on every screen: floating pill bottom nav (translucent #132436, rounded-full, border rgba(51,157,255,0.3)) with 5 items — Home (house), Archive (layers), center raised circular gradient FAB (#007FFF to #66B2FF, four-point star icon, elevated with glow), Corpus (book stack), Saved (bookmark); active item in #66B2FF with small dot. Icons: Lucide stroke style. Avoid: bright rainbow colors, busy patterns, comic styles, stock photos of people.

---

## SP-01 · Onboarding
Screen 1 of 3, no nav: full-bleed #0A1626, slow azure gradient orb top-right, serif logo "Sattva." with azure period; headline "Wisdom that stays with you", subtext "Osho's talks, quotes and meditations — free, forever"; two language pills English / Hindi (English active, azure filled); theme cards Dark (active, azure border) / Light; primary button "Begin" gradient #007FFF–#339DFF rounded-full; small "skip" text bottom.

## SP-02 · Home ⭐ (generate first)
Header: small greeting "Sattva." serif with azure period + "GOOD MORNING · TUESDAY, DEC 22" eyebrow, right circular search and settings buttons. Hero bento card (2 col span): pill badge "● QUOTE OF THE DAY", large italic serif quote "Be — don't try to become.", attribution "— OSHO · THE ART OF LIVING", audio/bookmark/share circular icon buttons row. Below, bento grid: card 1 (2x span) "Today's Talk" with talk artwork, title "The Art of Dying", "42 MIN · ENGLISH", play button; card 2 "Meditate" gradient with lotus icon, "OSHO DYNAMIC — 11 MIN"; card 3 streak chip "12-DAY STREAK" with flame icon; card 4 "Continue listening — Gita Discourse 3, 18:24 left" with thin progress bar. Floating pill nav, Home active.

## SP-03 · Archive
Title "The Archive" serif, subtitle "5,000+ quotes and every talk — searchable, savable, yours." Big search field (magnifier icon, placeholder "Search quotes, themes, talks..."). Horizontally scrollable theme chips: All (active azure filled, "5,214"), Love, Fear, Meditation, Ego, Death, Creativity (outlined pills). Count row "5,214 quotes" left + "THE CURATED CORPUS" small caps right. List of quote cards: category eyebrow "● LOVE & RELATIONSHIPS" with dot, filled azure bookmark icon top-right, serif quote 2 lines, source line "The Book of Woman · 1996", chevron arrow. Nav, Archive active.

## SP-04 · Search (results state)
Same archive layout in search-active state: search field contains "jealousy|" with clear (x) button; chips unchanged; results header "23 QUOTES · 6 TALKS · 1 SERIES"; highlighted matches in quotes shown in #66B2FF; an "IN TALKS" section below with 2 compact talk rows (small artwork, title, duration, chevron); "RECENT SEARCHES" row of small pills above keyboard: "ego", "trust", "death and letting go".

## SP-05 · Reading Room (quote detail)
Centered caps label "QUOTE N° 254" top between back and share circular buttons. Outlined category chip "● LOVE & RELATIONSHIPS". Oversized serif quotation mark glyph in #339DFF. Large serif quote across 4 lines. Short azure rule, then "OSHO" caps and "The Book of Woman · 1996" italic serif. Action row: four circular icon buttons speaker, copy, bookmark (filled azure = active), share; small caps "SAVE" label under bookmark. Sections: "THE CONTEXT" small caps + one line; "REFERENCE" + "Talk: The Book of Woman, chapter 2"; "THEMES" + wrapped outlined chips WISDOM, KNOWING, HUMILITY.

## SP-06 · Talk detail
Back/share top bar, centered caps "TALK". Large artwork card with rounded corners and soft azure glow, duration pill "42 MIN" and language pill "ENGLISH". Serif title "The Art of Dying", series line "Series: From Death to Deathlessness · 1984". Play button: full-width gradient pill "LISTEN NOW" with play icon. Inner highlight card: eyebrow "THE CENTRAL IDEA", serif heading "Die to the past every moment", one-line body. Section "CHAPTERS" numbered list 01–05 in rounded panel rows with play icons and durations. Section "RELATED QUOTES" two compact quote rows.

## SP-07 · Player sheet
Modal full-screen player: minimized top bar (chevron-down, "NOW PLAYING" caps, share). Square artwork with slow gradient glow. Title "The Art of Dying" serif + series line. Scrubber bar azure with elapsed "12:40" / remaining "29:20" and 1.0x speed pill. Controls row: replay-10, big gradient circular play/pause, forward-30; secondary row: sleep-timer icon with "OFF", cast icon, download icon, bookmark (save) icon. Tab pills bottom: "TRANSCRIPT" (active azure) / "RELATED".

## SP-08 · Transcript
Player condensed into top mini-player card (small artwork, title, thin progress bar). Below: "TRANSCRIPT" eyebrow + live sync note "FOLLOWS PLAYBACK". Paragraph list, active paragraph in #E6F2FF with azure left bar and slightly larger text, inactive paragraphs in #5a7a96; timestamps at paragraph starts "12:40". Tap hint chip "Tap any paragraph to jump". Bottom mini controls: play/pause and speed pill floating.

## SP-09 · Corpus
Title "The Corpus" serif, subtitle "130 series · 600+ works — the complete library, offline-ready." Tab pills: SERIES (active, azure, count badge "130"), WORKS ("612"), Q&A BOOKS ("38"). Meta row "130 series" + "TAP TO READ" small caps. Cards: circular outline icon, eyebrow "TEN-TALK SERIES", serif title "From Death to Deathlessness", meta "1984 · 10 TALKS · 7H 20M", thin progress ring at right showing 35% read, chevron. Second card variant: book-cover style small square cover with azure gradient spine, title "The Book of Mirdad", meta "Q&A · 240 PAGES".

## SP-10 · Work detail
Back/share bar, centered caps "SERIES". Top: series icon in large outlined circle, serif title "From Death to Deathlessness", subtitle "The journey beyond fear", meta "1984 · 10 TALKS · ENGLISH". Description paragraph 2 lines. Inner highlight card: eyebrow "THE CENTRAL IDEA", serif heading "Death is the culmination of life", body line. Section "THE TALKS" with numbered rows 01–10 in rounded panel: number, title "The Dagger of Death", duration "42 MIN", download icon, played-state checkmark on talk 1.

## SP-11 · Meditations hub
Title "Meditations" serif, subtitle "Active meditations with guided staged timers." Hero card gradient: "OSHO DYNAMIC" with activity icon, "BEST BEFORE SUNRISE · 60 MIN · 5 STAGES", play pill. Grid of technique cards (2 columns): Kundalini 60 min 4 stages, Nadabrahma 60 min 3 stages, Nataraj 65 min 3 stages, Devavani 60 min, Gourishankar 65 min, No-Mind 60 min — each card: technique icon, name serif, meta line, circular play button. Bottom row: "DAILY REMINDER — 7:00 AM" with toggle on.

## SP-12 · Active session
Full-bleed dark with slow breathing gradient orb center. Top: "OSHO DYNAMIC" caps + "STAGE 2 OF 5 — CATHARSIS" serif, remaining time "08:24" big mono. Circular progress ring with soft azure glow around center lotus icon. Stage timeline dots bottom (5 dots, stage 2 active with label). Controls: pause pill and stop (x) circular. Caption "Keep the phone face-down — the bell will guide you."

## SP-13 · Saved / Collections
Title "Your Collection" serif, subtitle "3 saved items — a private anthology." Collection carousel: pill chips "All" (active azure), "Meditation Mornings", "On Love" with counts. Cards: filled azure bookmark icons top-right, category eyebrow with dot, serif quote, source line, chevron. Card 2 variant: compact talk row with small artwork, "The Art of Dying · 42 MIN", filled bookmark. Bottom hint: "Swipe left on a card to remove it — 3 items kept close." Nav, Saved active with dot.

## SP-14 · Ask (AI chat)
Chat screen: header with gradient-star avatar in circle, name "Sattva Companion", status "● GROUNDED IN OSHO'S TALKS" with green dot, right history and close buttons. Bot welcome bubble (dark #132436, serif): "Ask me anything about Osho's vision — I answer only from his recorded talks, with sources." User bubble right-aligned azure gradient. Bot answer bubble with two small source chips under it: chip 1 "From Death to Deathlessness · 1984" with tiny book icon, chip 2 "The Book of Woman · 1996"; thumbs up/down icons beside chips. Suggested follow-up pills: "What about ambition?", "Guide me to a meditation". Input bar: rounded field "Ask about love, fear, meditation..." + circular gradient send arrow.

## SP-15 · Settings
Title "Settings" serif. Grouped rounded panels with rows: ACCOUNT (avatar circle, "Meera — Free member", chevron); APPEARANCE (Theme — Dark/Light segmented with Dark active azure; Content font size slider); CONTENT (Language English selected, "Hindi transcripts" toggle on, Data saver toggle); PLAYBACK (Default speed 1.0x, Auto-download on Wi-Fi toggle); NOTIFICATIONS (Daily quote 7:30 AM, Streak reminders toggle); STORAGE (Downloaded audio 1.2 GB, "Manage" chevron); ABOUT (Licenses and attributions, Privacy policy, Version 1.0.0).

## SP-16 · Notifications center
Title "Notifications" serif. "DAILY WISDOM" eyebrow; grouped rows with icons: daily quote card preview "Be — don't try to become." with small calendar badge "DEC 22"; "New series added: From Death to Deathlessness" with book icon and "NEW" azure badge; "Streak reminder — keep 12 days going" with flame. Per-row chevrons deep-link. Top right "Manage" small caps.

---

## Post-generation consistency checklist
- [ ] Nav order identical everywhere: Home · Archive · FAB · Corpus · Saved
- [ ] Center FAB present and gradient (#007FFF → #66B2FF)
- [ ] Eyebrows: uppercase, letter-spaced, with leading dot where specified
- [ ] Bookmark icons: outline when unsaved, filled azure when saved
- [ ] Only azure-family colors; no reds, greens, purples
- [ ] Serif for quotes/headlines, Inter for UI labels
- [ ] Real copy in all cards (no lorem ipsum)
