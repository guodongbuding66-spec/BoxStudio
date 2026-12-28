# BoxStudio V1.12.0 · R31 release validation

The intended public release is based on the exact public V0.81.1 commit
`57fe8d0b8580615f81c34d2347b9ecf0ce3c3592`, plus R1–R31 cumulative source changes.
A regular Git build records its commit in `/release.json`; local candidate metadata
is not a deployment claim.

## Research before implementation
- [R30 public Bao/Pacdora international actual interaction and layout study](BAO-PACDORA-BENCHMARK-R30.md)
- [R31 two-corner pre-glue study and public references](BAO-PACDORA-PREGLUE-R31.md)
- [R31 image anchoring and output constraints](R31-ANCHORED-JPEG.md)
- [R31 carton QR authoring and public references](R31-CARTON-QR-AUTHORING.md)

## Required gates
1. Locked dependency installation and normal (not candidate-labelled) production build.
2. `node tests/full-entry.mjs` and `npm run test:parity-round1` through `npm run test:parity-round31`.
3. Desktop and 390px touch tests for the actual new settings/resource update-log link, pre-glue study, QR authoring, and JPEG anchor operation. Verify true native outputs and clean-profile project ZIP restoration.
4. Baseline migration on the exact old public Git build:
   `node tests/v112-public-baseline-migration.mjs CHROME OLD_DIST NEW_DIST`.
   Test both workspaces in the same browser origin plus old project ZIPs reopened in a clean profile; preserve synthetic business fields, original elements, attachments, and both mark faces.
5. Read the previously delivered R30 candidate against the new normal build:
   `BOXSTUDIO_OLD_ROUND=30 BOXSTUDIO_PUBLIC_VERSION=1.12.0 node tests/v111-preview-migration-browser.mjs CHROME OLD_DIST NEW_DIST`.
6. After an authorized fast-forward push via GitHub CLI, verify the remote main commit exactly. Verify that Vercel serves the same commit and version via the original URL, both entry routes and the changelog. A successful local build, Git push, or third-party status alone is not proof the production URL changed.

R31 new feature-level models: 14,315 ideal pre-glue geometry/negative assertions,
266 JPEG anchor checks, 115 QR authoring checks, plus existing regression suites.
The ideal pre-glue model expressly does not unlock the legacy automatic-bottom production
export. Image anchoring and QR authoring are enabled only for the documented
narrow, independently proven scopes. Outputs are digital evidence, not a physical
press/factory certificate or universal competitive parity. The public library
includes only original/openly licensed or permitted source files; private imported
user artwork is not distributed.
