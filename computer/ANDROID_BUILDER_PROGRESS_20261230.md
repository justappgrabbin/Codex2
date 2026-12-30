# Onboard universal execution checkpoint — 2026-12-30

## Result
Preserved the original SynthiaSystem, shared semantic mesh, registered runtime
adapters, six-bit resolver, 11-stage pipeline, learned runtime synthesis, and
local file admission. Replaced only the Android conversation execution chamber
with a bounded local guest using the already pinned QuickJS dependency. No
Docker prerequisite for onboard artifact execution. No new Wasm artifact runtime;
QuickJS itself is implemented with bundled WebAssembly. The optional approved
Docker project-construction worker and original legacy adapter remain preserved.

## Local verification
Tested against the exact extracted Dec 22 verified APK runtime (Actions run
51170825812), with the new adapter installed in the scratch copy. Four new tests
and fourteen existing test/subtest results passed, including:
- Actual JS and Python synthesis each printed 42 through all 11 stages, with
  canonical address and execution receipt. Native JSON returned answer 42.
- Guest host globals and node:fs import blocked; timeout, async, UTF-8, isolated
  VFS, failed-write rollback tested. Unsupported Ruby failed honestly.
- Imported 600,000-byte binary recovered byte-for-byte after restart through
  existing ATO address recall; ten admitted unique files persisted across host restart.
- The full resident Android package was not yet rebuilt at this checkpoint.

## Full-setup gap (not certified)
Original Drive change record:
https://drive.google.com/file/d/1_w1Stjm-OC1F18WwSMtGRLeFKlQu2CVC/view
Original reassembly record:
https://drive.google.com/file/d/1l4x0gpaZ9OwbF0M8M_lY0q2jocxf8lSW/view
Swarm Factory plan, including Tzolkin 13x20 phase state, 3-2-1 hexagram register,
5x5 recursive dimensional operators, and native source dissection:
https://drive.google.com/file/d/1zGMqOyfgGYXp-8lZf-URP4YZyV1HAMDt/view

Current resolver counts the whole byte stream but retains only the first 4096
six-bit states (3072 bytes' worth) for graph analysis. Source-order-only
dependencies and index-based field assignment are not full semantic dependency
inference or the user's Proportion of Perspective. The fold currently records
summaries and a hash, not a proven large-file reconstruction. Byte-exact recall
from preserved original bytes is not reconstruction from a primitive recipe.
Phase-space source is present; latest Tzolkin schedule, phase basis, 5x5
perspective matrix, and full scale-up primitive uploader are not yet verified
on the resident execution path. Locate original executable components and
connect without replacing them. Test large files using measured memory/time,
round-trip reconstruction hash, execution equivalence, and persistence.
The current bounded guest is for individual realized JS programs, not arbitrary
large files/native binaries. No blanket language-support claim.

## Next build gate
APK workflow now verifies installed emulator's actual /api/execute endpoint
for JS and Python via adb loopback, requiring 11 successful stages, address,
path, output and onboard engine, in addition to prior Android startup checks.
The APK workflow no longer pulls a Docker image, while the resident regression
workflow retains Docker for explicitly approved project-build tests.
