# Myrenthia cottage

The editable Blender master is `cottage-master.blend`. The studio and game asset are in separate collections. Never save profile changes over the master.

## Profiles

| Profile | GLB size | Triangles | Images |
| --- | ---: | ---: | ---: |
| Desktop | 12,886,656 bytes | 103,908 | 12 × 512² |
| Mobile | 2,980,180 bytes | 22,020 | 12 × 256² |

The mobile export removes tile bevel modifiers and reduces texture resolution. The modeled roof courses, openings and silhouette remain. Both profiles were imported into Blender and rendered for review. Texture deduplication is lossless. The game selects a profile at startup using touch, reported memory and texture-size limits, then instances the shared asset.

## Re-export

Open the master in Blender 3.6 in background mode and run `export_profiles.py`. It writes raw exports into `exports` or the directory in `MYRENTHIA_ART_OUT`. Run `node deduplicate-glb.mjs input.glb output.glb` for each raw export. Copy the resulting files to `public/assets/myrenthia/cottage-desktop.glb` and `cottage-mobile.glb`.

The deduplicator supports the single-buffer, uncompressed GLBs produced by this exporter. Runtime frame time, GPU memory and device-specific performance still require testing in the game.

## Alpine massif

`alpine-master.blend` contains the editable heightfield and geological material. `build_alpine.py` rebuilds the massif and renders the master and both profiles in Blender 3.6.

| Profile | GLB size | Triangles | Textures |
| --- | ---: | ---: | --- |
| Desktop | 7,687,504 bytes | 131,072 | 1024² albedo and normal |
| Mobile | 3,881,840 bytes | 73,728 | 1024² albedo, 512² normal |

The mobile profile retains the full albedo and uses a denser mesh than the first review export. Both final profiles were imported and rendered in Blender for inspection. The game instances the massif with different rotations and scales. Actual frame time and GPU memory still require a browser/device benchmark.
