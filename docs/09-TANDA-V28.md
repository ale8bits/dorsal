# Tanda v28 (pedida el 31-12-2026)

- [x] Entre 5 y 20 cinemáticas nuevas donde la carrera se volvía monótona. Son 18: 12 de jugador (`src/data/tales.ts`) y 6 de mánager (`src/data/tales-dt.ts`).
- [x] Cada una tiene dos decisiones seguidas y cuatro finales o más. Muchas suben un atributo para siempre, o el nivel de un jugador en el Modo Mánager.
- [x] Salen según lo que te pasa: banquillo, sequía, derrotas, racha buena, cansancio, invierno, derbi, principio y final de curso. Hay propias de portero, defensa y delantero. Al menos cinco fechas entre una y otra (`src/config/tales.ts`).
- [x] También salen tras «Simular 5».
- [x] Tráiler de 1:03 en `trailer/` (1080p a 60 y una copia ligera para correo). Se graba con `scripts/trailer/make.ts` y se monta con `montar.sh`; la música sale de `sonido.py`. Lleva nombres reales: para enseñar, no para vender.
