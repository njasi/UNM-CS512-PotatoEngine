/**
 * @module shaders/skyUniforms
 */

/**
 * sky.frag inputs, name -> component count.
 * Shared by every program that includes sky.frag.
 * Values are stored when set and uploaded as floats once per frame
 * by uploadSkyUniforms, so plain arrays and whole numbers both work.
 */
export const SKY_UNIFORMS = {
  u_skyVec0: 3,
  u_skyVec1: 3,
  u_skyVec2: 3,
  u_skyVec3: 3,
  u_skyFloat0: 1,
  u_skyFloat1: 1,
  u_skyState: 1,
};

/**
 * Register the sky uniforms and their default values.
 * Call from a program's constructor, so they can be set before scene.load().
 * The program's _setUniform must skip sky uniforms (see isSkyUniform).
 * @param {import("./ShaderProgram").default} program
 */
export function seedSkyUniforms(program) {
  for (const name of Object.keys(SKY_UNIFORMS)) {
    program.locs[name] = null;
  }
  program.uniforms.u_skyVec0 = new Float32Array([0, 0, 0]);
  program.uniforms.u_skyVec1 = new Float32Array([0, 0, 0]);
  program.uniforms.u_skyVec2 = new Float32Array([0, 0, 0]);
  program.uniforms.u_skyVec3 = new Float32Array([0, 0, 0]);
  program.uniforms.u_skyFloat0 = 0;
  program.uniforms.u_skyFloat1 = 0;
  program.uniforms.u_skyState = 0;
}

/**
 * Look up the sky uniform locations. Values already set are kept.
 * Call from a program's _init after it is linked.
 * @param {import("./ShaderProgram").default} program
 * @param {WebGL2RenderingContext} gl
 */
export function initSkyUniforms(program, gl) {
  for (const name of Object.keys(SKY_UNIFORMS)) {
    program.locs[name] = gl.getUniformLocation(program.program, name);
  }
}

/**
 * @param {string} name uniform name
 * @returns {boolean} true if it is one of the sky uniforms
 */
export function isSkyUniform(name) {
  return name in SKY_UNIFORMS;
}

/**
 * Upload the current sky uniform values as floats.
 * The program must be bound.
 * @param {import("./ShaderProgram").default} program
 * @param {WebGL2RenderingContext} gl
 */
export function uploadSkyUniforms(program, gl) {
  for (const [name, size] of Object.entries(SKY_UNIFORMS)) {
    const location = program.locs[name];
    // null when sky.frag doesn't use it and the compiler dropped it
    if (location == null) {
      continue;
    }
    const value = program.uniforms[name];
    if (size === 1) {
      gl.uniform1f(location, Number(value));
    } else {
      gl.uniform3fv(location, Float32Array.from(value));
    }
  }
}