// storage-management.js
// Ce module ne connaît que du texte JSON : il ne sait rien des classes Project / Task.

const STORAGE_KEY = "dashboard";

export function saveJSON(jsonString) {
    localStorage.setItem(STORAGE_KEY, jsonString);
}

// Retourne une string, ou null si rien n'a encore été sauvegardé
export function loadJSON() {
    return localStorage.getItem(STORAGE_KEY);
}