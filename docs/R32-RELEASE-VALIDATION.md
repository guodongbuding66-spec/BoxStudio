# BoxStudio V1.13.0 / R32 release validation
Released predecessor: V1.12.0 commit `f16fc0b5404d391ac10d795d372a86ad64bd2ab0`.
R31 actual GitHub Actions inspection found 38 completed runs, 11 success/27 failure; the cumulative model, full-entry, build and first 26 browser checks passed, then a genuine 390px target size failure stopped the remaining browser/native stages.
R32 requalifies historical assertions rather than disabling their workflows or relaxing production safety:
- [Historical release gates](R32-HISTORICAL-RELEASE-GATES.md)
- [Browser compatibility and mixed font correctness](R32-BROWSER-WORKFLOW-COMPAT.md)
- [Precise pre-glue controls](BAO-PACDORA-PREGLUE-R32.md)
- [Same-size uniform rectangular page estimate](R32-SHEET-GRID-ESTIMATE.md)
- [Revised 0427 newly generated artwork](R32-0427-TEMPLATE-ARTWORK.md)

Required tests: `npm ci --ignore-scripts`, `npm run build`, `node tests/full-entry.mjs`, parity rounds 1–32. R32 cumulative tests now retain actual V61 four-hole registered RGB output (old unsupported export still rejects), V77 valid rotation with an explicit out-of-bounds negative, V71 real template geometry, true old rich run weight, and original page-grid math vs independent guarded production imposition.
Desktop/390/320 actual user paths include native compare, immutable projects, pre-glue control dimensions, fixed angles, and physical read-only world-vertex bounds. Linux font-fallback test isolates only installed Latin fonts, does not install CJK fonts or weaken 44px requirement.
Publication only when the normal build and actual GitHub main and Vercel production `/release.json` identify the same commit. GitHub Actions success is separate from deployment and must be observed, not inferred from local tests. No general competitor parity, factory compliance, full CDR, press grade, or actual paper fiber direction claim. User private graphics excluded from public artifacts.
