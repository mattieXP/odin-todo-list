// index.js
// Point d'entrée : initialisation de la page et branchement des événements.

import "./style.css";
import {
    getProjects,
    findProject,
    findDefaultProject,
    findTask,
    addProject,
    deleteProject,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskDone,
    countActiveTasks,
    formFieldsToTaskData,
    renameProject,
} from "./data-processor.js";
import {
    renderSidebar,
    renderInboxCounter,
    renderDashboardView,
    renderProjectView,
    openTaskDialog,
    closeTaskDialog,
    getEditedTaskId,
    readTaskForm,
    openProjectDialog,
    closeProjectDialog,
    readProjectForm,
    startTitleEdit,
} from "./DOM-functions.js";

// "dashboard" ou l'id d'un projet
let currentView = "dashboard";

/* ---------- Affichage ---------- */

function refresh() {
    const projects = getProjects();
    const currentProject = findProject(projects, currentView);

    renderSidebar(projects);
    renderInboxCounter(countActiveTasks(findDefaultProject(projects)));

    // Si le projet affiché n'existe plus (supprimé), on retombe sur le dashboard
    if (currentView === "dashboard" || !currentProject) {
        currentView = "dashboard";
        renderDashboardView(projects);
    } else {
        renderProjectView(currentProject);
    }
}

/* ---------- Handlers : sidebar ---------- */

function onMenuClick(event) {
    if (event.target.closest("#dashboard")) {
        currentView = "dashboard";
        refresh();
        return;
    }

    if (event.target.closest("#inbox")) {
        currentView = findDefaultProject(getProjects()).id;
        refresh();
        return;
    }

    if (event.target.closest("#add-task")) {
        onAddTaskClick();
        return;
    }

    if (event.target.closest("#add-project")) {
        openProjectDialog();
        return;
    }

    if (event.target.closest("#burger-icon")) {
    document.body.classList.toggle("sidebar-collapsed");
    return;
}

    const projectItem = event.target.closest("#projects-list li");
    if (projectItem) {
        currentView = projectItem.dataset.projectId;
        refresh();
    }
}

function onAddTaskClick() {
    const projects = getProjects();
    // Projet présélectionné : le projet affiché, ou l'Inbox depuis le dashboard
    const selectedProjectId = currentView === "dashboard"
        ? findDefaultProject(projects).id
        : currentView;

    openTaskDialog(projects, null, selectedProjectId);
}

/* ---------- Handlers : contenu (dashboard et vue projet) ---------- */

function onContentClick(event) {
    // 1. Checkbox : on coche / décoche, sans ouvrir la dialog
    if (event.target.matches('input[type="checkbox"]')) {
        const card = event.target.closest("[data-task-id]");
        toggleTaskDone(card.dataset.taskId);
        refresh();
        return;
    }

    // 2. Ouverture d'un projet
    if (event.target.closest(".open-project")) {
    const column = event.target.closest("[data-project-id]");
    currentView = column.dataset.projectId;
    refresh();
    return;
}

    // 3. Poubelle d'un projet
    if (event.target.closest(".delete-project")) {
        const column = event.target.closest("[data-project-id]");
        onDeleteProject(column.dataset.projectId);
        return;
    }

    // 4. Clic ailleurs sur une task : ouvrir la dialog
    const taskCard = event.target.closest("[data-task-id]");
    if (taskCard) {
        const projects = getProjects();
        const found = findTask(projects, taskCard.dataset.taskId);
        if (found) {
            openTaskDialog(projects, found.task, found.project.id);
        }
    }
}

function onDeleteProject(projectId) {
    const confirmed = confirm("Delete this project and all its tasks?");
    if (!confirmed) return;

    deleteProject(projectId);
    refresh();
}

function onTitleDoubleClick() {
    if (currentView === "dashboard") return;

    const project = findProject(getProjects(), currentView);
    if (!project || project.isDefault) return;

    const input = startTitleEdit(project.title);
    let finished = false;

    function finishEdit(shouldSave) {
        if (finished) return;
        finished = true;

        if (shouldSave) {
            renameProject(project.id, input.value);
        }
        refresh();
    }

    input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") finishEdit(true);
        if (event.key === "Escape") finishEdit(false);
    });
    input.addEventListener("blur", () => finishEdit(true));
}

/* ---------- Handlers : dialogs ---------- */

function onSaveTask(event) {
    event.preventDefault();

    const rawValues = readTaskForm();
    const taskData = formFieldsToTaskData(rawValues);
    if (!taskData.title) return;

    const taskId = getEditedTaskId();
    if (taskId) {
        updateTask(taskId, taskData, rawValues.projectId);
    } else {
        addTask(rawValues.projectId, taskData);
    }

    closeTaskDialog();
    refresh();
}

function onDeleteTask() {
    const taskId = getEditedTaskId();
    if (taskId) {
        deleteTask(taskId);
    }

    closeTaskDialog();
    refresh();
}

function onSaveProject(event) {
    event.preventDefault();

    addProject(readProjectForm());

    closeProjectDialog();
    refresh();
}

/* ---------- Initialisation ---------- */

function init() {
    // Délégation : un seul listener pour la sidebar, un seul pour le contenu
    document.getElementById("menu-bar").addEventListener("click", onMenuClick);
    document.getElementById("content").addEventListener("click", onContentClick);
    document.getElementById("DOM-title").addEventListener("dblclick", onTitleDoubleClick);

    // Dialog task
    document.getElementById("task-form").addEventListener("submit", onSaveTask);
    document.getElementById("cancel-task").addEventListener("click", closeTaskDialog);
    document.getElementById("delete-task").addEventListener("click", onDeleteTask);

    // Dialog projet
    document.getElementById("project-form").addEventListener("submit", onSaveProject);
    document.getElementById("cancel-project").addEventListener("click", closeProjectDialog);

    refresh();
}

init();