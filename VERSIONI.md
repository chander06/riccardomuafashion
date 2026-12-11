# Versioni — Riccardo Gatta · Makeup Artist (riccardomua_fashion)

Concept: dark beauty editoriale (cioccolato + bronzo + rubino), ricetta R11 "Trucco a strati": volto illustrato in SVG su cui il make-up si compone allo scroll, titolo gigante tra i livelli, polvere dorata, cornice editoriale "01 / 07". Riferimento MotionSites: Nouver (prompt non aperto, piano free esaurito).
Indirizzo: https://riccardomua-fashion.yuvraj-chander.workers.dev

## Scheda di regia (M1)
- Tela hero: palco sticky 100svh dentro una sezione alta 420vh (telefono 340vh). Unità `--u = min(vw/1440, vh/900)`; telefono `min(vw/640, (vh−200)/620)`. Volto: SVG 1000×1250, ancorato in basso al centro, alto 96svh (telefono 74svh).
- Palette: fondo #140D09 · cioccolato #1E140F · bronzo #C9A26B · oro chiaro #E2C08D · crema #F3EADF · rubino #7A1F2B · testo secondario #B9A794.
- Font: Bodoni Moda variabile 400–600 (titoli, corsivo per gli accenti) · Manrope variabile 400–700 (testo). Tutti in /assets/fonts.
- Ordine dei livelli (M4): fondo e alone → titolo "RICCARDO / GATTA" (fitWord, bronzo) → volto (base → fondotinta → contouring → occhi → sopracciglia → ombretto → eyeliner e ciglia → labbra → punti luce → capelli) → polvere dorata (canvas) → cornice e interfaccia.
- Intro (timeline unica, parte con whenReady + 120 ms, paracadute 3,5 s):
  - 0,00→1,10 s riga 1 del titolo da translateY(102%) a 0, cubic-bezier(.16,.84,.24,1); riga 2 da 0,14 s.
  - 0,10→1,40 s il volto sale dal 6% a 0 e passa da opacità 0 a 1, cubic-bezier(.2,.8,.2,1).
  - 0,60→1,30 s nav, etichette laterali e CTA compaiono con +25 ms l'una.
  - CTA "Scrivimi su Instagram" visibile entro 1,3 s anche su telefono.
- Scroll (progresso p 0→1 smussato, scrollStory):
  - fondotinta .06–.22: maschera radiale che si allarga dal centro del viso (r 0 → 560);
  - contouring .18–.34: scala .6 → 1 + opacità, easeOutCubic;
  - sopracciglia .28–.42: scaleX 0 → 1 dall'attacco interno;
  - ombretto .36–.52: scala .4 → 1 dal centro dell'occhio;
  - eyeliner .46–.60: scaleX 0 → 1 dall'angolo interno; ciglia .52–.64 scaleY con backOut(1,25);
  - labbra .58–.74: scala (.55, .2) → 1 con backOut(1,4);
  - punti luce .70–.84: scala 0 → 1 con backOut(1,25);
  - camera: scale 1 → 1,32 e translateY 0 → 7% con easeInOutCubic, origine sugli occhi (50% 40%); il titolo sale del 6% e sfuma fino a .55.
  - etichetta "01 / 07 → 07 / 07" cambia con maskSwap; dopo .86 diventa "Look completo".
- Polvere dorata: 70 particelle (36 su telefono), caduta 14–34 px/s, oscillazione ±12 px, scintillio; densità ×1,8 durante i punti luce.
- Movimento ridotto: look completo statico, polvere ferma, testi visibili subito.

Checklist di accettazione:
- [ ] Scrollando indietro il trucco si smonta in ordine inverso; nessun pezzo sfasato.
- [ ] A 390×844 volto intero e centrato in basso, titolo dentro lo schermo, CTA visibile entro 2 s.
- [ ] Zero errori in console; nessun elemento resta a opacità 0 dopo l'intro.
- [ ] Con prefers-reduced-motion il look completo si vede subito.

## Bozza (v0-bozza) — 2026-12-11
- Prima bozza con i dati pubblici di Instagram (nome, qualifica, specialità, zone)
- Hero R11 con volto illustrato a strati, portfolio con 8 foto dal profilo, servizi, metodo, zone
- Contatti: DM Instagram
- Nascosta a Google (noindex) fino alla V1
