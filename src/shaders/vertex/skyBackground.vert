#version 300 es
// full screen triangle for the sky pass, see SkyShaderProgram
layout(location = 0) in vec2 position;

out vec2 vNdc;

void main() {
  vNdc = position;
  // z = w puts it on the far plane, so anything drawn in the scene is in front
  gl_Position = vec4(position, 1.0f, 1.0f);
}
