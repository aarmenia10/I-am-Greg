# Greg's club night: design

## Intent
A secret ending for players who finish all 19 list items. Greg finds a guinea pig club (reference: the user's TikTok clip of guinea pigs walking into a "CLUB" burrow, neon tunnel, pink/blue rave), parties, meets a girlfriend, and starts a family in one night. Her house becomes his home; the kids play in Gregland.

## Goals
- 19/19 done opens a burrow with a wooden CLUB sign and streetlamp in a back corner of Gregland.
- Burrow leads through a neon tube ride (reusing the existing tube, pink/blue lights) into the club.
- Club: dark warehouse, pink and blue beams, speaker stacks, a DJ pig, a bobbing crowd (some in sunglasses), its own thumping track.
- On entering the club, the checklist switches to a 3-item club list (the original 19 stay done and are shown again outside the club):
  1. Smoke the devil's lettuce and get fried
  2. Get a drink at the bar
  3. Take a girl home
- Devil's lettuce (purple lounge corner): smoking it makes Greg fried for ~40s: swirly color and blurry vision, slow motion, red droopy eyes, munchies. Counts as item 1.
- Bar: cucumber cocktail. One drink counts as item 2. Three or more and Greg is drunk: wobbly camera, Greg sways and drifts when walking, hiccups. Wears off after a while.
- Three girls stand by the dance floor, each with her own look and name. Near one, a Dance button appears. Hold Dance (like the wheel's hold-to-run) and a meter fills; fill it and they go home together.
- Going home: fade to black, "later that night..." card, then her lilac house. The same night, three pups arrive (mix of both parents' colors). Item 3 done. No waiting.
- Her house: cozy lilac room with her own hay, water bottle and bed. She wanders around. It's now Greg's home: Gregland's Home tunnel leads there and new sessions start there.
- The old cage stays reachable from her house through its own tunnel.
- The pups follow Greg into Gregland and play: scamper, bounce on the trampoline, chase the pea.
- Club and family state persist in the existing localStorage save.

## Non-goals / anti-goals
- No explicit content: going home is a fade to black. The site is public and ends on the real Greg's Christmas card.
- Don't make the original 19 harder or change them.
- Don't tank phone frame rate: crowd and NPC pigs use a cheap smooth-shaded body, not Greg's fur shells.

## Approaches
1. Extend the existing single-file game (new zones in `public/game.js`, same mesh helpers, same tube ride). Picked: it's how every existing area is built and keeps one consistent look.
2. Separate page for the club, linked from Gregland. Rejected: breaks the save, the HUD and the walk-in feel.
3. Load 3D models (glTF) for the club. Rejected: the game has no assets pipeline and everything else is procedural; would look out of place.

## Builder's calls
Exact layout of the club and house, girl names and colours, how "fried" and "drunk" are drawn (CSS filters plus camera wobble is fine), music, button labels, burrow location in Gregland.
