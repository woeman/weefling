# Weefling: design brief

Version 1, 20 December 2026. Written from Will's own description on a call, plus the first prototype.

## 1. The pitch

A cosy underwater life game. You drift down in an old brass diving suit to a reef that has gone pale and quiet. The creatures who lived there have wandered off. Bit by bit you bring the reef back to life, and they come home one by one. You get to know them, they get to know you, and the reef becomes a place you want to visit every day.

Will's words: "the same like style of play [as Animal Crossing], but I'd like the art style to be extremely satisfying. And very picturesque... really really nice to look at. And I'd like it to be underwater... we're not hunting animals... just finding them, or like befriending them."

And: "a very impressive game... very approachable... super friendly... very aesthetic."

## 2. Pillars

1. **Beautiful to look at, every second.** Sunlight rippling over sand, swaying kelp, soft light ropes from the surface, a reef that glows at night. Every screen should work as a postcard.
2. **Befriending, never catching.** No nets, no hooks, no museum of specimens. You meet creatures, earn their trust and they become neighbours.
3. **Gentle and approachable.** Easy to pick up, phone-first, no fail states, nothing that punishes time away.
4. **Satisfying moments.** Restoring a patch of reef is a small celebration: colour spreading outwards, corals springing up, music swelling, someone coming home.
5. **Fixes what frustrates people about life sims** (see section 6).

## 3. The player: the little diver

- A really cute human in an old-fashioned metal standard diving suit. Will: "like the Bioshock one, except not scary." Our own design, nothing copied from any game.
- **Helmet:** big, round, polished brass, chibi proportions (the helmet is about a third of the body's height). One big round front porthole with the diver's face visible behind the glass: dot eyes, rosy cheeks, small smile, a curl of hair. Smaller side portholes with little grilles, a valve on the back, wing nuts and rivets round the collar.
- **Suit:** puffy, rounded canvas in warm mustard or tan, brass cuffs, chunky leather gloves, a belt, and heavy round lead boots with brass toe caps. A short hose curls from the helmet to a small copper air tank on the back.
- **Feel:** heavy boots, light heart. Bouncy, floaty steps. A hop floats up slowly and drifts down with a puff of sand. Little bubbles rise from the helmet valve when breathing.
- **Never scary:** soft rounded shapes, warm brass (not grimy or rusted), a friendly face always visible, no dark visor.

## 4. Look and feel

- **Style:** soft, rounded, toy-like 3D. Smooth shapes, clean colour, gentle gloss, like well-made vinyl toys in a sunlit aquarium.
- **Camera:** above and behind the diver, angled down, so the reef reads like a diorama.
- **Light:** sunlight caustics rippling on the sand and on creatures' backs; light ropes from the surface; a bright shimmering surface overhead; soft blue haze into the distance.
- **Day and night follow real time:**
  - Morning: soft peach light through the water.
  - Day: bright turquoise, strong caustics.
  - Dusk: warm amber light, teal and violet water.
  - Night: deep blue-black, restored coral glows (bioluminescence), plankton sparkles where you walk, the diver's helmet lamp comes on, the moon jellies come out.
- **Colour story:** a pale reef is bleached to soft chalky white and grey, still pretty but quiet. A restored reef is joyful: coral pinks and oranges, teals, purples, sunny yellows.
- **Sound:** soft ambient pads, gentle chimes, bubbles. The music grows richer as more of the reef comes back.

## 5. Core loop and mechanics

1. **Explore.** Walk the reef, hop over rocks, follow the light.
2. **Restore.** Each pale patch has a small glowing seed hovering above it. Tend the patch with one action and colour spreads out from the centre, corals spring up, fish arrive.
3. **Homecoming.** A restored patch brings someone home: a creature swims in from the haze and settles.
4. **Befriend.** Each creature has a small personality quirk to learn (the shy pufferfish comes to you only if you stand still; the manta swoops down if you wait beneath her; the octopus hides in plain sight; the moon jelly only comes out after dark).
5. **Reef journal.** A soft field guide: creatures you haven't met show as silhouettes with a hint; friends get a portrait, what they like and a note.
6. **Come back tomorrow.** A message in a bottle drifts down each day from Ida, a lighthouse keeper far above who writes little notes. Creatures say different things by day and night.

Prototype creatures (all original characters):

| Name | Creature | Where | Quirk |
|---|---|---|---|
| Shelby | Hermit crab | By your front door | Already home. Walks sideways, talks straight |
| Wisp | Seahorse | Kelp grove near home | Already home. Holds on tight |
| Puff | Pufferfish | Sunny shallows | Shy: puffs up if you rush, comes over if you stand still |
| Mossback | Green turtle | Turtle shelf | Glides slowly overhead, comes down to meet you |
| Inky | Octopus | Under the arch | Camouflages until you say hello |
| Sola | Manta ray | Blue deep | Flies high, swoops down if you wait beneath |
| Frill | Nudibranch (sea slug) | Pebble garden | Tiny and fabulous, easy to miss |
| Lumen | Moon jelly | Lantern hollow | Night only |

Newcomers. One turns up for each patch in bloom, and the next only sets out once you have met the last:

| Name | Creature | Where | Quirk |
|---|---|---|---|
| Noodle | Garden eel | Middle of the reef, with four cousins | Ducks into the sand when you walk up, pops out if you hop |
| Tumble | Sea star | Past the pebble garden | Only travels by cartwheel, then needs a moment |
| Bobbin | Seal pup | Eastern sand | Creeps up behind you, freezes with flippers over eyes when you turn round |
| Nell | Nautilus | Beyond the near kelp | Swims backwards and meets people by bumping into them |
| Marigold | Dugong | Past the blue deep | Naps and grazes. Stand about and they come over for a lie-down beside you |
| Ember | Bobtail squid | Behind your home | Sleepy by day. Scared of the dark, so sticks close to your lamp at night |

**Home:** an old copper diving bell turned into a cosy cottage with glowing porthole windows, a lantern by the door and a clam-shell letterbox.

## 6. What we avoid (common life-sim gripes)

| Gripe | What Weefling does instead |
|---|---|
| Grindy crafting, one item at a time | Restoring is one satisfying action. Any future crafting makes things in batches, with no recipes to hunt for |
| Tools that break | Nothing breaks. Ever |
| Neighbours repeating the same lines | Lines cycle without repeats, change by day and night, and grow with friendship |
| Fiddly, slow moving and decorating | Tap the sand to walk there. Any future decorating uses a free placement mode with snapping and undo |
| Days with little to do after a few months | Daily bottle notes, visiting creatures, seasonal events, a reef that keeps growing |
| Punishing absence | Nothing dies or wilts while you're away. The reef waits for you |

## 7. Controls

- Phone first: drag to walk or tap to walk there, drag the right side to look around, one big contextual action button.
- Computer: W A S D to walk; **I, J, K, L for the camera** (J and L turn, I and K tilt and zoom) so the mouse is never needed; Space to hop; E to act.
- **Watch me play:** the game plays itself (restores patches, befriends creatures, walks you through day into night) with almost no on-screen text. Tap anything to take over.

## 8. Open questions

1. **Name sound and logo.** Weefling: cute and soft. What does the logo look like (rounded bubbly letters, a helmet for the dot of the i)?
2. **Setting.** One reef, or several (kelp forest, sea caves, a sunken town, a hot vent garden)?
3. **Customising.** Diver outfits (helmet paint, suit colours, badges)? Decorating the diving-bell home and the reef?
4. **Other people.** Visit a friend's reef? Ida's lighthouse as a place you can one day go up to?
5. **What else to do each day.** Gathering shells and sea glass, photography, gardening coral, sea festivals, a museum-free way to celebrate discoveries.
6. **Progression.** How the reef grows beyond restoring: new areas unlock as friendships grow?
7. **Platform.** Web and phone first, then Unity for a fuller game?
8. **Creature roster.** Which 30 to 60 creatures for a full game, and how each one's quirk makes befriending feel personal.

## 9. Art exploration for ChatGPT

Please explore **at least 8 distinct art direction options** and save them as `ART-DIRECTION.md` plus images in `art-direction/` on a branch named `chatgpt/weefling-review`, with your recommended pick and why.

Each option should show:
1. The diver (front and three-quarter view), cute, never scary, in an old brass standard diving helmet and puffy canvas suit.
2. A reef scene from the game camera (above and behind the diver), by day.
3. The same scene at night with bioluminescence.
4. Two or three creatures in that style (for example the pufferfish, turtle and moon jelly).
5. A pale (bleached) patch beside a restored one, so the before and after reads clearly.

Directions worth trying include: soft vinyl-toy 3D; claymation; watercolour storybook; gouache painterly; stylised low-poly with soft gradients; cel-shaded with thick outlines; miniature tilt-shift diorama; felt and textile craft; Ghibli-like painted backgrounds with simple 3D characters (in spirit only, nothing copied); 1950s travel-poster colour.

Rules for the art: original work only, no characters, logos or interface from any existing game; no readable text baked into pictures; soft and friendly, no horror, no teeth, no grime; the reef should look like somewhere you'd want to live.
