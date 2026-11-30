#version 300 es
precision highp float;

// Draws sky.frag behind raster scenes (dancer etc).
// Rebuilds the view ray for each pixel and calls sky(Ray) from sky.frag,
// the same function the ray tracer uses. To use a different sky, don't edit
// this file: swap one in with createProgram's includes option (see sky.frag).

// set by the scene every frame
uniform float u_time;
uniform mat4 uProjectionMatrix;
uniform mat4 uModelViewMatrix;
uniform mat4 uModelTransformationMatrix;

in vec2 vNdc;
out vec4 fragColor;

// the same names ray.frag defines before it includes sky.frag
#define PI 3.14159f
struct Ray {
  vec3 origin;
  vec3 direction;
};

#include "sky.frag"

void main() {
  // clip space back to scene space, so the sky turns with the scene when dragged
  mat4 inv = inverse(uProjectionMatrix * uModelViewMatrix * uModelTransformationMatrix);
  vec4 near = inv * vec4(vNdc, -1.0f, 1.0f);
  vec4 far = inv * vec4(vNdc, 1.0f, 1.0f);
  near /= near.w;
  far /= far.w;

  Ray ray = Ray(near.xyz, normalize(far.xyz - near.xyz));
  vec4 color = sky(ray);

  // same gamma correction ray.frag applies, so the sky looks the same in both
  fragColor = vec4(pow(color.rgb, vec3(1.0f / 2.2f)), color.a);
}
