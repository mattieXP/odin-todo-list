// DOM-functions.js
// Création et affichage des éléments. Aucune modification des données ici.

import calendarIcon from "./graphic-assets/calendar.svg";
import flagIcon from "./graphic-assets/flag.svg";
import deleteIcon from "./graphic-assets/delete.svg";
import archiveIcon from "./graphic-assets/archive.svg";
import openIcon from "./graphic-assets/open-in-new.svg";
import { splitTasks,countActiveTasks, priorityToLabel, priorityToClass, formatDate } from "./data-processor.js";

/* ---------- Petits helpers ---------- */

function $(id) {
    return document.getElementById(id);
}

function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function createIcon(src, className) {
    const img = document.createElement("img");
    img.src = src;
    img.className = className;
    img.alt = "";
    return img;
}

/* ---------- Sidebar ---------- */

// L'Inbox a déjà sa propre ligne dans la sidebar : on ne l'affiche pas dans la liste
export function renderSidebar(projects) {
    const list = $("projects-list");
    list.innerHTML = "";

    projects
        .filter((project) => !project.isDefault)
        .forEach((project) => {
            const item = createElement("li");
            item.dataset.projectId = project.id;

            const count = countActiveTasks(project);
            item.append(
                createElement("span", "project-name", project.title),
                createElement("span", "project-count", count > 0 ? count : "")
            );

            list.append(item);
        });
}

export function renderInboxCounter(count) {
    $("inbox-counter").textContent = count > 0 ? count : "";
}

/* ---------- Éléments communs aux deux vues ---------- */

function createTags(task) {
    const tags = createElement("div", "tags");

    const dateTag = createElement("div", "date tag");
    dateTag.append(
        createIcon(calendarIcon, "extra-mini-icon"),
        createElement("p", null, formatDate(task.dueDate))
    );

    const priorityTag = createElement("div", `${priorityToClass(task.priority)} tag`);
    priorityTag.append(
        createIcon(flagIcon, "extra-mini-icon"),
        createElement("p", null, priorityToLabel(task.priority))
    );

    tags.append(dateTag, priorityTag);
    return tags;
}

function createTitleRow(task) {
    const row = createElement("div", "task-title");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.done;

    // Un <span> plutôt qu'un <label for="..."> : un label déclencherait un 2e clic
    // sur la checkbox et compliquerait la délégation d'événements
    row.append(checkbox, createElement("span", "task-name", task.title));
    return row;
}

function createArchiveSeparator() {
    const separator = createElement("div", "archive-separator");
    separator.append(
        createIcon(archiveIcon, "mini-icon"),
        createElement("p", null, "Archived Tasks")
    );
    return separator;
}

// Ajoute les tasks en cours, puis le séparateur, puis les tasks archivées
function appendTasks(container, project, createCard, showSeparator) {
    const { active, archived } = splitTasks(project);

    active.forEach((task) => container.append(createCard(task)));

    if (showSeparator && archived.length > 0) {
        container.append(createArchiveSeparator());
    }

    archived.forEach((task) => container.append(createCard(task)));
}

/* ---------- Vue Dashboard (Kanban) ---------- */

function createMiniCard(task) {
    const card = createElement("div", "task-mini-card");
    card.dataset.taskId = task.id;
    if (task.done) card.classList.add("done");

    card.append(createTitleRow(task), createTags(task));
    return card;
}

function createProjectColumn(project) {
    const column = createElement("div", "project-card");
    column.dataset.projectId = project.id;

    const header = createElement("div", "project-title");
    header.append(createElement("p", null, project.title));

    const wrapper = createElement("div", "grow-right");

    const openButton = createIcon(openIcon, "mini-icon open-project");
    openButton.title = "Open project";
    wrapper.append(openButton);

    // Le projet par défaut n'est pas supprimable : pas de poubelle
    if (!project.isDefault) {
        wrapper.append(createIcon(deleteIcon, "mini-icon delete-project"));
    }

    header.append(wrapper);

    column.append(header);
    appendTasks(column, project, createMiniCard, true);
    return column;
}

export function renderDashboardView(projects) {
    const content = $("content");
    content.innerHTML = "";
    content.classList.remove("project-view");
    $("DOM-title").textContent = "Dashboard";

    projects.forEach((project) => content.append(createProjectColumn(project)));
}

/* ---------- Vue Projet ---------- */

function createTaskCard(task) {
    const card = createElement("div", "task-card");
    card.dataset.taskId = task.id;
    if (task.done) card.classList.add("done");

    card.append(createTitleRow(task));
    if (task.description) {
        card.append(createElement("p", "task-description", task.description));
    }
    card.append(createTags(task));
    return card;
}

export function renderProjectView(project) {
    const content = $("content");
    content.innerHTML = "";
    content.classList.add("project-view");
    $("DOM-title").textContent = project.title;

    appendTasks(content, project, createTaskCard, false);
}

export function startTitleEdit(currentTitle) {
    const title = $("DOM-title");

    const input = document.createElement("input");
    input.type = "text";
    input.className = "title-input";
    input.value = currentTitle;

    title.textContent = "";
    title.append(input);
    input.focus();
    input.select();

    return input;
}

/* ---------- Dialog task (création, affichage, édition) ---------- */

// task = null pour une création. selectedProjectId = projet présélectionné.
export function openTaskDialog(projects, task, selectedProjectId) {
    const dialog = $("task-dialog");
    $("task-form").reset();

    // Liste des projets dans le <select>
    const projectSelect = $("task-project-input");
    projectSelect.innerHTML = "";
    projects.forEach((project) => {
        const option = document.createElement("option");
        option.value = project.id;
        option.textContent = project.title;
        projectSelect.append(option);
    });
    projectSelect.value = selectedProjectId;

    if (task) {
        $("task-dialog-title").textContent = "Task details";
        $("task-title-input").value = task.title;
        $("task-description-input").value = task.description;
        $("task-date-input").value = task.dueDate;
        $("task-priority-input").value = String(task.priority);
        $("delete-task").hidden = false;
        dialog.dataset.taskId = task.id;
    } else {
        $("task-dialog-title").textContent = "New task";
        $("delete-task").hidden = true;
        dialog.dataset.taskId = "";
    }

    dialog.showModal();
}

export function closeTaskDialog() {
    $("task-dialog").close();
}

// Id de la task en cours d'édition, ou "" si c'est une création
export function getEditedTaskId() {
    return $("task-dialog").dataset.taskId;
}

export function readTaskForm() {
    return {
        title: $("task-title-input").value,
        description: $("task-description-input").value,
        dueDate: $("task-date-input").value,
        priority: $("task-priority-input").value,
        projectId: $("task-project-input").value,
    };
}

/* ---------- Dialog projet ---------- */

export function openProjectDialog() {
    $("project-form").reset();
    $("project-dialog").showModal();
}

export function closeProjectDialog() {
    $("project-dialog").close();
}

export function readProjectForm() {
    return $("project-title-input").value;
}