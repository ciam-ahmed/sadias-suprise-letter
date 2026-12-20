/* ===== ALL SETTINGS LIVE HERE ===== */
const CONFIG = {
  handwritingFont: "MyBengaliFont",
  handwritingFontFile: "./assets/fonts/kohinoorbangla-regular.otf",

  paperTexture: null,      // e.g. "./assets/textures/paper.jpg"; null = procedural paper
  music: null,             // e.g. "./assets/audio/music.mp3"; null = generated piano + strings
  penSound: null,          // null = synthesized fountain-pen scratch
  pageTurnSound: null,     // null = synthesized page turn

  writingSpeed: 1,         // 1 = normal, 1.5 = faster, 0.7 = slower
  msPerChar: 85,           // base handwriting pace
  cameraZoom: 2.1,         // max zoom on the current word
  cameraSmoothing: 2.4,    // higher = snappier camera
  pageTurnMs: 2200,        // page-turn duration

  volume: { music: 0.55, pen: 0.7, paper: 0.8, ambient: 0.35 }
};
