// data-processor.js
// Logique des données : classes, conversions objet <-> JSON, actions sur les projets et les tasks.
// Ce fichier ne touche jamais au DOM.

import { loadJSON, saveJSON } from "./storage-management.js";

/* ---------- Classes ---------- */

function generateId() {
    return crypto.randomUUID();
}

export class Task {
    constructor(data) {
        this.id = data.id || generateId();
        this.title = data.title;
        this.description = data.description || "";
        this.dueDate = data.dueDate || "";      // format ISO : "2026-12-14"
        this.priority = data.priority || 2;     // 1 = High, 2 = Medium, 3 = Low
        this.done = data.done || false;
    }
}

export class Project {
    constructor(data) {
        this.id = data.id || generateId();
        this.title = data.title;
        this.isDefault = data.isDefault || false;
        this.tasks = data.tasks || [];
    }
}

/* ---------- Conversions objet <-> JSON ---------- */

function dashboardToJSON(projects) {
    return JSON.stringify({ projects: projects });
}

// Retourne un tableau de Project, ou null si le JSON est invalide
function JSONToDashboard(jsonString) {
    try {
        const data = JSON.parse(jsonString);
        return data.projects.map((p) => new Project({
            id: p.id,
            title: p.title,
            isDefault: p.isDefault,
            tasks: p.tasks.map((t) => new Task(t)),
        }));
    } catch (error) {
        return null;
    }
}

/* ---------- Chargement / sauvegarde ---------- */

export function getProjects() {
    const json = loadJSON();
    const projects = json ? JSONToDashboard(json) : null;

    // Données valides avec un projet par défaut : on les utilise
    if (projects && projects.some((p) => p.isDefault)) {
        return projects;
    }

    // Sinon (premier lancement ou données absentes/corrompues) : dashboard de départ
    const initialProjects = [new Project({ title: "Inbox", isDefault: true })];
    saveProjects(initialProjects);
    return initialProjects;
}

function saveProjects(projects) {
    saveJSON(dashboardToJSON(projects));
}

export function renameProject(projectId, newTitle) {
    const cleanTitle = newTitle.trim();
    if (!cleanTitle) return false;

    const projects = getProjects();
    const project = findProject(projects, projectId);
    if (!project || project.isDefault) return false;

    project.title = cleanTitle;
    saveProjects(projects);
    return true;
}

/* ---------- Recherche ---------- */

export function findProject(projects, projectId) {
    return projects.find((p) => p.id === projectId);
}

export function findDefaultProject(projects) {
    return projects.find((p) => p.isDefault);
}

// Retourne { task, project } ou null
export function findTask(projects, taskId) {
    for (const project of projects) {
        const task = project.tasks.find((t) => t.id === taskId);
        if (task) {
            return { task: task, project: project };
        }
    }
    return null;
}

/* ---------- Actions sur les données ---------- */

export function addProject(title) {
    const cleanTitle = title.trim();
    if (!cleanTitle) return null;

    const projects = getProjects();
    const project = new Project({ title: cleanTitle });
    projects.push(project);
    saveProjects(projects);
    return project;
}

// Supprime le projet et ses tasks. Refuse pour le projet par défaut.
export function deleteProject(projectId) {
    const projects = getProjects();
    const project = findProject(projects, projectId);
    if (!project || project.isDefault) return false;

    saveProjects(projects.filter((p) => p.id !== projectId));
    return true;
}

export function addTask(projectId, taskData) {
    const projects = getProjects();
    const project = findProject(projects, projectId);
    if (!project) return null;

    const task = new Task(taskData);
    project.tasks.push(task);
    saveProjects(projects);
    return task;
}

// Met à jour la task, et la déplace si newProjectId est différent du projet actuel
export function updateTask(taskId, newData, newProjectId) {
    const projects = getProjects();
    const found = findTask(projects, taskId);
    if (!found) return;

    const { task, project } = found;
    task.title = newData.title;
    task.description = newData.description;
    task.dueDate = newData.dueDate;
    task.priority = newData.priority;

    if (newProjectId && newProjectId !== project.id) {
        const targetProject = findProject(projects, newProjectId);
        if (targetProject) {
            project.tasks = project.tasks.filter((t) => t.id !== taskId);
            targetProject.tasks.push(task);
        }
    }

    saveProjects(projects);
}

export function deleteTask(taskId) {
    const projects = getProjects();
    const found = findTask(projects, taskId);
    if (!found) return;

    found.project.tasks = found.project.tasks.filter((t) => t.id !== taskId);
    saveProjects(projects);
}

export function toggleTaskDone(taskId) {
    const projects = getProjects();
    const found = findTask(projects, taskId);
    if (!found) return;

    found.task.done = !found.task.done;
    saveProjects(projects);
}

/* ---------- Préparation pour l'affichage ---------- */

// Sépare les tasks en cours et les tasks archivées (cochées)
export function splitTasks(project) {
    return {
        active: project.tasks.filter((t) => !t.done),
        archived: project.tasks.filter((t) => t.done),
    };
}

export function countActiveTasks(project) {
    return project.tasks.filter((t) => !t.done).length;
}

const PRIORITY_LABELS = { 1: "High", 2: "Medium", 3: "Low" };
const PRIORITY_CLASSES = { 1: "p-high", 2: "p-medium", 3: "p-low" };

export function priorityToLabel(priority) {
    return PRIORITY_LABELS[priority];
}

export function priorityToClass(priority) {
    return PRIORITY_CLASSES[priority];
}

// "2026-12-14" -> "14-12-2026"
export function formatDate(isoDate) {
    if (!isoDate) return "No date";
    const parts = isoDate.split("-");
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

// Convertit les valeurs brutes du formulaire en données de task
export function formFieldsToTaskData(rawValues) {
    return {
        title: rawValues.title.trim(),
        description: rawValues.description.trim(),
        dueDate: rawValues.dueDate,
        priority: Number(rawValues.priority),
    };
}


