# abt-mc-packs

Minecraft Bedrock packs for Abtube (resource packs, addons).

## Which pack for which phone

| Pack | Release | Needs Vibrant Visuals? | Size |
|---|---|---|---|
| **Abtube Drawn Shadows v4.0** | [v4.0](https://github.com/abtubegames/abt-mc-packs/releases/tag/v4.0) | No, works on any phone | 12.6 KB |
| Abtube LagKiller v2.0 | [v2.0](https://github.com/abtubegames/abt-mc-packs/releases/tag/v2.0) | No | 21.9 KB |
| Abtube VV BSL v3.0 | [v3.0](https://github.com/abtubegames/abt-mc-packs/releases/tag/v3.0) | **Yes, needs Vibrant Visuals** | 159 KB |
| Abtube Shader Max v2.0 | [v2.0](https://github.com/abtubegames/abt-mc-packs/releases/tag/v2.0) | No | - |
| Abtube Shader Lite v1.0 | [v1.0](https://github.com/abtubegames/abt-mc-packs/releases/tag/v1.0) | No | - |
| Abtube Performance v1.0 | [v1.0](https://github.com/abtubegames/abt-mc-packs/releases/tag/v1.0) | No | - |

> ⚠️ **The Vibrant Visuals packs do not work on a Nokia G21.** Vibrant Visuals needs Mali-G68 or newer on Android and Minecraft turns it off automatically below that. The G21 is Mali-G57, so `AbtubeVVBSL-v3.0` has nothing to run on there. On that phone use **Abtube Drawn Shadows v4.0** instead: the shading is drawn into the block textures, so it needs no shader support at all.

## Abtube Drawn Shadows v4.0

Directional shading baked into the block textures: top faces brightest, north/south slightly darker, east/west darker still, bottom darkest, plus a soft contact shadow at the bottom of every standing block.

- Blocks: grass (top + side), dirt, stone, cobblestone, oak planks, oak log (side + top), oak leaves (cutout + opaque), sand, glass, bricks, gravel.
- Vanilla palette and vanilla style kept. No shaders, no GPU requirement, no FPS cost.
- Honest note: this is drawn light, not real lighting. The shade is fixed in the texture, it does not move with the sun, and blocks do not cast shadows onto the ground.
- Water is left vanilla because it is an animated flipbook texture.

## Install

1. Download the `.mcpack` file from the release.
2. Open it. Minecraft imports it by itself.
3. Settings > Global Resources > activate the pack.
4. Packs stack: Drawn Shadows and LagKiller work together.
