# 16 Chase Ave walkthrough

A walkable 3D model of the "Sea Song" cottage at 16 Chase Ave #16, Dennis Port, MA,
built from its [Zillow listing](https://www.zillow.com/homedetails/16-Chase-Ave-16-Dennis-MA-02638/464972997_zpid/).

## Run it

It is a static page with no build step. Serve the folder and open it:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

- **Dollhouse**: orbit the cottage with the roof off.
- **Walk inside**: click the view to capture the mouse, move it to look, `W A S D` to walk, `Esc` to release. Click the plan to jump to a room.
- **Photos**: each "Stand here" photo puts you where the listing photo was taken, with the real photo beside the model.

## How it was made

- `src/plan.js` holds walls, doors, windows, deck and patio traced from the listing's floor plan image.
  The plan prints each room's dimensions, which give a scale of 23 pixels per foot.
- `src/house.js` turns that into geometry and adds roofs, furniture and fixtures.
- `src/lot.js` adds the surroundings (roads, parking, fence, trees, neighbouring buildings), placed by eye
  from the listing's two aerial photos. Only things visible in those photos are included.
- `src/textures.js` draws every surface procedurally on a canvas.
- Lighting is a physical sky that also lights the scene, a shadow-casting sun, and an ambient occlusion
  pass (the "High detail" toggle, off by default on touch devices).
- `src/main.js` handles the camera, walking with wall collisions, the plan and the photo strip.

Ceiling height, roof pitch, finishes, furniture and the photo standpoints are estimated by eye from
the 17 listing photos. Only the floor plan geometry is measured.

Listing photos are not stored in this repository. The page loads them from `photos/` when that
folder exists and from Zillow's image host otherwise.

three.js is vendored in `vendor/` under the MIT license.

## Handoff

`handoff/HANDOFF.md` is a brief for anyone taking this over: the goal, the measured data, what was
checked, and where the current build falls short. `handoff/current/` holds renders of the build and
`handoff/data/` the traced plan as JSON. The listing photos and side-by-side comparisons that go with
it are distributed separately as a zip, because they are not stored here.
