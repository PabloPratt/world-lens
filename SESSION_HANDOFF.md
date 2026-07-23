# World Lens handoff

## Current product direction

World Lens is a place-first world briefing tool. A visitor searches a location,
the map centers there, and the app loads recent public regional headlines.

## Current work completed

- Added the `World Lens` panel with free Open-Meteo geocoding and Google News RSS through the existing relay.
- Added focused `Explore` and `Watch` workspaces to reduce the initial dashboard clutter.
- Added a first-visit guide and a local travel desk centered on Wharton/Houston to Austin travel.
- Removed visible Pro and Discord links from the local product UI.
- Updated the visible product name and primary social metadata to `World Lens`.

## Verification already run

- `npm run typecheck`
- `git diff --check`

## Next steps

1. Deploy the saved GitHub repository to Vercel as `world-lens`.
2. Add the production URL to the portfolio project at `/Users/regalia/portfolio`.
3. Further simplify the first screen: use one large location search as the clear first action and keep advanced map controls behind an "Explore data" action.

## Attribution

This is an independent AGPL-3.0 fork of `koala73/worldmonitor`. Keep the
upstream license and notices in future changes.
