# Mastermind mode design

Approved 2026-12-30.

## Intent

A second game in Quizbuzz: each player picks a specialist subject, answers ten questions on it, and scores are compared.

## Design

- The lobby has a Game switch: Quiz show or Mastermind. The quiz show is unchanged.
- When the host starts a Mastermind game, each player picks a subject on their phone: any question set or general category in the bank. Players who do not pick in 30 seconds get one at random.
- Players may share a subject. Nobody is asked a question already asked in that game; a subject closes when it cannot give another player ten.
- Players take turns in seat order. The one in the chair gets ten multiple-choice questions, 15 seconds each, on their own phone. The stage shows each question and the result. The others watch.
- 200 points per correct answer. Ties are broken by the lower total answering time; an unanswered question counts as the full 15 seconds.
- A final board shows every player's score and subject.
- Robots in the practice studio pick subjects at random.

## Non-goals

A general-knowledge round, passes, free-text answers.

## Constraints

- Lives on the `ergusto` branch of the fork. Built as additions to `src/index.html`, changing as few upstream lines as possible, so upstream merges stay clean.

## Approaches

A separate mode (picked) or a round inside the quiz show (rejected: one-point scoring does not mix with bets, steals and the race).

Turns (picked: watching the chair is the point) or everyone answering at once (rejected: faster, but nothing to watch).
