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

## Difficulty levels (added 2026-12-30)

- After choosing a subject, each player chooses a level on their phone: Easy, Medium, Hard or Random. Random draws from all three.
- A question scores by its own difficulty: easy 100, medium 200, hard 300. This replaces the flat 200.
- A level stays open to another player only while nobody could run short of unasked questions. A Random player may draw from any level, so each level someone has to themselves must also cover every Random player on that subject. Closed levels show as taken.
- A player who has not finished choosing when the 30 seconds run out gets Random, on a random subject if they had none.
- The level shows beside the subject on the big screen, the phones and the final board.
- Each subject should have at least 20 questions at each level, so two players can share a subject and level.

- Random draws each question 35% easy, 45% medium, 20% hard (the mix the question brief aims for), whatever the subject holds at each level. A level with no unasked questions left drops out of the draw.
