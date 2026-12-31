# Southern Fortress Gate

A visual benchmark for the south entrance. The Blender master contains the gate façade, attached watchtower, wall facing, approach paving, rocks and shrubs. The existing cottage and alpine masters are unchanged.

## Production

The source uses Blender 3.6 with its bundled Python and NumPy. Work in a copy of this directory when rebuilding because the build script writes a new master and texture files next to itself.

1. Run `blender -b -t 4 -P build_southern_gate.py` to rebuild the master.
2. Run `blender -b southern-gate-master.blend -t 4 -P export_compressed.py` to export desktop and mobile Draco GLBs.
3. Run `blender -b -t 4 -P review_southern_gate.py` to render the desktop export for review.

The deployed files in `public/assets/myrenthia` omit the `-draco` suffix. Both profiles share geometry. Mobile uses 256-pixel textures, so fine surface detail may be reduced. Master textures are packed in the blend file.

## Placement

The visual set is positioned at world Z = 35.5 in Babylon.js. The source uses Blender Z-up and glTF conversion. Existing gameplay collisions and interactions remain in the game code. The set is a decorative façade and does not replace the playable gate behavior.
