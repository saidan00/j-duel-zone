# j Punching Bag

**Read [AI_IMPLEMENTATION_GUIDE.md](AI_IMPLEMENTATION_GUIDE.md) before you add or change a Finisher, a Stance, or anything they use** (hands, bag, camera, VFX, sound, input). It covers the architecture, shared helpers, working templates, pitfalls and the validation recipe, so you do not need to survey the codebase again.

- If the guide and the code disagree, the code is right. Fix the guide in the same change.
- Update the guide when you add a pattern, a shared system, a hook or a convention.
- Edit `src/`, never `index.html`. Run `node build.mjs` and commit both together (Node, plus `npm install` once).
- `src/` is ES modules, loaded in the order of `src/late.ts`: list new files there. Run `npm run check` before you finish.
