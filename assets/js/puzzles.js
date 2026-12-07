/*
  Puzzle content for all three games. This is the only file you need to edit
  to change the puzzles. Saved progress resets automatically when a puzzle
  changes.

  The current content is a working placeholder.
*/
window.PUZZLES = {
  // Shown on the hub and on each game's start screen.
  // June 13, 1971: the day the Pentagon Papers first appeared in print.
  date: "Sunday, June 13, 1971",

  // Optional credit line, e.g. "Edited by Ms. Rivera". Leave "" to hide it.
  editor: "",

  /* ---------------------------------------------------------------------
     Wordle: guess the five-letter word in six tries.
     answer        any five-letter word
     note          shown after the game ends (why the word matters)
     extraWords    extra guesses to accept if the built-in list rejects them
     allowAnyGuess true = accept any five letters, no dictionary check
  --------------------------------------------------------------------- */
  redacted: {
    answer: "LEAKS",
    note: "The study reached reporters because Daniel Ellsberg, an analyst who had worked on it, copied it and passed it along. The case turned on whether the government could stop the press from printing what was leaked, not on whether leaking it was legal.",
    extraWords: [],
    allowAnyGuess: false
  },

  /* ---------------------------------------------------------------------
     Connections: sort 16 words into four groups of four.
     List groups from most straightforward to trickiest. Their order sets
     the color: Unclassified, Confidential, Secret, Top Secret.
     Every word must be unique across all groups.
  --------------------------------------------------------------------- */
  classified: {
    groups: [
      {
        title: "First Amendment freedoms",
        words: ["SPEECH", "PRESS", "ASSEMBLY", "PETITION"],
        note: "Freedom of the press is the right at the center of the case."
      },
      {
        title: "Key words of NYT v. US",
        words: ["PENTAGON", "VIETNAM", "NIXON", "RESTRAINT"],
        note: "The Nixon administration tried to block publication of the Pentagon Papers, a secret history of the Vietnam War. Stopping a story before it runs is called prior restraint."
      },
      {
        title: "Newspaper names",
        words: ["TIMES", "POST", "GLOBE", "HERALD"],
        note: "The Times and The Washington Post were the two papers the government took to court."
      },
      {
        title: "Starts of the 1971 justices’ names",
        words: ["STEW", "MARSH", "WAR", "BLACK"],
        note: "Stewart, Marshall, Warren Burger and Blackmun all sat on the Court that decided the case."
      }
    ]
  },

  /* ---------------------------------------------------------------------
     The Mini: a mini crossword.
     grid   one string per row, all the same length. Letters are answers,
            # is a black square. Squares are numbered automatically.
     across / down   clue text keyed by the square's number
     note   shown after the puzzle is solved
  --------------------------------------------------------------------- */
  brief: {
    grid: [
      "#CORE",
      "ROTOR",
      "ABHOR",
      "PRESS",
      "TART#"
    ],
    across: {
      1: "Center of an apple",
      5: "Spinning blade on a Huey helicopter",
      6: "Hate with a passion",
      7: "The ___, whose freedom the First Amendment protects",
      8: "Sour, like a green apple"
    },
    down: {
      1: "Hooded snake",
      2: "Not this one",
      3: "Rule the ___ (be the boss)",
      4: "Makes a mistake",
      5: "Completely absorbed, like a courtroom audience"
    },
    note: "Prior restraint means stopping the press before it publishes. In this case the Court said the government had not met the heavy burden that requires."
  }
};
