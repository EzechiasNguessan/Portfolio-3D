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
  scene.fog = new THREE.FogExp2(0x06101c, 0.015);
  var camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 3.1, 13);

  scene.add(new THREE.HemisphereLight(0x9ccfff, 0x101b2c, 1.3));
  scene.add(new THREE.AmbientLight(0xd8eaff, 0.42));
  var keyLight = new THREE.PointLight(AQUA, 130, 34, 2);
  keyLight.position.set(3, 7, 3);
  scene.add(keyLight);
  var fillLight = new THREE.PointLight(ORANGE, 82, 28, 2);
  fillLight.position.set(2, 3, -3);
  scene.add(fillLight);

  var materials = {
    wall: new THREE.MeshStandardMaterial({ color: 0x10233a, metalness: 0.68, roughness: 0.34 }),
    floor: new THREE.MeshStandardMaterial({ color: 0x17263b, metalness: 0.72, roughness: 0.22 }),
    counter: new THREE.MeshStandardMaterial({ color: 0x0b1626, metalness: 0.82, roughness: 0.24 }),
    aqua: new THREE.MeshBasicMaterial({ color: AQUA }),
    orange: new THREE.MeshBasicMaterial({ color: ORANGE }),
    glass: new THREE.MeshBasicMaterial({ color: 0x55aaff, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })
  };
  var spacing = 15;
  var pickables = [];
  var labels = [
    ["CRÉATION", "3D & jeu", "Blender · Unity"],
    ["PROFIL", "Idées en mouvement", "Abidjan · Côte d’Ivoire"],
    ["PARCOURS", "Apprendre en faisant", "ESATIC · 2022—2025"],
    ["EXPERTISE", "Du concept au produit", "3D · Design · Code"],
    ["PROJETS", "Des solutions utiles", "Data · Web · Jeu"],
    ["CONTACT", "À bientôt ?", "Échangeons ensemble"]
  ];
  function makeBox(parent, dimensions, position, material) {
    var mesh = new THREE.Mesh(
      new THREE.BoxGeometry(dimensions[0], dimensions[1], dimensions[2]),
      material
    );
    mesh.position.set(position[0], position[1], position[2]);
    parent.add(mesh);
    return mesh;
  }

  function makeLabel(title, subtitle, detail, position, group, index) {
    var textureCanvas = document.createElement("canvas");
    textureCanvas.width = 1024;
    textureCanvas.height = 640;
    var context = textureCanvas.getContext("2d");
    context.fillStyle = "rgba(8, 24, 42, .78)";
    context.fillRect(0, 0, 1024, 640);
    context.strokeStyle = "rgba(114, 228, 206, .72)";
    context.lineWidth = 4;
    context.strokeRect(12, 12, 1000, 616);
    context.strokeStyle = "rgba(255, 155, 97, .7)";
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(36, 36);
    context.lineTo(170, 36);
    context.stroke();
    context.fillStyle = "#ff9b61";
    context.font = "500 25px monospace";
    context.fillText(title + "     /     0" + (index + 1), 46, 91);
    context.fillStyle = "#f2f7ff";
    context.font = "600 59px sans-serif";
    context.fillText(subtitle, 46, 200);
    context.fillStyle = "#a9c5df";
    context.font = "30px monospace";
    context.fillText(detail, 46, 265);
    context.strokeStyle = "rgba(174, 218, 255, .23)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(46, 310);
    context.lineTo(978, 310);
    context.stroke();
    context.fillStyle = "#72e4ce";
    context.font = "500 23px monospace";
    context.fillText("PORTFOLIO     ·     EZECHIAS N’GUESSAN     ·     ABIDJAN", 46, 570);
    context.fillStyle = "#ff9b61";
    for (var dot = 0; dot < 14; dot++) {
      context.globalAlpha = 0.18 + (dot % 4) * 0.12;
      context.beginPath();
      context.arc(750 + (dot * 61) % 220, 360 + (dot * 43) % 155, 2 + dot % 3, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;

    var texture = new THREE.CanvasTexture(textureCanvas);
    texture.encoding = THREE.sRGBEncoding;
    var card = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 3.45),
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
    scene.add(group);
    var floor = new THREE.Mesh(new THREE.BoxGeometry(spacing, 0.22, 18), materials.floor);
    floor.position.set(0, -0.18, 0);
    group.add(floor);

    makeBox(group, [spacing, 8.5, 0.38], [0, 4.05, -7.5], materials.wall);
    makeBox(group, [0.28, 8.1, 15], [-7.35, 4, 0.5], materials.wall);
    makeBox(group, [0.12, 8.1, 15], [7.35, 4, 0.5], materials.glass);
    makeBox(group, [spacing, 0.3, 18], [0, 8.25, 0], materials.counter);

    makeBox(group, [14.2, 0.08, 0.12], [0, 7.98, 1.1], materials.aqua);
    makeBox(group, [0.12, 0.08, 15.4], [-6.65, 7.98, 0.2], materials.aqua);
    makeBox(group, [0.12, 0.08, 15.4], [6.65, 7.98, 0.2], materials.orange);
    makeBox(group, [14.7, 0.04, 0.12], [0, 0.01, 7.1], materials.aqua);
    makeBox(group, [0.06, 0.025, 15], [-6.9, 0.01, -0.2], materials.orange);

    [1.45, 6.55].forEach(function (height, lightIndex) {
      var wallCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-7.1, height, -7.22),
        new THREE.Vector3(-4.5, height + 0.18, -7.22),
        new THREE.Vector3(0, height + 0.28, -7.22),
        new THREE.Vector3(4.5, height + 0.18, -7.22),
        new THREE.Vector3(7.1, height, -7.22)
      ]);
      group.add(new THREE.Mesh(
        new THREE.TubeGeometry(wallCurve, 80, 0.028, 6, false),
        lightIndex ? materials.orange : materials.aqua
      ));
    });

    for (var shelf = 0; shelf < 3; shelf++) {
      var shelfY = 2.2 + shelf * 1.65;
      makeBox(group, [4.1, 0.12, 1.05], [-4.65, shelfY, -6.83], materials.counter);
      makeBox(group, [3.95, 0.035, 0.045], [-4.65, shelfY + 0.08, -6.22], shelf === 1 ? materials.orange : materials.aqua);
      makeBox(group, [0.08, 0.72, 0.85], [-6.55, shelfY + 0.42, -6.68], materials.wall);
      makeBox(group, [0.08, 0.72, 0.85], [-2.75, shelfY + 0.42, -6.68], materials.wall);
    }

    makeBox(group, [5.15, 4.05, 0.16], [4.7, 4.32, -6.99], materials.counter);
    makeBox(group, [5.28, 4.18, 0.035], [4.7, 4.32, -6.88], materials.glass);
    var screenFrame = [
      [[5.3, 0.055, 0.055], [4.7, 6.4, -6.8]],
      [[5.3, 0.055, 0.055], [4.7, 2.24, -6.8]],
      [[0.055, 4.2, 0.055], [2.05, 4.32, -6.8]],
      [[0.055, 4.2, 0.055], [7.35, 4.32, -6.8]]
    ];
    screenFrame.forEach(function (part, frameIndex) {
      makeBox(group, part[0], part[1], frameIndex === 1 ? materials.orange : materials.aqua);
    });

    makeBox(group, [4.7, 0.55, 2.15], [2.4, 0.3, 2.7], materials.counter);
    makeBox(group, [4.85, 0.04, 2.28], [2.4, 0.6, 2.7], index % 2 ? materials.orange : materials.aqua);
    makeBox(group, [3.7, 0.45, 1.65], [-4.5, 0.25, 1.1], materials.counter);
    makeBox(group, [3.8, 0.04, 1.75], [-4.5, 0.5, 1.1], materials.aqua);

    var display = makeLabel(labels[index][0], labels[index][1], labels[index][2], new THREE.Vector3(4.7, 4.32, -6.77), group, index);
    display.userData.detail = labels[index][1] + " — " + labels[index][2];

    var productGroup = new THREE.Group();
    productGroup.position.set(4.1, 0.64, 2.65);
    group.add(productGroup);

    var warmLight = new THREE.PointLight(index % 2 ? ORANGE : AQUA, 25, 9, 2);
    warmLight.position.set(4.7, 5.3, -4.2);
    group.add(warmLight);

    return { group: group, productGroup: productGroup, display: display, warmLight: warmLight };
  }

  var sceneObjects = labels.map(function (_, index) { return createStation(index); });

  var fbxLoader = THREE.FBXLoader ? new THREE.FBXLoader() : null;
  if (!fbxLoader) {
    console.error("FBXLoader n’a pas pu être chargé. Vérifiez la connexion Internet.");
  } else {
    function loadFbx(path) {
      return new Promise(function (resolve, reject) {
        fbxLoader.load(path, resolve, undefined, reject);
      });
    }
    function addModel(source, item, width, detail, offset, rotateY) {
      var model = source.clone(true);
      var box = new THREE.Box3().setFromObject(model);
      var size = box.getSize(new THREE.Vector3());
      var center = box.getCenter(new THREE.Vector3());
      var scale = width / Math.max(size.x, size.z);
      model.scale.setScalar(scale);
      model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
      model.rotation.y = rotateY || 0;
      model.position.add(offset);
      model.traverse(function (child) {
        if (!child.isMesh) return;
        child.userData.station = sceneObjects.indexOf(item);
        child.userData.baseScale = 1;
        child.userData.detail = detail;
        pickables.push(child);
      });
      item.productGroup.add(model);
    }
    Promise.all([loadFbx("modeles/new-table.fbx"), loadFbx("modeles/laptop.fbx")]).then(function (models) {
      sceneObjects.forEach(function (item, index) {
        addModel(models[0], item, 4.3, "Table de présentation — modèle 3D original", new THREE.Vector3(0, 0, 0), Math.PI / 2);
        if (index === 0 || index === 5) {
          addModel(models[1], item, 1.85, "Ordinateur portable — modèle 3D original", new THREE.Vector3(0, 0.88, -0.25), 0);
        }
      });
    }).catch(function (error) {
      console.error("Impossible de charger les modèles 3D fournis.", error);
    });
  }

  var particleCount = 360;
  var particlePositions = new Float32Array(particleCount * 3);
  for (var particleIndex = 0; particleIndex < particleCount; particleIndex++) {
    var particleStation = Math.floor(particleIndex / 60);
    particlePositions[particleIndex * 3] = particleStation * spacing + Math.random() * 6;
    particlePositions[particleIndex * 3 + 1] = 2.4 + Math.random() * 4;
    particlePositions[particleIndex * 3 + 2] = -6.1 + Math.random() * 1.2;
  }
  var particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
  scene.add(new THREE.Points(particleGeometry, new THREE.PointsMaterial({
    color: ORANGE,
    size: 0.025,
    transparent: true,
    opacity: 0.34,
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
    elapsed += delta;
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
      var proximity = Math.max(0, 1 - Math.abs(currentStation - index) * 0.85);
      item.warmLight.intensity = 18 + proximity * 12 + (reduceMotion ? 0 : Math.sin(elapsed * 1.2 + index) * 2);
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
