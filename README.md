# Arc Rivals

A turn-based pixel-art archery duel that runs in the browser. Two archers stand on opposite cliffs. They take turns shooting arrows across a twilight mountain valley and adjust each shot for distance, wind and obstacles.

## Play

No build step and no dependencies. Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server
# then visit http://localhost:8000
```

## Modes

- **Vs. computer**: play against an AI opponent set to Easy, Normal or Hard.
- **Two players**: two people take turns on the same device.
- **Practice**: shoot at a target and track your hits, streak and best streak.

## Controls

Drag backward anywhere in the arena to draw the bow. The farther you pull, the harder the shot. Release to fire, or release near your starting point to cancel.

| Key | Action |
| --- | --- |
| `↑` / `↓` | Adjust angle |
| `←` / `→` | Adjust power |
| `Shift` | Change angle or power 5× faster |
| `Space` | Fire (or start a rematch after a match ends) |
| `Esc` | Cancel the current draw |

## How it works

- The wind changes every turn and is shown on the wind gauge.
- Your last shot stays faintly on screen so you can adjust the next one.
- Headshots deal the most damage.
- Each match moves you to a new level. Nine levels are hand-made, including Twilight Ridge, Floating Isles and Drifting Stone. After those, levels are generated from the level number, so the game never runs out. Generated levels have their own cliffs and obstacles: pillars, floating rocks, moving platforms and walls.
- You can choose the archers and the starting level from the roster panel.
- Sound is off by default. Turn it on with the button in the header; the game remembers your choice.

## Files

- `index.html`: page layout, HUD and controls
- `style.css`: styling
- `game.js`: rendering, physics, level generation, computer opponent and sound
# snow-kings-seige
