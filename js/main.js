(function () {
  "use strict";

  var canvas = document.getElementById("scene");
  var progress = document.getElementById("progress");
  var hint = document.getElementById("sceneHint");
  var toast = document.getElementById("toast");
  var sections = Array.prototype.slice.call(document.querySelectorAll(".page"));
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav-link"));
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var toastTimer;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 3200);
  }

  function downloadCv() {
    if (typeof window.CV_B64 !== "string" || !window.CV_B64.length) {
      showToast("Le CV PDF n’est pas disponible pour le moment.");
      return;
    }

    var binary = window.atob(window.CV_B64);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    var url = window.URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    var link = document.createElement("a");
    link.href = url;
    link.download = "CV_Ezechias_Nguessan.pdf";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { window.URL.revokeObjectURL(url); }, 1000);
  }

  document.querySelectorAll(".cv-button").forEach(function (button) {
    button.addEventListener("click", downloadCv);
  });

  var navObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      navLinks.forEach(function (link) {
        link.classList.toggle("is-active", link.getAttribute("href") === "#" + entry.target.id);
      });
    });
  }, { threshold: 0.35 });
  sections.forEach(function (section) { navObserver.observe(section); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureSections);

  var sectionOffsets = [];
  function measureSections() {
    sectionOffsets = sections.map(function (section) {
      return section.getBoundingClientRect().top + window.scrollY;
    });
  }
  function updateProgress() {
    var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (maxScroll > 0 ? window.scrollY / maxScroll * 100 : 0) + "%";
  }
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", function () {
    measureSections();
    updateProgress();
  });
  measureSections();
  updateProgress();

  if (!window.THREE) {
    canvas.classList.add("scene-unavailable");
    hint.textContent = "La scène 3D nécessite une connexion Internet";
    console.error("Three.js n’a pas pu être chargé. Vérifiez la connexion Internet.");
    return;
  }

  var THREE = window.THREE;
  var AQUA = 0x72e4ce;
  var ORANGE = 0xff9b61;
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: false, antialias: true, powerPreference: "high-performance" });
  } catch (error) {
    canvas.classList.add("scene-unavailable");
    hint.textContent = "La scène 3D n’est pas disponible sur cet appareil";
    console.error("Impossible d’initialiser le rendu WebGL.", error);
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearColor(0x090b0d, 1);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  var scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x090b0d, 0.018);
  var camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 3.1, 13);

  scene.add(new THREE.AmbientLight(0xc9d2c2, 1.05));
  var keyLight = new THREE.PointLight(AQUA, 78, 28, 2);
  keyLight.position.set(2, 6, 5);
  scene.add(keyLight);
  var fillLight = new THREE.PointLight(ORANGE, 42, 30, 2);
  fillLight.position.set(-5, 1, -2);
  scene.add(fillLight);

  var materials = {
    aqua: new THREE.MeshStandardMaterial({ color: AQUA, emissive: 0x187567, emissiveIntensity: 0.78, metalness: 0.16, roughness: 0.3 }),
    orange: new THREE.MeshStandardMaterial({ color: ORANGE, emissive: 0x8f3510, emissiveIntensity: 0.52, metalness: 0.14, roughness: 0.3 }),
    pearl: new THREE.MeshStandardMaterial({ color: 0xdce5d2, emissive: 0x28321e, emissiveIntensity: 0.28, metalness: 0.4, roughness: 0.28 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x1b2420, metalness: 0.75, roughness: 0.28 }),
    wire: new THREE.MeshBasicMaterial({ color: AQUA, wireframe: true, transparent: true, opacity: 0.64 }),
    glow: new THREE.MeshBasicMaterial({ color: AQUA, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })
  };
  var spacing = 15;
  var stations = [];
  var pickables = [];
  var labels = [
    ["CRÉATION", "3D & jeu", "Blender · Unity"],
    ["PROFIL", "Idées en mouvement", "Abidjan · Côte d’Ivoire"],
    ["PARCOURS", "Apprendre en faisant", "ESATIC · 2022—2025"],
    ["EXPERTISE", "Du concept au produit", "3D · Design · Code"],
    ["PROJETS", "Des solutions utiles", "Data · Web · Jeu"],
    ["CONTACT", "À bientôt ?", "Échangeons ensemble"]
  ];
  var creationModels = [
    "modeles/laptop.fbx",
    "modeles/Table.fbx",
    "modeles/new-table.fbx",
    "modeles/laptop.fbx",
    "modeles/Table.fbx",
    "modeles/new-table.fbx"
  ];

  function makeLabel(title, subtitle, detail, position, group, index) {
    var textureCanvas = document.createElement("canvas");
    textureCanvas.width = 512;
    textureCanvas.height = 256;
    var context = textureCanvas.getContext("2d");
    context.fillStyle = "rgba(14, 19, 17, .88)";
    context.fillRect(0, 0, 512, 256);
    context.strokeStyle = "rgba(255, 155, 97, .58)";
    context.lineWidth = 3;
    context.strokeRect(2, 2, 508, 252);
    context.fillStyle = "#72e4ce";
    context.font = "500 22px monospace";
    context.fillText(title, 30, 52);
    context.fillStyle = "#f0f1eb";
    context.font = "600 38px sans-serif";
    context.fillText(subtitle, 30, 119);
    context.fillStyle = "#9a9f99";
    context.font = "24px monospace";
    context.fillText(detail, 30, 184);

    var texture = new THREE.CanvasTexture(textureCanvas);
    texture.encoding = THREE.sRGBEncoding;
    var card = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 1.3),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide })
    );
    card.position.copy(position);
    card.userData.station = index;
    card.userData.baseScale = 1;
    card.userData.detail = subtitle + " — " + detail;
    group.add(card);
    pickables.push(card);
    return card;
  }

  function createStation(index) {
    var group = new THREE.Group();
    group.position.x = index * spacing;
    group.userData.baseRotation = 0;
    scene.add(group);
    stations.push(group);

    var stage = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.45, 0.25, 8), materials.dark);
    stage.position.set(3.2, 0.15, 0);
    group.add(stage);

    var stageRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.12, 0.025, 8, 8),
      new THREE.MeshBasicMaterial({ color: index % 2 ? ORANGE : AQUA })
    );
    stageRing.rotation.x = Math.PI / 2;
    stageRing.position.set(3.2, 0.29, 0);
    group.add(stageRing);

    var fallbackShape = new THREE.IcosahedronGeometry(1.05, 1);
    var artifactMaterial = index % 3 === 1 ? materials.orange : (index % 2 ? materials.pearl : materials.aqua);
    var artifact = new THREE.Mesh(fallbackShape, artifactMaterial);
    artifact.position.set(3.2, 2.55, 0);
    artifact.scale.setScalar(1.16);
    artifact.userData.station = index;
    artifact.userData.baseScale = 1.16;
    artifact.userData.detail = labels[index][1] + " — faites défiler pour continuer";
    group.add(artifact);
    pickables.push(artifact);

    if (window.FBXLoader) {
      var fbxLoader = new THREE.FBXLoader();
      fbxLoader.load(creationModels[index], function (model) {
        var box = new THREE.Box3().setFromObject(model);
        var size = box.getSize(new THREE.Vector3());
        var center = box.getCenter(new THREE.Vector3());
        var largestSide = Math.max(size.x, size.y, size.z);
        if (!largestSide) return;

        model.position.sub(center);
        model.position.y += size.y * 0.5;
        model.scale.setScalar(2.45 / largestSide);
        model.position.x += 3.2;
        model.position.y += 2.55 - size.y * 0.5;
        model.position.z += 0;
        model.rotation.y = index % 2 ? -0.42 : 0.28;
        model.traverse(function (child) {
          if (!child.isMesh) return;
          child.castShadow = true;
          child.receiveShadow = true;
          child.userData.station = index;
          child.userData.baseScale = 1;
          child.userData.detail = labels[index][1] + " — création 3D";
          pickables.push(child);
        });
        group.add(model);
        group.remove(artifact);
        var fallbackIndex = pickables.indexOf(artifact);
        if (fallbackIndex !== -1) pickables.splice(fallbackIndex, 1);
      }, undefined, function (error) {
        console.error("Impossible de charger le modèle 3D :", creationModels[index], error);
      });
    }

    var orbit = new THREE.Mesh(
      new THREE.TorusGeometry(1.72, 0.016, 8, 120),
      new THREE.MeshBasicMaterial({ color: index % 2 ? ORANGE : AQUA, transparent: true, opacity: 0.7 })
    );
    orbit.position.copy(artifact.position);
    orbit.rotation.set(0.6 + index * 0.12, 0.2, 0.72);
    group.add(orbit);

    var orbitSecond = new THREE.Mesh(
      new THREE.TorusGeometry(2.05, 0.008, 6, 120),
      new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.48 })
    );
    orbitSecond.position.copy(artifact.position);
    orbitSecond.rotation.set(1.4, 0.3 + index * 0.18, 0.15);
    group.add(orbitSecond);

    var satellite = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), index % 2 ? materials.orange : materials.aqua);
    satellite.position.set(4.92, 2.65, 0);
    satellite.userData.station = index;
    satellite.userData.baseScale = 1;
    satellite.userData.detail = labels[index][1];
    group.add(satellite);
    pickables.push(satellite);

    var card = makeLabel(labels[index][0], labels[index][1], labels[index][2], new THREE.Vector3(5.5, 3.7, -0.5), group, index);
    card.rotation.y = -0.22;

    var glow = new THREE.Mesh(
      new THREE.CircleGeometry(2.3, 64),
      new THREE.MeshBasicMaterial({ color: AQUA, transparent: true, opacity: 0.055, side: THREE.DoubleSide, depthWrite: false })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(3.2, 0.29, 0);
    group.add(glow);

    if (index === 0) {
      makeLabel("EZECHIAS N’GUESSAN", "CV interactif 3D", "CRÉATION · DESIGN · CODE", new THREE.Vector3(3.2, 5.2, -0.65), group, index);
    }
    return { group: group, artifact: artifact, orbit: orbit, satellite: satellite };
  }

  var sceneObjects = labels.map(function (_, index) { return createStation(index); });

  var particleCount = 850;
  var particlePositions = new Float32Array(particleCount * 3);
  for (var particleIndex = 0; particleIndex < particleCount; particleIndex++) {
    particlePositions[particleIndex * 3] = Math.random() * spacing * 6;
    particlePositions[particleIndex * 3 + 1] = Math.random() * 9;
    particlePositions[particleIndex * 3 + 2] = (Math.random() - 0.5) * 22;
  }
  var particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
  scene.add(new THREE.Points(particleGeometry, new THREE.PointsMaterial({
    color: 0xb7d38a,
    size: 0.018,
    transparent: true,
    opacity: 0.18,
    sizeAttenuation: true,
    depthWrite: false
  })));

  var raycaster = new THREE.Raycaster();
  var pointer = new THREE.Vector2();
  var pointerX = 0;
  var pointerY = 0;
  var currentStation = 0;
  var activeStation = 0;
  var hovered = null;
  var drag = null;
  var press = null;
  var clock = new THREE.Clock();
  var elapsed = 0;
  var cameraTarget = new THREE.Vector3(1.25, 2.6, 0);
  var cameraGoal = new THREE.Vector3(0, 3.2, 13);

  function stationProgress() {
    var y = window.scrollY;
    if (!sectionOffsets.length) return 0;
    for (var i = 0; i < sectionOffsets.length - 1; i++) {
      var start = sectionOffsets[i];
      var end = sectionOffsets[i + 1];
      if (y <= end) {
        var amount = end > start ? (y - start) / (end - start) : 0;
        return i + Math.max(0, Math.min(1, amount));
      }
    }
    return sectionOffsets.length - 1;
  }

  function resize() {
    var width = window.innerWidth;
    var height = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = width < 600 ? 52 : 42;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();

  function setPointer(event) {
    var bounds = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      -((event.clientY - bounds.top) / bounds.height) * 2 + 1
    );
    pointerX = event.clientX / window.innerWidth * 2 - 1;
    pointerY = event.clientY / window.innerHeight * 2 - 1;
  }

  canvas.addEventListener("pointermove", function (event) {
    setPointer(event);
    if (drag) {
      var group = stations[drag.station];
      group.rotation.y = drag.rotationY + (event.clientX - drag.x) * 0.006;
      group.rotation.x = Math.max(-0.2, Math.min(0.2, drag.rotationX + (event.clientY - drag.y) * 0.003));
    }
  });
  canvas.addEventListener("pointerdown", function (event) {
    if (event.pointerType !== "touch" && event.button !== 0) return;
    press = { x: event.clientX, y: event.clientY };
    if (event.pointerType !== "touch") {
      drag = {
        x: event.clientX,
        y: event.clientY,
        station: activeStation,
        rotationX: stations[activeStation].rotation.x,
        rotationY: stations[activeStation].rotation.y
      };
      canvas.setPointerCapture(event.pointerId);
    }
  });
  canvas.addEventListener("pointerup", function (event) {
    if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) < 7) {
      setPointer(event);
      raycaster.setFromCamera(pointer, camera);
      var hit = raycaster.intersectObjects(pickables, false)[0];
      if (hit && hit.object.userData.station === activeStation) {
        showToast(hit.object.userData.detail);
        if (hit.object.userData.station === 0) document.getElementById("competences").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
      }
    }
    press = null;
    drag = null;
  });
  canvas.addEventListener("pointercancel", function () { drag = null; press = null; });
  canvas.addEventListener("pointerleave", function () {
    hovered = null;
    canvas.style.cursor = "grab";
  });

  function animate() {
    window.requestAnimationFrame(animate);
    var delta = Math.min(clock.getDelta(), 0.05);
    elapsed += delta;
    var targetProgress = stationProgress();
    currentStation += (targetProgress - currentStation) * Math.min(1, delta * (reduceMotion ? 30 : 2.5));
    activeStation = Math.max(0, Math.min(sceneObjects.length - 1, Math.round(targetProgress)));

    var lowerIndex = Math.min(sceneObjects.length - 2, Math.floor(currentStation));
    var blend = Math.max(0, Math.min(1, currentStation - lowerIndex));
    var worldX = (lowerIndex + blend) * spacing;
    var mobile = camera.aspect < 0.8;
    var lookOffset = mobile ? 1.3 : 1.1;
    cameraGoal.set(worldX, mobile ? 3.35 : 3.15, mobile ? 16.8 : 13.4);
    cameraTarget.set(worldX + lookOffset + pointerX * 0.28, 2.45 - pointerY * 0.2, 0);
    var ease = Math.min(1, delta * (reduceMotion ? 30 : 3.2));
    camera.position.lerp(cameraGoal, ease);
    camera.lookAt(cameraTarget);

    sceneObjects.forEach(function (item, index) {
      var proximity = Math.max(0, 1 - Math.abs(currentStation - index) * 0.85);
      item.artifact.rotation.x += delta * (reduceMotion ? 0 : 0.12 + proximity * 0.08);
      item.artifact.rotation.y += delta * (reduceMotion ? 0 : 0.2 + proximity * 0.22);
      item.orbit.rotation.y += delta * (reduceMotion ? 0 : 0.16 + proximity * 0.2);
      item.satellite.position.y = 2.62 + (reduceMotion ? 0 : Math.sin(elapsed * 1.3 + index) * 0.22);
      if (!drag || drag.station !== index) {
        item.group.rotation.y += (pointerX * 0.045 - item.group.rotation.y) * 0.025;
        item.group.rotation.x += (pointerY * 0.02 - item.group.rotation.x) * 0.025;
      }
    });

    raycaster.setFromCamera(pointer, camera);
    var hits = raycaster.intersectObjects(pickables, false);
    var candidate = hits.length && hits[0].object.userData.station === activeStation ? hits[0].object : null;
    if (candidate !== hovered) {
      if (hovered) hovered.scale.setScalar(hovered.userData.baseScale);
      hovered = candidate;
      if (hovered) {
        canvas.style.cursor = "pointer";
        hint.textContent = "Cliquer pour explorer · glisser pour orienter";
      } else {
        canvas.style.cursor = drag ? "grabbing" : "grab";
        hint.textContent = "Déplacez la souris pour explorer";
      }
    }
    if (hovered) hovered.scale.setScalar(hovered.userData.baseScale * 1.07);

    var positions = particleGeometry.attributes.position;
    if (!reduceMotion) {
      for (var i = 1; i < particleCount; i += 5) {
        positions.array[i] += delta * 0.06;
        if (positions.array[i] > 9) positions.array[i] = 0;
      }
      positions.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }

  animate();
})();
