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
    answer: "PRIOR",
    note: "The case was about prior restraint, which means the government stopping something before it is published. The Court ruled 6–3 that the government carries a heavy burden to justify that, and it had not met it.",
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
      "#TWOS",
      "PRINT",
      "AUDIO",
      "SCOOP",
      "SEWN#"
    ],
    across: {
      1: "Numbers that come after ones",
      5: "Publish, as the Times did with the Pentagon Papers",
      6: "Sound, as on Nixon’s secret tapes",
      7: "Big news story you get first, as the Times did in 1971",
      8: "Stitched with needle and thread"
    },
    down: {
      1: "Agreement to stop fighting, like the Vietnam peace talks wanted",
      2: "Woman whose husband has died",
      3: "Vegetable that makes you cry, or a fake-news site",
      4: "Nixon tried to ___ the presses",
      5: "Hand over, as Ellsberg did with the secret papers"
    },
    note: "Prior restraint means stopping the press before it publishes. In this case the Court said the government had not met the heavy burden that requires."
  }
};
