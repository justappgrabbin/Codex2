# Original Synthia primitive and perspective recovery — 2026-12-30

Non-destructive recovery onto the verified Codex2 Android execution spine, parent
3065772231c2a6d35204e7118102662477314a5e. Nothing in the previous Git history
or Drive sources was deleted. Previous APK CI: run 52763108459.

## Provenance
The supplied archive links were retrieved and checked against Drive's SHA-256.
The observed succession was a real loss of active source, not simply a missing
dependency: the automata checkpoint contained eight src/automata modules;
the later PRE-DNA checkpoint had zero. No literal superseded directory was
identified in the examined archives. The 5.8 image-kit archive is metadata;
the Hover archive contains an APK whose bundled Linux rootfs contains
/opt/synthia58. The recovered perspective registry came from that source.

| Source | Drive file ID | SHA-256 |
|---|---|---|
| Universal Primitive Bridge patch | 1BL41BXj1TODqDrPtqjRigGDRYkQWeS1F | 0bd29c58288e43e543de4558714b24c6cc8ba00c96ab9fa90b47f8eff1f388cd |
| Automata Kernel checkpoint | 1hedUH1DCMx-noY1HPLoZmadfiogAOCUF | 65caa3f2c5b1530a962ff6cb409fb04550f24cf99c9a1ba3f2d8f8abe68fa009 |
| PRE-DNA checkpoint | 1Miu9fK7Gf-6Wgk6TSS7WVm3FN-a4pFlE | 1cd97f41a70006b98fb7a95db927a7e026d42331822c67f07bd99c7b2f67df82 |
| Klein Situation Router/AutoLing patch | 1Xiv8p1QdfWI0M2oPpd_ioWhhhR_d04kD | 143da8892890d01eec2f694c281f726710b028e69720af098bb874a18588924f |
| Canonical Morph integration patch | 1p_TF-_6NYXO3UtcbM_Z49_Dx3zWkCAFb | 102791e89ee6c65d8a3e8ea7093b86be173b62389252afedeb2ce729c569a850 |
| 5.8 image kit | 1sLZ3Nf_TQ3WfHqZ7d0WZUxm0RISkMVNO | cdcbf2486ca6d4e79205424c38c401c91f295b8dfee5c3edf971e36378d1634b |
| 5.8 Hover APK archive | 12DnNUmOcSQPmCo4LwB8k0z54xc6i5Vel | ebe48a5f45e2713653c64d6818026fc90653f199ad19129d1cafae5272052283 |

Inner APK SHA-256: b2803083a5c05ae76a3f60902a96b9634ab8489286e1409e281ad1107d96f47e.

## Integration and verification
- Preserve the original modules byte-for-byte inside engines/recovered-primitive-bridge/src.
  Four vendor re-export shims reuse the existing byte-identical donor modules.
- The original normalizer, decomposer, reducer, five-field compiler and Klein router
  prepare an artifact. The authoritative live eleven-stage pipeline executes exactly
  once. The original kernel finalizes with the real result, and the perspective
  registry supplies five post-execution observer reads. The canonical address is
  not replaced by the preparation address.
- Explicit *.primitive.json with schema synthia.primitive-program.v1 selects the
  original VM, adapted only at its ESM export boundary for the bounded local guest.
  Ordinary JSON continues through its existing path. Graph execution capped at
  2048 nodes plus existing guest resource limits.
- Original overlays on matching checkpoint: 16/16 legacy tests passed
  (12-automata-ingestion-execution, 13-universal-foreign-execution,
  14-klein-situation-router).
- New regression suite on previous APK's extracted runtime with recovered changes:
  3/3 passed: actual JS and Python, five fields/observer views, repeated compilation
  reuse, AutoLing learning, actual matrix product [[19,22],[43,50]], native ordinary
  JSON, failed unsupported graph operation, and existing phase-space projection.
- Extended Android emulator gate checks all three runtime paths and receipts.
  New Android build must pass separately; host tests are not Android tests.

## Phase-space and outstanding limits
The already bundled engines/unified-execution-spine/src/pure-synthia/engine/v2/
phase_space_engine.js has compose and read-only project(trace,basis). Structural
and chronological projections reused one completed trace without incrementing
the engine tick in the regression test. This is alternate-basis reuse, not proof
of a complete phase-space optimizer. The older interrogative mapping was not
activated because it conflicts with newer dimensional assignments.

Related existing code:
- Experiential-swarm/source/dual-swarm/hexcodec.mjs (36-bit mixed-radix address,
  8x8 Walsh basis, reversible XOR video); hextemporal.mjs (temporal state).
- Experiential-swarm/releases/2026-12-19/android/core/world/TzolskinVisualEncoder.kt
  (13 x 20 kin visual encoding, not a universal execution scheduler).
- Semantic-state-space/src/engine/math5d.ts and swarmSim.ts (5D rotation,
  typed-array preallocation, phase offsets).
- 5.8 rootfs contains DNA-PROPORTION-OF-PERSPECTIVE-FINAL-RECODE.md,
  semantic-genome and relational-operator runtime, not yet fully wired here.

No new Docker or WASM artifact execution runtime added. The unchanged existing
QuickJS implementation does have an internal bundled WASM dependency; this
recovery is not yet a fully WASM-free build. The old reducer caps individual
unit atom counts at 4096. The bounded 4 MiB/64-entry in-memory compilation cache
is not durable or lossless arbitrary-file reconstruction. The text execution
endpoint does not admit arbitrary binary archives for inflation. Arbitrary
foreign language/binary lowering, whole-file restoration from recipes,
full DNA state allocation, and Tzolkin general execution remain unverified.
A six-bit gate label is not a demonstrated six-bit lossless encoding of arbitrary
files. The supplied Gan/Stromberg theorem on universal primitive functions does
not establish that compression property.
 
## Source integrity
SHA-256 of recovered original source files (excludes four new re-export shims):

```text
85ab4810d4b36796758f1aff7542d4605355ab30143ac9724a740be280b6fd1b  engines/recovered-primitive-bridge/src/automata/artifact-normalizer.mjs
2153439dea359337d67454388c78e59a3a15f77f35259cc167a45db90e6aeb9d  engines/recovered-primitive-bridge/src/automata/browser-automata-store.mjs
08bfebffb93870790ded5289638ede822aac99a21f97d5adb718816aecd86d8d  engines/recovered-primitive-bridge/src/automata/browser-execution-surface.mjs
23647406441f476a86afdcba98697b41e28f1975242e07c436759f51b2ba18a3  engines/recovered-primitive-bridge/src/automata/five-field-compiler.mjs
e4f537ff42556f5c3be52795395f9c43b1798d529cf78ff0acf064fe42a65e38  engines/recovered-primitive-bridge/src/automata/foreign-format-registry.mjs
eef3f2e84848ec9269b5958b062f45afca1894b947e0219d96d3bb03c31d28fc  engines/recovered-primitive-bridge/src/automata/foreign-structure-decomposer.mjs
2193552f2a11d22db71135d67f25f8a54a9303c71e3c0c5746a30ff73d4244f8  engines/recovered-primitive-bridge/src/automata/index.mjs
d47d42279c8786fe0a3f6d792768c37a98d8dcc580ddffa8ade8cdcb32e06c55  engines/recovered-primitive-bridge/src/automata/ingestion-execution-kernel.mjs
ccf76d1ddc77273224cfb682ec13c8279c22679a8acb606c2414ab46f36bb413  engines/recovered-primitive-bridge/src/automata/ontological-address.mjs
a7918acb57c7dd37513554ce2e84188b8479e2a9125401520980d1715e73ea81  engines/recovered-primitive-bridge/src/automata/primitive-reducer.mjs
fb93181deac595f79295074008431336f24dde622e12414f85dce9e542358784  engines/recovered-primitive-bridge/src/automata/universal-primitive-execution-bridge.mjs
369de2b1647ddd0bddbd25046ca65061bc8a651813c88c72eff4b577eba37f4e  engines/recovered-primitive-bridge/src/klein/index.mjs
bc5e23f4b421527475370b5ca877fdff2052f8acad52662dfa953fad09ecb5f7  engines/recovered-primitive-bridge/src/klein/klein-situation-router.mjs
f8dc2a9811ca4ec795bde0e9492e6bf8073d3d0467d407e82343a2cc234a07b7  engines/recovered-primitive-bridge/src/state-space/dimension-perspective-registry.mjs
796edb523c4a60d9ce36d8fa9394430f10b3701e319d26e68e030eb60f579dae  engines/recovered-primitive-bridge/src/util.mjs

```
