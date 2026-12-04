# The Fourth Estate

A newspaper-style front page and three puzzles for an AP Government activity on
*New York Times Co. v. United States* (1971).

- `index.html`: front page
- `games/`: puzzle hub plus **Redacted** (five-letter word guess), **Classified**
  (sort 16 words into four groups) and **The Brief** (mini crossword)

It's a static site with no build step. Open `index.html` in a browser, or host
the folder anywhere that serves static files (GitHub Pages, Vercel, Netlify).

## Changing the puzzles

Edit `assets/js/puzzles.js`. It holds all three puzzles, the puzzle date and an
optional "Edited by" line, with the format explained in comments. Saved progress
in students' browsers resets automatically when a puzzle changes.

- **Redacted:** set `answer`. Guesses are checked against `assets/js/words.js`;
  add any extra words to `extraWords`, or set `allowAnyGuess: true`.
- **Classified:** four groups of four, easiest first. Words must be unique.
- **The Brief:** write the grid as rows of letters, with `#` for black squares.
  Squares are numbered automatically; key each clue by its number.

Answers are visible in the page source, so a determined student can find them.

## Credits

- Fonts (SIL Open Font License): UnifrakturMaguntia, Libre Caslon Text,
  Libre Caslon Display, Libre Franklin, Courier Prime.
- Word list derived from SCOWL, Copyright 2000-2016 Kevin Atkinson, used under
  its permissive license.

Not affiliated with The New York Times Company.
