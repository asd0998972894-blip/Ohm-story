// Thumbnail plate: shot01 with every HUD overlay (subs, bars, panels) hidden.
// node render.mjs episodes/weakest_class_dragon/thumb_s01.js out.png --still <t>
import shot from './shot01.js';
export default {
  ...shot,
  setup(ctx) { const S = shot.setup(ctx); S._views = ctx.stage.renderPass.views; return S; },
  update(t, ctx, S) { shot.update(t, ctx, S); for (const v of S._views || []) if (v.overlay) v.visible = false; },
};
