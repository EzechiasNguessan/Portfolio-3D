(function () {
  "use strict";

  var detail = document.getElementById("project-detail");
  var notFound = document.getElementById("project-not-found");
  var projects = window.PROJECT_CATALOG;
  var slug = new URLSearchParams(window.location.search).get("slug");
  var project = Array.isArray(projects) ? projects.find(function (item) {
    return item.slug === slug;
  }) : null;

  function createElement(tagName, className, text) {
    var element = document.createElement(tagName);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function appendList(parent, items, className) {
    var list = createElement("ul", className);
    items.forEach(function (item) {
      list.appendChild(createElement("li", "", item));
    });
    parent.appendChild(list);
  }

  function appendSection(parent, heading, content) {
    var section = createElement("section", "project-detail-section");
    section.appendChild(createElement("h2", "", heading));
    section.appendChild(createElement("p", "", content));
    parent.appendChild(section);
  }

  if (!detail || !notFound) return;

  if (!project) {
    notFound.hidden = false;
    return;
  }

  detail.hidden = false;
  document.title = project.title + " — EPIKAÏZO";
  var description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute("content", project.summary);

  var header = createElement("header", "project-detail-header");
  header.appendChild(createElement("p", "project-detail-eyebrow", project.number + " / " + project.projectType));
  header.appendChild(createElement("h1", "", project.title));
  header.appendChild(createElement("p", "project-detail-summary", project.summary));

  var visual = createElement("div", "project-detail-visual");
  visual.setAttribute("aria-hidden", "true");
  if (project.image) {
    visual.classList.add("has-image");
    var image = createElement("img", "project-visual-image");
    image.src = project.image;
    image.alt = "";
    image.loading = "eager";
    image.decoding = "async";
    visual.appendChild(image);
  } else {
    visual.appendChild(createElement("span", "project-detail-visual-number", project.number));
    visual.appendChild(createElement("span", "project-detail-visual-label", project.visualLabel));
  }
  header.appendChild(visual);
  detail.appendChild(header);

  var layout = createElement("div", "project-detail-layout");
  var content = createElement("div", "project-detail-content");
  appendSection(content, "Contexte", project.context);
  appendSection(content, "Objectif", project.objective);

  var features = createElement("section", "project-detail-section");
  features.appendChild(createElement("h2", "", project.featureHeading));
  appendList(features, project.features, "project-detail-list");
  content.appendChild(features);

  var sidebar = createElement("aside", "project-detail-sidebar");
  sidebar.setAttribute("aria-label", "Informations du projet");
  var status = createElement("span", "project-status project-status-" + project.statusTone, project.status);
  var statusBlock = createElement("div", "project-detail-info");
  statusBlock.appendChild(createElement("h2", "", "Statut"));
  statusBlock.appendChild(status);
  sidebar.appendChild(statusBlock);

  var roleBlock = createElement("div", "project-detail-info");
  roleBlock.appendChild(createElement("h2", "", "Mon rôle"));
  roleBlock.appendChild(createElement("p", "", project.role || "À préciser"));
  sidebar.appendChild(roleBlock);

  var categoriesBlock = createElement("div", "project-detail-info");
  categoriesBlock.appendChild(createElement("h2", "", "Catégories"));
  appendList(categoriesBlock, project.categories, "project-detail-tags");
  sidebar.appendChild(categoriesBlock);

  var technologyBlock = createElement("div", "project-detail-info");
  technologyBlock.appendChild(createElement("h2", "", "Technologies"));
  if (project.technologies.length) {
    appendList(technologyBlock, project.technologies, "project-detail-tags");
  } else {
    technologyBlock.appendChild(createElement("p", "", "Non précisées dans les informations disponibles."));
  }
  sidebar.appendChild(technologyBlock);

  layout.appendChild(content);
  layout.appendChild(sidebar);
  detail.appendChild(layout);

  var footer = createElement("footer", "project-detail-footer");
  var backLink = createElement("a", "project-card-link", "Retour à Selected Works");
  backLink.href = "index.html#projets";
  backLink.appendChild(createElement("span", "", "↗"));
  footer.appendChild(backLink);
  detail.appendChild(footer);
})();
