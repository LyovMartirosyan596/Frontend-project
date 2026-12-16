// compability.js : checks whether PC parts work together.
// Each issue has: level ("error" | "unknown"), code, params, message (English), products (names).
"use strict";

function normalize(value) {
  return String(value ?? "").trim().toLowerCase();
}

function getSpec(product, key) {
  return product?.specs?.[key] ?? null;
}

function addIssue(issues, level, code, params, message, products = []) {
  issues.push({ level, code, params, message, products });
}

function checkCompatibility(parts = []) {
  const issues = [];
  const selected = {};

  for (const part of parts) {
    if (!part?.category) continue;
    selected[part.category] = part;
  }

  const cpu = selected.CPU;
  const motherboard = selected.MB;
  const ram = selected.RAM;
  const gpu = selected.GPU;
  const psu = selected.PSU;
  const pcCase = selected.CASE;
  const ssd = selected.SSD;

  // CPU <-> motherboard socket
  if (cpu && motherboard) {
    const cpuSocket = getSpec(cpu, "socket");
    const boardSocket = getSpec(motherboard, "socket");
    if (!cpuSocket || !boardSocket) {
      addIssue(issues, "unknown", "unknown", { a: cpu.name, b: motherboard.name },
        "CPU and motherboard socket compatibility cannot be verified.", [cpu.name, motherboard.name]);
    } else if (normalize(cpuSocket) !== normalize(boardSocket)) {
      addIssue(issues, "error", "socket", { a: cpuSocket, b: boardSocket },
        `CPU socket ${cpuSocket} does not match motherboard socket ${boardSocket}.`, [cpu.name, motherboard.name]);
    }
  }

  // Motherboard <-> RAM
  if (motherboard && ram) {
    const boardRam = getSpec(motherboard, "ramType");
    const ramType = getSpec(ram, "ramType");
    if (!boardRam || !ramType) {
      addIssue(issues, "unknown", "unknown", { a: motherboard.name, b: ram.name },
        "RAM generation compatibility cannot be verified.", [motherboard.name, ram.name]);
    } else if (normalize(boardRam) !== normalize(ramType)) {
      addIssue(issues, "error", "ramtype", { a: boardRam, b: ramType },
        `Motherboard supports ${boardRam}, but selected RAM is ${ramType}.`, [motherboard.name, ram.name]);
    }

    const maxCapacity = Number(getSpec(motherboard, "maxRAMGB"));
    const ramCapacity = Number(getSpec(ram, "capacityGB"));
    if (!maxCapacity || !ramCapacity) {
      addIssue(issues, "unknown", "unknown", { a: motherboard.name, b: ram.name },
        "Maximum supported RAM capacity cannot be verified.", [motherboard.name, ram.name]);
    } else if (ramCapacity > maxCapacity) {
      addIssue(issues, "error", "ramcap", { a: ramCapacity, b: maxCapacity },
        `RAM capacity ${ramCapacity}GB exceeds motherboard limit of ${maxCapacity}GB.`, [motherboard.name, ram.name]);
    }
  }

  // Motherboard <-> case form factor
  if (motherboard && pcCase) {
    const boardForm = getSpec(motherboard, "formFactor");
    const supportedForms = getSpec(pcCase, "supportedFormFactors");
    if (!boardForm || !Array.isArray(supportedForms)) {
      addIssue(issues, "unknown", "unknown", { a: motherboard.name, b: pcCase.name },
        "Motherboard and case form factor compatibility cannot be verified.", [motherboard.name, pcCase.name]);
    } else if (!supportedForms.some(form => normalize(form) === normalize(boardForm))) {
      addIssue(issues, "error", "form", { a: boardForm },
        `Case does not support ${boardForm} motherboards.`, [motherboard.name, pcCase.name]);
    }
  }

  // GPU <-> case clearance
  if (gpu && pcCase) {
    const gpuLength = Number(getSpec(gpu, "lengthMM"));
    const maxLength = Number(getSpec(pcCase, "maxGPULengthMM"));
    if (!gpuLength || !maxLength) {
      addIssue(issues, "unknown", "unknown", { a: gpu.name, b: pcCase.name },
        "GPU physical clearance cannot be verified.", [gpu.name, pcCase.name]);
    } else if (gpuLength > maxLength) {
      addIssue(issues, "error", "gpulen", { a: gpuLength, b: maxLength },
        `GPU length (${gpuLength}mm) exceeds case clearance (${maxLength}mm).`, [gpu.name, pcCase.name]);
    }
  }

  // GPU <-> PSU wattage
  if (gpu && psu) {
    const recommendedWattage = Number(getSpec(gpu, "recommendedPSUW"));
    const psuWattage = Number(getSpec(psu, "wattageW"));
    if (!recommendedWattage || !psuWattage) {
      addIssue(issues, "unknown", "unknown", { a: gpu.name, b: psu.name },
        "GPU and PSU power requirements cannot be verified.", [gpu.name, psu.name]);
    } else if (psuWattage < recommendedWattage) {
      addIssue(issues, "error", "psuw", { a: psuWattage, b: recommendedWattage },
        `PSU provides ${psuWattage}W, but GPU recommends at least ${recommendedWattage}W.`, [gpu.name, psu.name]);
    }
  }

  // GPU <-> PSU connectors
  if (gpu && psu) {
    const required = getSpec(gpu, "powerConnectors");
    const available = getSpec(psu, "connectors");
    if (!Array.isArray(required) || !Array.isArray(available)) {
      addIssue(issues, "unknown", "unknown", { a: gpu.name, b: psu.name },
        "GPU power connector compatibility cannot be verified.", [gpu.name, psu.name]);
    } else {
      for (const connector of required) {
        if (!available.includes(connector)) {
          addIssue(issues, "error", "psuconn", { a: connector },
            `PSU may not provide the required ${connector} connector.`, [gpu.name, psu.name]);
        }
      }
    }
  }

  // SSD <-> motherboard interface
  if (ssd && motherboard) {
    const ssdInterface = getSpec(ssd, "interface");
    const supportedInterfaces = getSpec(motherboard, "storageInterfaces");
    if (!ssdInterface || !Array.isArray(supportedInterfaces)) {
      addIssue(issues, "unknown", "unknown", { a: ssd.name, b: motherboard.name },
        "SSD and motherboard storage compatibility cannot be verified.", [ssd.name, motherboard.name]);
    } else if (!supportedInterfaces.some(item => normalize(item) === normalize(ssdInterface))) {
      addIssue(issues, "error", "ssd", { a: ssdInterface },
        `Motherboard does not list support for ${ssdInterface}.`, [ssd.name, motherboard.name]);
    }
  }

  const cooler = selected.COOLER;
  if (cpu && cooler) {
    const need = getSpec(cpu, "cooler"), type = getSpec(cooler, "type"), cpuSocket = getSpec(cpu, "socket"), supportedSockets = getSpec(cooler, "sockets");
    if (!need || !type) addIssue(issues,"unknown","unknown",{a:cpu.name,b:cooler.name},"Cooling data missing.",[cpu.name,cooler.name]);
    else if (need === "aio" && type !== "aio") addIssue(issues,"error","cooler",{},"Selected CPU requires liquid cooling in this catalog model.",[cpu.name,cooler.name]);
    if (!cpuSocket || !Array.isArray(supportedSockets)) addIssue(issues,"unknown","coolersocket",{a:cpu.name,b:cooler.name},"CPU socket and cooler mounting support cannot be verified.",[cpu.name,cooler.name]);
    else if (!supportedSockets.some(socket => normalize(socket) === normalize(cpuSocket))) addIssue(issues,"error","coolersocket",{a:cpuSocket},`Cooler does not support the ${cpuSocket} CPU socket.`,[cpu.name,cooler.name]);
  }
  const errors = issues.filter(issue => issue.level === "error");
  const unknowns = issues.filter(issue => issue.level === "unknown");

  return {
    compatible: errors.length === 0 && unknowns.length === 0,
    status: errors.length ? "incompatible" : unknowns.length ? "unverified" : "compatible",
    errors,
    unknowns,
    issues
  };
}

function validateBuild(parts = []) {
  const categories = new Set(parts.map(p=>p.category));
  const missing = ["GPU","CPU","MB","RAM","SSD","PSU","CASE"].filter(c=>!categories.has(c));
  const cpu=parts.find(p=>p.category==="CPU");
  if (cpu && cpu.specs?.cooler!=="included" && !categories.has("COOLER")) missing.push("COOLER");
  const result=checkCompatibility(parts);
  return {...result, missing, complete:missing.length===0 && result.compatible};
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { checkCompatibility, validateBuild };
}

if (typeof window !== "undefined") {
  window.checkCompatibility = checkCompatibility;
  window.validateBuild = validateBuild;
}
