/* ============================================================
   specs.js : technical data used by the PC Builder + Smart Advisor
   Key = product id from product.js.

   IMPORTANT: check these against the REAL products you sell.
   (For example, which RAM generation a motherboard really uses.)
   perf = relative gaming performance score (CPU: 7800X3D = 100,
          GPU: RTX 4090 = 100). Used only for estimates.
   ============================================================ */
window.productSpecs = {
  /* ---- CPUs ---- */
  11: { socket: "AM5",     perf: 100, cooler: "air" },       // Ryzen 7 7800X3D
  12: { socket: "LGA1700", perf: 88,  cooler: "aio" },       // Core i7-14700K
  34: { socket: "LGA1700", perf: 94,  cooler: "aio" },       // Core i9-14900KS
  41: { socket: "AM4",     perf: 58,  cooler: "included" },  // Ryzen 5 5600
  42: { socket: "AM5",     perf: 74,  cooler: "included" },  // Ryzen 5 7600
  43: { socket: "LGA1700", perf: 66,  cooler: "included" },  // Core i5-14400F

  /* ---- Graphics cards ---- */
  48: { perf: 31,  lengthMM: 204, powerConnectors: ["8-pin"],  recommendedPSUW: 550 }, // RX 7600
  9:  { perf: 34,  lengthMM: 240, powerConnectors: ["8-pin"],  recommendedPSUW: 550 }, // RTX 4060
  49: { perf: 59,  lengthMM: 267, powerConnectors: ["8-pin"],  recommendedPSUW: 700 }, // RX 7800 XT
  10: { perf: 62,  lengthMM: 285, powerConnectors: ["8-pin"],  recommendedPSUW: 650 }, // RTX 4070 Super
  50: { perf: 78,  lengthMM: 304, powerConnectors: ["16-pin"], recommendedPSUW: 750 }, // RTX 4080 Super
  33: { perf: 80,  lengthMM: 287, powerConnectors: ["8-pin"],  recommendedPSUW: 800 }, // RX 7900 XTX
  51: { perf: 100, lengthMM: 304, powerConnectors: ["16-pin"], recommendedPSUW: 850 }, // RTX 4090

  /* ---- Motherboards ---- */
  44: { socket: "AM4",     ramType: "DDR4", formFactor: "ATX", maxRAMGB: 128, storageInterfaces: ["NVMe", "SATA"] }, // MSI B550-A PRO
  45: { socket: "AM5",     ramType: "DDR5", formFactor: "ATX", maxRAMGB: 192, storageInterfaces: ["NVMe", "SATA"] }, // MSI MAG B650 Tomahawk WiFi
  46: { socket: "LGA1700", ramType: "DDR4", formFactor: "ATX", maxRAMGB: 128, storageInterfaces: ["NVMe", "SATA"] }, // MSI PRO B760-P DDR4
  17: { socket: "LGA1700", ramType: "DDR5", formFactor: "ATX", maxRAMGB: 192, storageInterfaces: ["NVMe", "SATA"] }, // Gigabyte Z790 (assumed DDR5)

  /* ---- RAM ---- */
  16: { ramType: "DDR4", capacityGB: 16 },  // Kingston Fury 16GB (assumed DDR4)
  47: { ramType: "DDR5", capacityGB: 16 },  // Kingston Fury Beast 16GB DDR5
  15: { ramType: "DDR5", capacityGB: 32 },  // Corsair Vengeance 32GB (assumed DDR5)

  /* ---- SSDs ---- */
  58: { interface: "NVMe", capacityGB: 500 },
  57: { interface: "NVMe", capacityGB: 1000 },
  19: { interface: "NVMe", capacityGB: 2000 },
  40: { interface: "USB",  capacityGB: 4000, external: true },  // external drive: not used in builds

  /* ---- Power supplies ---- */
  52: { wattageW: 650,  connectors: ["8-pin"] },
  53: { wattageW: 750,  connectors: ["8-pin", "16-pin"] },
  20: { wattageW: 850,  connectors: ["8-pin", "16-pin"] },
  54: { wattageW: 1000, connectors: ["8-pin", "16-pin"] },

  /* ---- Cases ---- */
  56: { supportedFormFactors: ["ATX", "Micro-ATX", "Mini-ITX"], maxGPULengthMM: 370 },            // Deepcool CC560
  55: { supportedFormFactors: ["ATX", "Micro-ATX", "Mini-ITX"], maxGPULengthMM: 365 },            // NZXT H5 Flow
  21: { supportedFormFactors: ["ATX", "Micro-ATX", "Mini-ITX", "E-ATX"], maxGPULengthMM: 420 },   // Lian Li O11 Dynamic

  /* ---- Coolers ---- */
  59: { type: "air", sockets: ["AM4", "AM5", "LGA1700"] },   // DeepCool AK400
  18: { type: "aio", sockets: ["AM4", "AM5", "LGA1700"] }    // NZXT Kraken
};

/* ============================================================
   Games for the Smart Advisor.
   gpu = GPU score needed for ~60 FPS at 1080p High (4090 = 100)
   cpu = CPU score needed (7800X3D = 100)
   Add your own games the same way.
   ============================================================ */
window.gameProfiles = [
  { id: "aaa",       name: "Latest AAA games (general)", gpu: 42, cpu: 62, ramGB: 16 },
  { id: "cyberpunk", name: "Cyberpunk 2077",             gpu: 28, cpu: 55, ramGB: 16 },
  { id: "wukong",    name: "Black Myth: Wukong",         gpu: 45, cpu: 55, ramGB: 16 },
  { id: "starfield", name: "Starfield",                  gpu: 33, cpu: 65, ramGB: 16 },
  { id: "hogwarts",  name: "Hogwarts Legacy",            gpu: 30, cpu: 55, ramGB: 16 },
  { id: "warzone",   name: "Call of Duty: Warzone",      gpu: 30, cpu: 55, ramGB: 16 },
  { id: "bg3",       name: "Baldur's Gate 3",            gpu: 22, cpu: 55, ramGB: 16 },
  { id: "eldenring", name: "Elden Ring",                 gpu: 20, cpu: 45, ramGB: 16 },
  { id: "fortnite",  name: "Fortnite",                   gpu: 20, cpu: 50, ramGB: 16 },
  { id: "apex",      name: "Apex Legends",               gpu: 22, cpu: 50, ramGB: 16 },
  { id: "cs2",       name: "Counter-Strike 2",           gpu: 18, cpu: 60, ramGB: 16 },
  { id: "valorant",  name: "Valorant",                   gpu: 8,  cpu: 45, ramGB: 16 },
  { id: "gta5",      name: "GTA V",                      gpu: 12, cpu: 45, ramGB: 16 },
  { id: "minecraft", name: "Minecraft",                  gpu: 15, cpu: 40, ramGB: 16 }
];
