// Default sky / background: the original dark gradient.
//
// Pulled in with `#include "sky.frag"` (see Shader.load) by
//   ray.frag            ray tracer, for rays that miss every object
//   skyBackground.frag  raster scenes, drawn behind everything (addSkyRenderPass)
//
// To use a different sky in one scene without changing this file, write your
// own sky file (anywhere, eg in your project) and swap it in when creating the program:
//   scene.createProgram(label, vert, frag, ProgramClass,
//     { includes: { "sky.frag": "path/to/mySky.frag" } });
//
// A sky file has no #version or main(), defines vec4 sky(Ray ray), and can use
//   Ray (origin, unit-length direction, +y up), PI, u_time (seconds),
//   and these uniforms if it declares them (uploaded as floats every frame):
//     uniform vec3 u_skyVec0, u_skyVec1, u_skyVec2, u_skyVec3;
//     uniform float u_skyFloat0, u_skyFloat1;
//   set from js with program.uniforms.u_skyVec0 = [x, y, z] etc.
// Return linear color; the caller gamma corrects afterwards. .a is unused.

vec4 sky(Ray ray) {
  float t = 0.5f * (ray.direction.y + 1.0f);
  return vec4(mix(vec3(0.09f, 0.12f, 0.18f), vec3(0.18f, 0.21f, 0.27f), t), 1.0f);
}
