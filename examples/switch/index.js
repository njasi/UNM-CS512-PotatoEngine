import Scene from "../../src/Scene";
import RayShaderProgram from "../../src/shaders/RayShaderProgram";
import controls from "../../src/controls";
import flight from "../../src/controls/flight";
import { RayObject } from "../../src/objects";
import {
  ProceduralMaterial,
  RayMaterial,
  RayTextureDescriptor,
  TD,
  Texture2DArray,
} from "../../src/materials";
import { rgba } from "../../src/util/color";
import { makeEditorTabs, syncProperties } from "../../src/controls/sceneEditor";
import {
  ProceduralMaterialRenderPass,
  RayRenderPass,
} from "../../src/renderers";
import ProceduralMaterialProgram from "../../src/shaders/ProceduralMaterialProgram";

const SHADER_PROGRAM_RAY = "ray";
const SHADER_PROGRAM_PROCEDURAL = "SHADER_PROGRAM_PROCEDURAL";

const SCENE_DEFAULT = "default-showcase";
const SCENE_GALLERY = "material-gallery";

const scene = new Scene("glcanvas");
scene.rotationX += Math.PI / 6;
scene.defaultPasses = [RayRenderPass.RENDER_PASS_RAY];

const rayProgram = scene.createProgram(
  SHADER_PROGRAM_RAY,
  "../../src/shaders/vertex/ray.vert",
  "../../src/shaders/fragment/ray.frag",
  RayShaderProgram,
);

const proceduralProgram = scene.createProgram(
  SHADER_PROGRAM_PROCEDURAL,
  "../../src/shaders/vertex/procedural.vert",
  "../../src/shaders/fragment/proceduralTile.frag",
  ProceduralMaterialProgram,
);

/**
 * Add textures to the scene
 */
function addTextures() {
  const textureSet = new Texture2DArray(scene.gl, 512, 512, 10, {
    label: "textureSet",
  });
  textureSet.load("./brick.png", 0);
  textureSet.load("./brick.png", 1);
  scene.addTexture("textureSet", textureSet, { load: false });

  // Adds its own texture array, so register after textureSet
  ProceduralMaterialRenderPass.add(scene, {
    materials: [
      new ProceduralMaterial("tileTest", SHADER_PROGRAM_PROCEDURAL, {
        params: [8],
      }),
      new ProceduralMaterial("tileTest2", SHADER_PROGRAM_PROCEDURAL),
    ],
  });
}

const MAT_BLUE_GLASS = "blueGlass";
const MAT_GREEN_DIFFUSE = "greenDiffuse";
const MAT_GLASS_TILE = "glassTile";
const MAT_IMAGE = "imagemat";
const MAT_PROCEDURAL_BAKED = "MAT_PROCEDURAL_BAKED";

let glass;
let lightSphere;
let orbitSphere;
let gallerySpinner;

/**
 * Add materials to the scene
 */
function addMaterials() {
  glass = new RayMaterial(MAT_BLUE_GLASS, {
    ka: [0, 0, 1],
    kd: [0, 0, 1],
    ks: [0, 0, 1],
    refractiveIndex: 2.42,
  });

  const diffuse = new RayMaterial(MAT_GREEN_DIFFUSE, {
    ka: [0, 1, 0],
    kd: [0, 1, 0],
    ks: [0, 1, 0],
  });

  const glassTile = new RayMaterial(MAT_GLASS_TILE, {
    ka: [1, 0, 1],
    kd: [1, 0, 1],
    ks: [1, 0, 1],
    refractiveIndex: 2,
    textureInformation: [
      new RayTextureDescriptor(
        TD.SOURCE_FUNCTION,
        TD.BLEND_NORMAL,
        TD.TEXTURE_ALBEDO,
        255,
      ),
    ],
  });

  const imageMaterial = new RayMaterial(MAT_IMAGE, {
    ka: [0.5, 0.5, 0.5],
    kd: [0.5, 0.5, 0.5],
    ks: [0.5, 0.5, 0.5],
    textureMapLabel: "textureSet",
    textureInformation: [
      new RayTextureDescriptor(
        TD.SOURCE_TEXTURE,
        TD.BLEND_NORMAL,
        TD.TEXTURE_ALBEDO,
        1,
      ),
    ],
  });

  const proceduralMaterial = new RayMaterial(MAT_PROCEDURAL_BAKED, {
    ka: [0.5, 0.5, 0.5],
    kd: [0.5, 0.5, 0.5],
    ks: [0.5, 0.5, 0.5],
    textureMapLabel: ProceduralMaterialRenderPass.TEXTURE_2DARRAY_PROCEDURAL,
    textureInformation: [
      new RayTextureDescriptor(
        TD.SOURCE_PROCEDURAL,
        TD.BLEND_NORMAL,
        TD.TEXTURE_ALBEDO,
        0,
      ),
    ],
  });

  scene.addMaterial(glass, SHADER_PROGRAM_RAY);
  scene.addMaterial(diffuse, SHADER_PROGRAM_RAY);
  scene.addMaterial(glassTile, SHADER_PROGRAM_RAY);
  scene.addMaterial(imageMaterial, SHADER_PROGRAM_RAY);
  scene.addMaterial(proceduralMaterial, SHADER_PROGRAM_RAY);
}

/**
 * build objects for the default raytraced scene
 */
function buildDefaultSceneObjects() {
  orbitSphere = new RayObject("testSphere", RayObject.OBJECT_TYPE_SPHERE, {
    radius: 2,
    materialIndex: -3,
  });

  const sphere2 = new RayObject("testSphere2", RayObject.OBJECT_TYPE_SPHERE, {
    radius: 2,
    materialLabel: MAT_BLUE_GLASS,
    position: [10, 0, 0],
  });

  const cube = new RayObject("testCube", RayObject.OBJECT_TYPE_CUBE, {
    halfSize: 2,
    position: [0, 0, -5],
    materialLabel: MAT_BLUE_GLASS,
  });

  const cube3 = new RayObject(
    "testCube3",
    RayObject.OBJECT_TYPE_INVERTED_CUBE,
    {
      halfSize: 2,
      position: [4, -1, -10],
      materialIndex: -2,
    },
  );

  const cube2 = new RayObject("testCube2", RayObject.OBJECT_TYPE_CUBE, {
    halfSize: 1,
    position: [10, 0, -5],
    materialIndex: -3,
  });

  const plane = new RayObject("testPlane", RayObject.OBJECT_TYPE_PLANE, {
    position: [0, -10, 0],
    width: -1,
    depth: -1,
    materialIndex: -6,
  });

  const defaultLight = new RayObject(
    "testLightSphere",
    RayObject.OBJECT_TYPE_SPHERE,
    {
      radius: 0.5,
      light: true,
      lightPower: 3,
      materialIndex: -2,
    },
  );

  return [
    { object: orbitSphere, programLabel: SHADER_PROGRAM_RAY },
    { object: sphere2, programLabel: SHADER_PROGRAM_RAY },
    { object: cube, programLabel: SHADER_PROGRAM_RAY },
    { object: plane, programLabel: SHADER_PROGRAM_RAY },
    { object: defaultLight, programLabel: SHADER_PROGRAM_RAY },
    { object: cube2, programLabel: SHADER_PROGRAM_RAY },
    { object: cube3, programLabel: SHADER_PROGRAM_RAY },
  ];
}

/**
 * build objects for a second scene showcasing textures and procedural materials
 */
function buildGallerySceneObjects() {
  gallerySpinner = new RayObject(
    "galleryProceduralSphere",
    RayObject.OBJECT_TYPE_SPHERE,
    {
      radius: 2.2,
      position: [-4, 0, -4],
      materialLabel: MAT_PROCEDURAL_BAKED,
    },
  );

  const brickCube = new RayObject(
    "galleryBrickCube",
    RayObject.OBJECT_TYPE_CUBE,
    {
      halfSize: 2,
      position: [4, 0, -4],
      materialLabel: MAT_IMAGE,
    },
  );

  const tileGlassSphere = new RayObject(
    "galleryGlassTileSphere",
    RayObject.OBJECT_TYPE_SPHERE,
    {
      radius: 1.8,
      position: [0, 1.5, -8],
      materialLabel: MAT_GLASS_TILE,
    },
  );

  const floorPlane = new RayObject(
    "galleryFloor",
    RayObject.OBJECT_TYPE_PLANE,
    {
      position: [0, -6, 0],
      width: -1,
      depth: -1,
      materialLabel: MAT_GREEN_DIFFUSE,
    },
  );

  const galleryLight = new RayObject(
    "galleryLightSphere",
    RayObject.OBJECT_TYPE_SPHERE,
    {
      radius: 0.6,
      position: [0, 4, 2],
      light: true,
      lightPower: 4,
      materialIndex: -2,
    },
  );

  return [
    { object: gallerySpinner, programLabel: SHADER_PROGRAM_RAY },
    { object: brickCube, programLabel: SHADER_PROGRAM_RAY },
    { object: tileGlassSphere, programLabel: SHADER_PROGRAM_RAY },
    { object: floorPlane, programLabel: SHADER_PROGRAM_RAY },
    { object: galleryLight, programLabel: SHADER_PROGRAM_RAY },
  ];
}

function registerSceneStates() {
  scene.registerSceneState(SCENE_DEFAULT, {
    background: rgba(64, 112, 255, 1),
    rotationX: Math.PI / 6,
    rotationY: 0,
    setup: () => ({ objects: buildDefaultSceneObjects() }),
    onEnter: (s) => {
      lightSphere = s.getObject("testLightSphere");
    },
    update: () => {
      if (orbitSphere) {
        orbitSphere.position[0] = 5 * Math.sin(scene.time / 500);
        orbitSphere.position[1] = 5 * -Math.cos(scene.time / 500);
      }
    },
  });

  scene.registerSceneState(SCENE_GALLERY, {
    background: rgba(24, 28, 48, 1),
    rotationX: Math.PI / 12,
    rotationY: 0.25,
    setup: () => ({ objects: buildGallerySceneObjects() }),
    onEnter: (s) => {
      lightSphere = s.getObject("galleryLightSphere");
    },
    update: () => {
      if (gallerySpinner) {
        gallerySpinner.position[1] = Math.sin(scene.time / 400) * 1.2;
      }
    },
  });
}

flight.setupMouseControls(scene, {
  scalePitch: 1,
  scaleYaw: -1,
});
const cameraCB = flight.setupKeyboardControls(scene);

function updateScene(dt) {
  syncProperties();
  requestAnimationFrame(scene.render);
  cameraCB(dt);
}

/**
 * Attach event listeners to the html elements
 */
function setupInputControls() {
  function handleUniformSlider(event) {
    const val = Number(event.target.value);
    const valEle = document.getElementById(event.target.name + "-value");
    if (valEle) {
      valEle.innerHTML = val;
    }
    rayProgram.uniforms[event.target.name] =
      event.target.type == "checkbox" ? (event.target.checked ? 1 : 0) : val;
  }

  [...document.getElementsByClassName("uniform-slider")].forEach((slider) =>
    slider.addEventListener("input", handleUniformSlider),
  );

  const lightPowerEl = document.getElementById("lightPower");
  if (lightPowerEl) {
    lightPowerEl.addEventListener("input", (e) => {
      if (lightSphere) {
        lightSphere.lightPower = e.target.value;
      }
      const valEl = document.getElementById(e.target.name + "-value");
      if (valEl) valEl.innerText = e.target.value;
    });
  }

  document.getElementById("blueGlassIOR").addEventListener("input", (e) => {
    glass.refractiveIndex = e.target.value;
    document.getElementById(e.target.name + "-value").innerText =
      e.target.value;
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "1") {
      scene.switchScene(SCENE_DEFAULT);
    } else if (e.key === "2") {
      scene.switchScene(SCENE_GALLERY);
    }
  });
}

scene.setUpdateCB(updateScene);


/**
 * Main init function
 * - load the scene shaders
 * - init all objects
 * - initialize buffers
 * - attach keyboard, mouse, input listeners
 * - start animation loop
 */
async function main() {
  RayRenderPass.add(scene, SHADER_PROGRAM_RAY);
  addMaterials();
  addTextures();

  await scene.load();

  registerSceneStates();
  scene.switchScene(SCENE_DEFAULT);

  setupInputControls();
  makeEditorTabs(scene);

  requestAnimationFrame(scene.render);
}

main();
