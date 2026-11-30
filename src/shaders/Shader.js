/**
 * @module shaders/Shader
 */

/**
 * Wrapper class to represent shader source
 *
 * @class
 * @alias module:shaders/Shader
 */
export default class Shader {
  /**
   * Create a new shader
   *
   * one of source or source_url needs to be set
   *
   * @param {string} label       the name of the shader
   * @param {*} type             the type of shader
   * @param {*} options          source options
   * @param {string} source_url  url to load source text from
   * @param {string} source      source text
   * @param {Object<string, string>} [includes] swap out `#include` files:
   *   name as written in the shader -> url to use instead (relative to the page).
   *   eg { "sky.frag": "./mySky.frag" }
   */
  constructor(
    label,
    type,
    source_url = undefined,
    source = undefined,
    includes = {},
  ) {
    this.label = label;
    this.type = type;
    this.source = source;
    this.source_url = source_url;
    this.includes = includes;

    this.shader = undefined;

    this.load = this.load.bind(this);
    this.init = this.init.bind(this);
  }

  /**
   * Initialize the shader wth webgl context
   * @param {WebGL2RenderingContext} gl the webgl2 context from the scene canvas
   */
  init(gl) {
    let shader = gl.createShader(this.type);
    gl.shaderSource(shader, this.source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error(
        `Shader ${this.label} was not able to compile properly.\n${this.source}`,
      );
      throw new Error(gl.getShaderInfoLog(shader));
    }
    this.shader = shader;
  }

  /**
   * Load a shader from a remote source file into the source attribute
   *
   * Lines of the form `#include "path"` are replaced with the contents of
   * that file, resolved relative to the file doing the including, unless
   * this.includes swaps that path for another file.
   * Included files can include other files. Each file is only included once.
   *
   * if source_url is undefined, ignore
   */
  async load() {
    if (!this.source_url) {
      return;
    }

    const page = globalThis.location?.href;
    const url = new URL(this.source_url, page).href;
    const swaps = {};
    for (const [name, swapUrl] of Object.entries(this.includes)) {
      swaps[name] = new URL(swapUrl, page).href;
    }
    this.source = await Shader._loadWithIncludes(url, new Set(), swaps);
  }

  /**
   * Fetch a shader file and recursively inline its `#include "path"` lines
   *
   * @param {string} url  absolute url of the file to load
   * @param {Set<string>} seen urls already included, to skip repeats and cycles
   * @param {Object<string, string>} swaps include path -> absolute url to use instead
   * @returns {Promise<string>} the source with includes inlined
   */
  static async _loadWithIncludes(url, seen, swaps = {}) {
    seen.add(url);

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(
        `Failed to load ${url}: ${response.status} ${response.statusText}`,
      );
    }
    const text = await response.text();

    const lines = text.split("\n");
    const out = [];
    for (const line of lines) {
      const match = line.match(/^\s*#include\s+"([^"]+)"/);
      if (!match) {
        out.push(line);
        continue;
      }
      const includeUrl = swaps[match[1]] ?? new URL(match[1], url).href;
      if (seen.has(includeUrl)) {
        out.push(`// ${match[1]} already included`);
        continue;
      }
      out.push(`// begin include ${match[1]} (${includeUrl})`);
      out.push(await Shader._loadWithIncludes(includeUrl, seen, swaps));
      out.push(`// end include ${match[1]}`);
    }
    return out.join("\n");
  }
}
