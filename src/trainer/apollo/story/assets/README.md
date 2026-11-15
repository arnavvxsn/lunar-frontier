# Apollo 11 EVA suit

`a7l.glb` is the game’s Apollo-era suit reconstruction. The underlying skinned model is [Astronaut in Spacesuit](https://grab3d.com/models/characters/astronaut-in-spacesuit/) by Grab3D, released under [CC0 1.0](https://grab3d.com/license/). Grab3D documents AI-assisted draft modeling on its licensing page. The physical references for this reconstruction are the [NASA A-7L suit development history](https://ntrs.nasa.gov/citations/20160002039), the [NASA photograph of Aldrin in his flight suit](https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/a11_h_40_5903.html), and the Smithsonian’s [A7-L flown suit collection record](https://collections.si.edu/search/detail/edanmdm:nasm_A19730040000). The [restricted Smithsonian scan](https://avpreservation.si.edu/edan-record/3d_package%3Ad8c63ba6-4ebc-11ea-b77f-2e728ce88125) served as a visual reference.

The rig’s 24 bones and suit fabric, sculpted seams, boots, gloves, and life support volume come from the licensed base. The mission version removes orange panels, fits A7L-inspired pressure connectors and hoses, adds a left-shoulder U.S. flag and an individual name tag, and uses a warm reflective gold visor. Hardware shapes and the proportions of the backpack and controls are artistic approximations. It is sized to 1.85 m including helmet and boots, +Z facing, Y up, sole at zero. The body uses an optimized one-draw skinned mesh with 71,998 triangles and JPEG color, normal, and metallic-roughness maps. Meshopt geometry compression keeps the asset around 2.2 MB. Name tags and equipment are rigid attachments to the skeleton.

The gameplay motion takes are authored in `a7lMotion.ts` and compiled into Three.js keyframe clips once when first needed. Two-bone solves generate the target limb rotations. The ladder and walking takes align contact against the expected gameplay speed and rung spacing. Action inputs select and blend local poses while the EVA controller owns route and locomotion. The original source model’s walk and run are retained in the GLB as reference takes.

## Rebuild

Use `gltfpack` 1.3 and Node with `sharp` available. Download the [rigged CC0 GLB](https://grab3d.com/dl/astronaut-in-spacesuit-rigged/astronaut-in-spacesuit-rigged.glb) and verify SHA-256 `9a6eade71e81c8f6b742a37e847f031d72e55ccc56bf7ed3269ad161f311326b`.

```sh
gltfpack -i astronaut-in-spacesuit-rigged.glb -o packed.glb -si 0.24 -sp -sv -cc -kn -vpf
node repackSuit.mjs astronaut-in-spacesuit-rigged.glb packed.glb a7l.glb
```

The repack script applies the A7L-inspired cloth palette and visor finish, then sizes the texture maps and updates the binary asset without touching its skeletal weights.
