# Southern Fortress Gate

A visual benchmark with separate Blender masters for the gate and the approach. Existing cottage and alpine masters remain unchanged.

## Production

Use Blender 3.6 with bundled NumPy. Work in a copy of this directory because build scripts write new files alongside themselves.

1. Run `blender -b -t 4 -P build_southern_gate.py` to build the gate master.
2. Run `blender -b -t 4 -P build_southern_approach.py` to build the approach master using the gate materials.
3. Run `blender -b -t 4 -P export_compressed_combined.py` to export combined Draco GLBs.
4. Run `blender -b -t 4 -P review_southern_gate.py` to render the desktop export for review.

Copy the desktop and mobile exports to `public/assets/myrenthia/southern-gate-desktop.glb` and `southern-gate-mobile.glb`. The mobile profile retains geometry and reduces texture resolution to 256 pixels. Fine surface detail may be reduced. Master textures are packed.

## Placement

The combined visual set is positioned at Babylon.js world Z = 35.5. It is decorative. Existing gameplay collision and interaction systems remain in the game code.
