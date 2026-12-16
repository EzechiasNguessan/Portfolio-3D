(function () {
  "use strict";

  var projects = window.PROJECT_CATALOG;
  var categories = window.PROJECT_CATEGORIES;
  var grid = document.getElementById("projects-grid");
  var emptyState = document.getElementById("projects-empty");
  var carousel = document.getElementById("project-carousel");
  var autoplayToggle = document.getElementById("project-carousel-toggle");
  var carouselHint = document.getElementById("project-carousel-hint");
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var activeCategory = "all";
  var isPausedByUser = false;
  var isPointerDown = false;
  var isCarouselVisible = false;
  var lastFrameTime = 0;
  var animationFrame = null;

  if (!Array.isArray(projects) || !Array.isArray(categories)) {
    console.error("Le catalogue ou les catégories de projets sont indisponibles.");
    return;
  }
  if (!grid || !emptyState || !carousel || !autoplayToggle) {
    console.error("Le conteneur de la section Selected Works est introuvable.");
    return;
  }

  function createElement(tagName, className, text) {
    var element = document.createElement(tagName);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function createProjectCard(project) {
    var article = createElement("article", "project-card");
    var visual = createElement("div", "project-card-visual");
    visual.setAttribute("aria-hidden", "true");
    if (project.image) {
      visual.classList.add("has-image");
      var image = createElement("img", "project-visual-image");
      image.src = project.image;
      image.alt = "";
      image.loading = "lazy";
      image.decoding = "async";
      visual.appendChild(image);
    } else {
      visual.appendChild(createElement("span", "project-visual-number", project.number));
      visual.appendChild(createElement("span", "project-visual-label", project.visualLabel));
    }

    var meta = createElement("div", "project-card-meta");
    meta.appendChild(createElement("span", "project-card-type", project.projectType));
    var status = createElement("span", "project-status project-status-" + project.statusTone, project.status);
    meta.appendChild(status);

    var title = createElement("h3", "project-card-title", project.title);
    var summary = createElement("p", "project-card-summary", project.summary);
    var technologies = createElement("div", "project-card-technologies");
    var visibleTechnologies = project.technologies.slice(0, 4);
    visibleTechnologies.forEach(function (technology) {
      technologies.appendChild(createElement("span", "project-tech-tag", technology));
    });
    if (project.technologies.length > visibleTechnologies.length) {
      technologies.appendChild(createElement("span", "project-tech-tag project-tech-more", "+" + (project.technologies.length - visibleTechnologies.length)));
    }

    var link = createElement("a", "project-card-link", "Découvrir le projet");
    link.href = "projet.html?slug=" + encodeURIComponent(project.slug);
    link.setAttribute("aria-label", "Découvrir le projet : " + project.title);
    link.appendChild(createElement("span", "", "↗"));

    article.appendChild(visual);
    article.appendChild(meta);
    article.appendChild(title);
    article.appendChild(summary);
    article.appendChild(technologies);
    article.appendChild(link);
    return article;
  }

  function createProjectGroup(visibleProjects, isDuplicate) {
    var group = createElement("div", "project-carousel-group");
    visibleProjects.forEach(function (project) {
      group.appendChild(createProjectCard(project));
    });

    if (isDuplicate) {
      group.setAttribute("aria-hidden", "true");
      Array.prototype.slice.call(group.querySelectorAll("a, button, [tabindex]")).forEach(function (element) {
        element.setAttribute("tabindex", "-1");
      });
    }

    return group;
  }

  function updateAutoplayToggle() {
    var label = isPausedByUser ? "Reprendre" : "Pause";
    var accessibleLabel = isPausedByUser
      ? "Reprendre le défilement automatique"
      : "Mettre en pause le défilement automatique";

    autoplayToggle.hidden = reducedMotion.matches;
    carouselHint.hidden = !reducedMotion.matches;
    autoplayToggle.setAttribute("aria-pressed", String(isPausedByUser));
    autoplayToggle.setAttribute("aria-label", accessibleLabel);
    autoplayToggle.querySelector(".project-carousel-toggle-icon").textContent = isPausedByUser ? "▶" : "Ⅱ";
    autoplayToggle.querySelector(".project-carousel-toggle-label").textContent = label;
  }

  function renderProjects(category) {
    activeCategory = category;
    var visibleProjects = category === "all" ? projects : projects.filter(function (project) {
      return project.categories.indexOf(category) !== -1;
    });

    var firstGroup = createProjectGroup(visibleProjects, false);
    grid.replaceChildren(firstGroup);
    if (visibleProjects.length && !reducedMotion.matches) {
      var groupWidth = firstGroup.getBoundingClientRect().width;
      var cloneCount = groupWidth ? Math.ceil(carousel.clientWidth / groupWidth) + 1 : 1;
      var groups = [];
      for (var index = 0; index < cloneCount; index += 1) {
        groups.push(createProjectGroup(visibleProjects, true));
      }
      groups.forEach(function (group) {
        grid.appendChild(group);
      });
    }
    carousel.scrollLeft = 0;
    emptyState.hidden = visibleProjects.length > 0;
  }

  var filterContainer = document.querySelector(".project-filters");
  if (!filterContainer) {
    console.error("Les filtres de la section Selected Works sont introuvables.");
    return;
  }

  categories.forEach(function (category) {
    var filter = createElement("button", "project-filter", category);
    filter.type = "button";
    filter.setAttribute("data-category", category);
    filter.setAttribute("aria-pressed", "false");
    filterContainer.appendChild(filter);
  });

  var filters = Array.prototype.slice.call(filterContainer.querySelectorAll(".project-filter"));
  filters.forEach(function (filter) {
    filter.addEventListener("click", function () {
      var selectedCategory = filter.getAttribute("data-category");
      filters.forEach(function (item) {
        var isSelected = item === filter;
        item.classList.toggle("is-active", isSelected);
        item.setAttribute("aria-pressed", String(isSelected));
      });
      renderProjects(selectedCategory);
    });
  });

  autoplayToggle.addEventListener("click", function () {
    isPausedByUser = !isPausedByUser;
    updateAutoplayToggle();
  });
  carousel.addEventListener("pointerdown", function () {
    isPointerDown = true;
  });
  carousel.addEventListener("pointerup", function () {
    isPointerDown = false;
  });
  carousel.addEventListener("pointercancel", function () {
    isPointerDown = false;
  });
  carousel.addEventListener("pointerleave", function () {
    isPointerDown = false;
  });

  function shouldAutoScroll() {
    return !reducedMotion.matches
      && !isPausedByUser
      && !isPointerDown
      && isCarouselVisible
      && !document.hidden
      && !carousel.matches(":hover")
      && !autoplayToggle.matches(":focus")
      && !carousel.contains(document.activeElement);
  }

  function animateCarousel(timestamp) {
    if (reducedMotion.matches) {
      animationFrame = null;
      return;
    }

    if (shouldAutoScroll() && grid.children.length > 1) {
      var cycleWidth = grid.children[0].getBoundingClientRect().width;
      if (cycleWidth > 0 && lastFrameTime > 0) {
        var elapsed = Math.min(timestamp - lastFrameTime, 50);
        carousel.scrollLeft += elapsed * 0.026;
        if (carousel.scrollLeft >= cycleWidth) {
          carousel.scrollLeft -= cycleWidth;
        }
      }
    }

    lastFrameTime = timestamp;
    animationFrame = window.requestAnimationFrame(animateCarousel);
  }

  function startAutoplay() {
    updateAutoplayToggle();
    if (!reducedMotion.matches && isCarouselVisible && animationFrame === null) {
      animationFrame = window.requestAnimationFrame(animateCarousel);
    }
  }

  function stopAutoplay() {
    if (animationFrame !== null) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
    lastFrameTime = 0;
  }

  reducedMotion.addEventListener("change", function () {
    renderProjects(activeCategory);
    if (reducedMotion.matches) {
      stopAutoplay();
    } else {
      startAutoplay();
    }
    updateAutoplayToggle();
  });

  var resizeTimer;
  window.addEventListener("resize", function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      renderProjects(activeCategory);
    }, 120);
  });

  renderProjects("all");
  if ("IntersectionObserver" in window) {
    var carouselObserver = new IntersectionObserver(function (entries) {
      isCarouselVisible = entries[0].isIntersecting;
      if (isCarouselVisible) {
        startAutoplay();
      } else {
        stopAutoplay();
      }
    }, { threshold: 0.01 });
    carouselObserver.observe(carousel);
  } else {
    isCarouselVisible = true;
    startAutoplay();
  }
})();
