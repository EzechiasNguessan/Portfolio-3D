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
  renderer.setClearColor(0x06101c, 1);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050505);
  scene.fog = new THREE.FogExp2(0x050505, 0.012);
  var camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 2.7, 13);

  var materials = {
    white: new THREE.MeshBasicMaterial({ color: 0xe9e9e9 }),
    aqua: new THREE.MeshBasicMaterial({ color: AQUA }),
    orange: new THREE.MeshBasicMaterial({ color: ORANGE }),
    muted: new THREE.MeshBasicMaterial({ color: 0x555555 })
  };
  var spacing = 15;
  var pickables = [];

  function makeBox(parent, dimensions, position, material) {
    var mesh = new THREE.Mesh(
      new THREE.BoxGeometry(dimensions[0], dimensions[1], dimensions[2]),
      material
    );
    mesh.position.set(position[0], position[1], position[2]);
    parent.add(mesh);
    return mesh;
  }

  function makePixelMark(parent, index) {
    var mark = new THREE.Group();
    var glyphs = [
      ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
      ["10001", "11001", "11001", "10101", "10101", "10011", "10001"]
    ];
    var cell = 0.17;
    glyphs.forEach(function (glyph, glyphIndex) {
      glyph.forEach(function (row, rowIndex) {
        for (var column = 0; column < row.length; column++) {
          if (row.charAt(column) !== "1") continue;
          var color = (rowIndex + column + glyphIndex + index) % 11 === 0
            ? (index % 2 ? materials.orange : materials.aqua)
            : materials.white;
          var pixel = makeBox(
            mark,
            [cell, cell, cell],
            [glyphIndex * 1.08 + column * cell, -rowIndex * cell, 0],
            color
          );
          pixel.userData.station = index;
          pixel.userData.baseScale = 1;
          pixel.userData.detail = "Monogram 3D — Ezechias N’Guessan";
          pickables.push(pixel);
        }
      });
    });
    mark.position.set(1, 4.35, -1.7);
    mark.scale.setScalar(0.78);
    parent.add(mark);
    return mark;
  }

  function createStation(index) {
    var group = new THREE.Group();
    group.position.x = index * spacing;
    scene.add(group);

    makeBox(group, [7, 0.018, 0.025], [1, 2.65, -2.1], materials.muted);
    makeBox(group, [1.4, 0.025, 0.035], [-1.8, 2.65, -2.1], index % 2 ? materials.orange : materials.aqua);
    var productGroup = makePixelMark(group, index);
    return { group: group, productGroup: productGroup };
  }

  var sceneObjects = sections.map(function (_, index) { return createStation(index); });
  var particleCount = 300;
  var particlePositions = new Float32Array(particleCount * 3);
  for (var particleIndex = 0; particleIndex < particleCount; particleIndex++) {
    var particleStation = Math.floor(particleIndex / 50);
    particlePositions[particleIndex * 3] = particleStation * spacing + Math.random() * 13 - 6.5;
    particlePositions[particleIndex * 3 + 1] = 0.3 + Math.random() * 6.4;
    particlePositions[particleIndex * 3 + 2] = -4 + Math.random() * 7;
  }
  var particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
  scene.add(new THREE.Points(particleGeometry, new THREE.PointsMaterial({
    color: 0xd5d5d5,
    size: 0.018,
    transparent: true,
    opacity: 0.28,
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
      var group = sceneObjects[drag.station].productGroup;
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
        rotationX: sceneObjects[activeStation].productGroup.rotation.x,
        rotationY: sceneObjects[activeStation].productGroup.rotation.y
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
    var targetProgress = stationProgress();
    currentStation += (targetProgress - currentStation) * Math.min(1, delta * (reduceMotion ? 30 : 2.5));
    activeStation = Math.max(0, Math.min(sceneObjects.length - 1, Math.round(targetProgress)));

    var lowerIndex = Math.min(sceneObjects.length - 2, Math.floor(currentStation));
    var blend = Math.max(0, Math.min(1, currentStation - lowerIndex));
    var worldX = (lowerIndex + blend) * spacing;
    var mobile = camera.aspect < 0.8;
    var lookOffset = mobile ? 2.2 : 2;
    cameraGoal.set(worldX, mobile ? 3.35 : 3.15, mobile ? 16.8 : 13.4);
    cameraTarget.set(worldX + lookOffset + pointerX * 0.28, 2.45 - pointerY * 0.2, 0);
    var ease = Math.min(1, delta * (reduceMotion ? 30 : 3.2));
    camera.position.lerp(cameraGoal, ease);
    camera.lookAt(cameraTarget);

    sceneObjects.forEach(function (item, index) {
      if (!drag || drag.station !== index) {
        item.productGroup.rotation.y += (pointerX * 0.16 - item.productGroup.rotation.y) * 0.025;
        item.productGroup.rotation.x += (pointerY * 0.06 - item.productGroup.rotation.x) * 0.025;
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
      for (var i = 0; i < particleCount; i += 4) {
        var yIndex = i * 3 + 1;
        positions.array[yIndex] += delta * 0.08;
        if (positions.array[yIndex] > 6.5) positions.array[yIndex] = 2.2;
      }
      positions.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }

  animate();
})();
