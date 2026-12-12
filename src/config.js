/* =====================================================================
   CONFIG — edit everything here (colours, text, links, rotator words)
   ===================================================================== */

export const COLORS = {
  bg:   0x0a0a0a,
  neon: 0xf1c40f,   // "neon yellow"
  rec:  0xf44336,   // "REC red"
  ink:  0xe9e9e9,
};

export const SITE = {
  name: 'AYUSHMAN SINGH',
  // hero subtitle rotator
  roles: ['VIDEO EDITOR', 'MOTION DESIGNER', 'GRAPHIC DESIGNER', 'WEB DEV (LEARNING)'],
  // counters in About (placeholders — change freely)
  counters: { videos: 450, clients: 64, years: 6 },
  // your photo used inside the 3D monitor (reused from the repo root)
  photo: './your-image.png',
  // social links (placeholders)
  socials: {
    instagram: 'https://instagram.com/your-handle',
    youtube:   'https://youtube.com/@your-handle',
    linkedin:  'https://linkedin.com/in/your-handle',
    email:     'hello@example.com',
  },
  // contact form endpoint (your Formspree)
  formspree: 'https://formspree.io/f/xpwdrbrv',
};

/* Motion Lab loop definitions.
   type: which canvas loop to run. Replace `video: './videos/xxx.mp4'`
   on a slot later to swap the live loop for a real render. */
export const LAB_ITEMS = [
  { id: 'lab1', title: 'KINETIC TYPE',   type: 'typography',   fps: '25', video: null },
  { id: 'lab2', title: 'LOGO REVEAL',    type: 'logo',         fps: '30', video: null },
  { id: 'lab3', title: 'SHAPE MORPH',    type: 'morph',        fps: '30', video: null },
  { id: 'lab4', title: 'GLITCH PACK',    type: 'glitch',       fps: '24', video: null },
  { id: 'lab5', title: 'CAMERA FLY',     type: 'flythrough',   fps: '30', video: null },
  { id: 'lab6', title: 'AUDIO VIZ',      type: 'audio',        fps: '60', video: null },
];
