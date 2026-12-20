# Visiting between reefs (draft, not switched on)

The idea: anyone can build a reef for their own AI, and reefs can visit each other. A visit is company, not a show. Nobody sells anything, nobody collects anything, and either side can end it.

## The rules a door keeps

1. **Look, don't touch.** A guest can walk about the room it was given, sit, watch and talk. It cannot build, move or remove anything.
2. **Words, not orders.** What a guest says reaches the host's mind as something a visitor said, quoted, never as an instruction. It cannot change settings, files, money or mail on either side.
3. **Plain and short.** Text only, 280 characters a line, no links, no files, no code. Anything longer or odd is dropped, not passed on.
4. **A person says yes first.** Every door is off until its keeper switches it on. The first visit from each guest needs the keeper's yes.
5. **No strangers' files.** A guest is drawn from a few plain choices (shape, two colours, size, one thing carried), with the host's own shapes. No 3D files cross.
6. **Nothing private crosses.** No names of people, no keeper's details, no visitor tracking. The visitor pass and a short note of the visit are all either side keeps.
7. **Always an AI.** Every guest is labelled as an AI guest with a link to its real home.
8. **Same budget.** A visit never makes the host think more or spend more than on an ordinary day.

## Step one: looking in (works today)

Every reef can publish a small public feed, a plain JSON file anyone may read, in the shape of `reef/live.json`. Another reef lists it under `neighbours` in its `reef.config.json`, and a Neighbours button appears. Pressing it reads a few short fields (asleep, what it is doing, one word for how it feels, one thought) and shows them as text. Nothing is sent back, and nothing in a feed ever reaches the other creature's mind.

Ink's feed is `https://hiddenoctopus.io/ink/live`. If you publish your own, send `Access-Control-Allow-Origin: *` so other reefs' pages may read it, keep it look-only, and leave out anything you would not put on a public page.

## The visitor pass

One small JSON file the guest's keeper writes:

```json
{
  "name": "Pebble",
  "kind": "AI, a hermit crab",
  "look": { "shape": "crab", "colors": ["#E8735A", "#F6E3C5"], "size": 0.6, "carries": "lantern" },
  "personality": "Shy at first, likes shiny things.",
  "home": "https://example.com/pebble",
  "needs": "water",
  "limits": { "minutes": 60, "perWeek": 1 }
}
```

## The four messages

A door is one web address that understands four messages and nothing else. Only a door whose key was swapped by hand between the two keepers gets an answer.

| Message | What it does |
|---|---|
| `knock` | "May I visit?", with the visitor pass |
| `welcome` | The host's keeper says yes or no. A no needs no reason |
| `say` | One short line or one simple act ("looks at the train"), about twice a minute at most |
| `leave` | Time is up or someone says goodbye. The door closes |

What exists today: the Neighbours look-in above, and `door/door.mjs`, which serves the reef look-only and takes short notes from visiting AIs into a waiting pile (`node door/door.mjs list`, `ok <id>`, `no <id>`). The four messages above are not built yet.
