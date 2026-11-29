/**
 * @module renderers
 */
import RenderPass from "./RenderPass";
import { RENDER_PASS_BASIC } from "./basic";

export const RENDER_PASS_SKY = "sky";

/**
 * Add a pass that draws sky.frag behind everything.
 *
 * Runs right after the "basic" pass, into the same output, and only fills
 * pixels nothing was drawn on (depth still at the far plane). Any passes
 * after it (transparent etc) draw on top as usual.
 * Call after addBasicRenderPass if you change the basic pass output.
 *
 * @param {Scene} scene
 * @param {string} programLabel label of a SkyShaderProgram made with
 *   skyBackground.vert / skyBackground.frag
 */
export function addSkyRenderPass(scene, programLabel) {
  const basicPass = scene.passes.get(RENDER_PASS_BASIC);

  const pass = new RenderPass(RENDER_PASS_SKY, {
    objIndependent: true,
    programLabel,
    // draw into whatever the basic pass draws into (canvas or a render target)
    output: basicPass?.output ?? RenderPass.TARGET_CANVAS,
    setup: (gl, scene) => {
      // reset the last material while its own program is still bound,
      // otherwise its cleanup writes land on the sky program
      scene._clearActiveMaterial();

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(false);
    },
    cleanup: (gl) => {
      gl.depthFunc(gl.LESS);
      gl.depthMask(true);
    },
    updateUniforms: (gl, program) => {
      program.draw(gl);
    },
  });

  // passes render in Map order, so slot it in after "basic"
  const entries = [...scene.passes];
  const basicIndex = entries.findIndex(([label]) => label === RENDER_PASS_BASIC);
  entries.splice(basicIndex + 1, 0, [RENDER_PASS_SKY, pass]);
  scene.passes = new Map(entries);
}
