/**
 * @module shaders/SkyShaderProgram
 */

import ShaderProgram from "./ShaderProgram";
import {
  initSkyUniforms,
  isSkyUniform,
  seedSkyUniforms,
  uploadSkyUniforms,
} from "./skyUniforms";

/**
 * Program for drawing sky.frag behind raster scenes.
 * Use with skyBackground.vert / skyBackground.frag and addSkyRenderPass.
 *
 * Set inputs the same way as on the ray program:
 *   skyProgram.uniforms.u_skyVec0 = [0, 1, 0];
 *
 * @class
 * @alias module:shaders/SkyShaderProgram
 */
export default class SkyShaderProgram extends ShaderProgram {
  constructor(label, vertexShader, fragmentShader, options = {}) {
    super(label, vertexShader, fragmentShader, options);
    seedSkyUniforms(this);
  }

  /**
   * @param {WebGL2RenderingContext} gl
   */
  _init(gl, scene = undefined) {
    super._init(gl, scene);

    // one triangle that covers the whole screen
    this.vao = gl.createVertexArray();
    const previousVAO = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(0);
    gl.bindVertexArray(previousVAO);

    gl.useProgram(this.program);
    initSkyUniforms(this, gl);
  }

  _setUniform(loc, value, gl = this._gl) {
    if (isSkyUniform(loc)) {
      return;
    }
    super._setUniform(loc, value, gl);
  }

  /**
   * Upload sky inputs and draw the background. The program must be bound.
   * @param {WebGL2RenderingContext} gl
   */
  draw(gl = this._gl) {
    uploadSkyUniforms(this, gl);

    const previousVAO = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(previousVAO);
  }
}
