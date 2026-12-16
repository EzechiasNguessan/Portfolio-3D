(function () {
  "use strict";

  var projects = window.PROJECT_CATALOG;
  var categories = window.PROJECT_CATEGORIES;
  var grid = document.getElementById("projects-grid");
  var emptyState = document.getElementById("projects-empty");

  if (!Array.isArray(projects) || !Array.isArray(categories)) {
    console.error("Le catalogue ou les catégories de projets sont indisponibles.");
    return;
  }
  if (!grid || !emptyState) {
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

  function renderProjects(category) {
    var visibleProjects = category === "all" ? projects : projects.filter(function (project) {
      return project.categories.indexOf(category) !== -1;
    });

    grid.replaceChildren();
    visibleProjects.forEach(function (project) {
      grid.appendChild(createProjectCard(project));
    });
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

  renderProjects("all");
})();
