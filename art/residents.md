# Resident models

The faces use the [MakeHuman base mesh and adult shape targets](https://github.com/makehumancommunity/mpfb2/tree/30c159e4632ce72a6c0c6ec9650987cf432608cc/src/mpfb/data) from MPFB. The project releases these mesh and target assets under [CC0](https://github.com/makehumancommunity/mpfb2/blob/30c159e4632ce72a6c0c6ec9650987cf432608cc/LICENSE.md). The base mesh credits Data Collection AB, Joel Palmius and Jonas Hauquier (2020).

Only the head surface is used. The bake aligns twelve adult shapes to the same eye line and reduces them to two shared triangle meshes. Positions use signed 16-bit coordinates in quarter millimetres. The browser blends the shapes for each resident and adds skin colour, eyebrows, lips, facial hair and jaw weights. The bodies, clothes, hair, props and animation are built in Northwoods. The game loads the baked file locally and needs no external model service.

## Regenerating the heads

Run `python3 scripts/resident-heads.py` from the project root. The Python standard library is sufficient. The script reads the pinned revision above and writes `site/lib/resident-heads.js`. To work offline, pass the path to a directory containing `base.obj` from `3dobjs` and all twelve `{african,asian,caucasian}-{male,female}-{young,old}.target.gz` files from `targets/macrodetails`. The files should be together in the same directory. A regular build or test run uses the committed data and skips this step.
