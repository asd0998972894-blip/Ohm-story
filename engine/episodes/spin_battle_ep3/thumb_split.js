// Thumbnail plate for Spin Battle EP3: the split-screen wheel moment with every HUD overlay hidden.
// Render a still: node render.mjs episodes/spin_battle_ep3/thumb_split.js out.png --still 38.2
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
    S.ohm.setExpression('angry'); S.red.setExpression('angry'); S.ohm.tag.visible = false;               // fighting faces for the cover
    for (const v of S._views || []) if (v.overlay) v.visible = false;
  },
};
