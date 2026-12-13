# Arc Rivals

A turn-based pixel-art archery duel that runs in the browser. Two archers stand on opposite cliffs. They take turns shooting arrows across a mountain valley and adjust each shot for distance, wind and obstacles.

## Play

No build step and no dependencies. Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server
# then visit http://localhost:8000
```

## Modes

- **Vs. computer**: play against an AI opponent set to Easy, Normal or Hard.
- **Two players**: two people take turns on the same device.
- **Practice**: shoot at a target and track your hits, streak and best streak. Every third hit moves you to the next level.

## Controls

Drag backward anywhere in the arena to draw the bow. The farther you pull, the harder the shot. Release to fire, or release near your starting point to cancel.

| Key | Action |
| --- | --- |
| `↑` / `↓` | Adjust angle |
| `←` / `→` | Adjust power |
| `Shift` | Change angle or power 5× faster |
| `Space` | Fire (or go to the next level after a match ends) |
| `Esc` | Cancel the current draw |
| `1`–`4` | Choose an arrow type: normal, heavy, split or rope |
| `B` / `M` / `E` | Use a skill: Barrier, Mend or Eagle Eye |

## Special arrows

In vs. computer and two-player matches, each archer gets one special arrow per match. Choose it from the quiver bar under the arena, or press `2`, `3` or `4`.

- **Heavy**: drops faster and the wind barely moves it. It does 40% more damage, but it may not reach on long levels.
- **Split**: breaks into three arrows at the top of its arc: one short, one straight on, one long. Each does 60% damage.
- **Rope**: does half damage, but a hit pins your opponent so they lose their next turn.

The computer uses its special arrow too. It saves the heavy arrow for when one body hit would win.

## Skills

In vs. computer and two-player matches, each archer also gets one skill per match. Using a skill doesn't spend your shot: you still fire afterwards. Choose it from the bar under the arena, or press its key.

- **Barrier** (`B`): raises a shield wall just in front of you. It blocks 2 enemy arrows, or lasts through 2 of your opponent's shots, whichever comes first. Your own arrows pass through it, but a steep lob can still drop over it.
- **Mend** (`M`): heals 30 health. You can't use it at full health.
- **Eagle Eye** (`E`): for this shot, shows the full flight path, wind included, up to whatever it would hit first.

The computer mends when it's badly hurt and sometimes raises a barrier when it's behind. It aims around your barrier, usually by lobbing over it.

## Scenes

Pick a backdrop from the **Scene** menu in the roster panel: Twilight, Midday, Autumn or Night. Changing the scene doesn't restart the match, and the game remembers your choice.

At night the arena goes dark and every arrow is a fire arrow. The arrow on your bow lights up your archer, a flaming arrow lights the sky as it flies and trails embers that drift with the wind, and arrows keep burning for a few seconds where they land. The fire is only for looks: it doesn't change damage.

## How it works

- The wind changes every turn and is shown on the wind gauge. In two-player mode the gauge also shows the next turn's wind, so you can see what your opponent will face.
- Your last shot stays faintly on screen so you can adjust the next one.
- Headshots deal the most damage.
- Each match moves you to a new level. Nine levels are hand-made, including Twilight Ridge, Floating Isles and Drifting Stone. After those, levels are generated from the level number, so the game never runs out. Generated levels have their own cliffs and obstacles: pillars, floating rocks, moving platforms and walls.
- You can choose the archers and the starting level from the roster panel. Pick **Endless** to start straight on generated levels.
- Your progress is saved in the browser: the game picks up at the level you were on, and switching modes keeps your level.
- Each level remembers your fewest shots to win and best accuracy. Records show in the level picker and the level banner, and a new record is announced on the win screen. Against the computer only your wins count.
- Practice mode keeps your all-time best streak.
- Sound is off by default. Turn it on with the button in the header; the game remembers your choice.

## Files

- `index.html`: page layout, HUD and controls
- `style.css`: styling
- `game.js`: rendering, physics, level generation, computer opponent and sound
