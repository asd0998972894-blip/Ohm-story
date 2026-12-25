// Thumbnail plate for the Spin Battle clip with the viewer "boon": the split-screen wheel moment with every HUD overlay hidden.
// Render a still: node render.mjs episodes/spin_battle_boon/thumb_split.js out.png --still 37.3
// The title text is added afterwards (episodes/.../thumbnail/thumb.html).
import shot from './wheel_split.js';

export default {
  ...shot,
  setup(ctx) {
    const S = shot.setup(ctx);
    const pass = ctx.stage.renderPass;
    S._views = pass.views;
    return S;
  },
  update(t, ctx, S) {
    shot.update(t, ctx, S);
    for (const v of S._views || []) if (v.overlay) v.visible = false;
  },
};
