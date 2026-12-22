# Handoff: 16 Chase Ave walkthrough

This package gives you everything needed to take over, or rebuild from scratch, a walkable 3D model
of a real cottage. Read this file first. It is written for someone who has seen none of the earlier work.

## The job

Build a 3D model of the cottage at 16 Chase Ave #16, Dennis Port, MA ("Sea Song") that a person can
walk through in a browser, and that looks like the real house.

The owner's requirements, in their words:

- "make it look more photorealistic"
- "I need a better way to traverse the house." They then specified: `W A S D` to move; click the view
  to capture the mouse; moving the mouse up looks up and down looks down; `Esc` releases the mouse;
  clicking again recaptures it.
- "I want the surroundings to only be built if you could see definitively that they're there."
- On the current build, with two screenshots of the furniture: "you need to polish this".

The current build meets the second and third points. It does not meet the first: it is clean but
plainly computer-made, and the owner is not satisfied with how it looks. That is the reason for this
handoff. Looks are where your effort should go.

## What is in this package

| Path | Contents |
| --- | --- |
| `reference/` | The 18 listing images: 13 photos of the house, 3 aerials, 1 beach path, and the floor plan (`17-floor-plan.jpg`). These are the only source of truth. |
| `current/` | Renders of the current build. `match-photo-NN.jpg` is taken from the standpoint of `reference/NN-*.jpg`. |
| `compare/` | Each matched pair side by side, listing photo on the left, current build on the right. Start here to see the gap. |
| `data/plan.json` | The traced floor plan as data: walls, openings, rooms, roofs, deck, patio, and where each photo was taken. |
| `data/listing.json` | Facts and description from the listing. |
| The repository | The working three.js app. `README.md` says how to run it. |

The listing is at
https://www.zillow.com/homedetails/16-Chase-Ave-16-Dennis-MA-02638/464972997_zpid/

## The house

- One storey, built 1930, 3 bedrooms, 1 bath. The listing says 748 sq ft; the floor plan says 765.
- Weathered cedar shingle walls and roof, white trim, blue shutters, a brick chimney.
- Inside: knotty-pine board walls and pine floors in the living room, painted board walls in the
  bedrooms, a brick fireplace with a slate surround, an eat-in kitchen, one bath with two doors.
- Outside: a wooden deck with an outdoor shower on one side, a stone patio on the other, lawn all round.

| Room | Size on the plan |
| --- | --- |
| Living room | 13'2" x 11'11" |
| Eat-in kitchen | 9'9" x 9'10" |
| Bath | 9'9" x 5'3" |
| Primary bedroom | 10'0" x 13'1" |
| West bedroom | 10'0" x 12'6" |
| North bedroom | 9'9" x 12'9" |
| Deck | 16'0" x 9'2" |
| Stone patio | 15'5" x 11'11" |

## Coordinates

All traced geometry is in pixels of the 1536 x 1024 floor plan image (`reference/17-floor-plan.jpg`).

- Scale: 23 px per foot, derived from the room dimensions printed on the plan.
- Feet: `x = (px - 498) / 23`, `z = (py - 560) / 23`. The origin is the living room's south-west
  inside corner. One scene unit is one foot.
- `x` grows east and `z` grows south, using the plan's own up direction as north. True compass
  north was never established.
- Plan north is the deck side. Plan south is the stone patio, the road, and beyond it the sea.
  Plan west is the side street and the gravel parking.

## How sure each part is

| Part | Basis | Confidence |
| --- | --- | --- |
| Wall positions, room sizes | Traced from the dimensioned plan | Good, within a few inches |
| Doors and windows | Traced from the plan, checked against photos | Good. One door was missed on the first pass and found later, so re-check at high zoom. |
| Ceiling height (7.6 ft) | Estimated from photos | Rough |
| Roof pitches, chimney | Estimated from the aerials | Rough |
| Finishes and colours | Matched by eye to the photos | Approximate |
| Furniture | Placed by eye from the photos; shapes are simplified | Positions fair, shapes poor |
| Photo standpoints | Estimated by eye | Rough, within a couple of feet |
| Surroundings | Placed by eye from the two aerials | Layout fair, sizes rough |

Three things found on a zoomed re-check of the plan, which are easy to miss:

1. The bath has two doors: one to the living room, one to the primary bedroom.
2. The north bedroom has two small closets on its south wall.
3. The shower is closed off by a solid partition, not a curtain.

## The current build

A static page, three.js r170, no build step. Run it with `python3 -m http.server` in the repository
root and open the page.

| File | Role |
| --- | --- |
| `src/plan.js` | The traced plan data. `data/plan.json` is an export of it. |
| `src/house.js` | Walls, openings, roofs, furniture, fixtures, deck, patio. |
| `src/lot.js` | Roads, parking, cars, fences, trees, neighbouring buildings, the sea. |
| `src/textures.js` | Every surface, drawn on a canvas in code. There are no image textures. |
| `src/main.js` | Renderer, lighting, the two view modes, walking, collisions, minimap, photo panel. |

What works and has been checked:

- Wall collisions and doorways: tested by walking into a wall and through three doorways.
- `W A S D` moves as soon as walk mode starts. Clicking the view captures the mouse. Leaving walk mode releases it.
- The page renders without errors on a desktop viewport and on a phone-sized viewport.

What has not been checked:

- Mouse-look direction. It follows the owner's description in code, but the headless test browser
  reports no mouse movement while the pointer is captured, so it was never observed.
- Speed on a real graphics card, and behaviour on a real phone. All testing used software rendering.
- Mouse capture inside an embedded viewer. The page falls back to drag-to-look if capture is refused.

## Where it falls short

Listed most important first. `compare/` shows each of these.

1. **Everything is built from boxes, cylinders and turned profiles.** Sofas, beds, the fridge, the
   stove, the bath fixtures, the patio furniture and the cars read as stand-ins, not objects.
2. **Surfaces are drawn in code.** Wood grain, shingles, brick, fabric and grass repeat visibly and
   have no real depth or wear.
3. **Lighting is direct sun plus a sky and a contact-shadow pass.** There is no bounced light, so
   interiors look flat compared with the photos, and the sky washes out toward the sun.
4. **Trees and shrubs are cones and spheres.**
5. **Small things are missing.** Rugs, lamps, books, kitchen clutter, curtains with folds, bedding
   with folds: the detail that makes the photos look lived in.

## Suggested direction

You are free to keep the three.js app or start over in another tool. Either way:

- Keep the plan data. The wall and opening geometry is the one measured part and should carry over.
- Replace code-built furniture with real 3D models, chosen to match the photos.
- Use photo-based materials for wood, shingle, brick and fabric.
- Bake the lighting, or use a renderer with bounced light.
- Judge progress by putting your render next to the listing photo from the same standpoint. The
  standpoints are in `data/plan.json`.

## Rules that still apply

- Build surroundings only where a photo shows them. Do not invent neighbours, trees or roads.
- Keep the controls described under "The job".
- The repository is public. The listing photos belong to the listing's owner, so do not commit
  them. The app loads them from a local `photos/` folder, named `00.jpg` to `17.jpg`, when present.
- The earlier session could not download 3D models or textures: its network allowed only package
  registries and the listing's image host. If you have the same limit, ask the owner to lift it
  before you plan around outside assets.

## State of the code

- Repository: `renatom11/16-Chase-Ave`, branch `claude/hopeful-curie-gsqyde`. No pull request is open.
- The last change before this package was a furniture, trim and shading polish pass.
