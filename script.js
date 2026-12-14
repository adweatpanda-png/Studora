// Studora: beginner-friendly student productivity dashboard.
// Data is stored in this browser using localStorage. It is not synced between devices.

const STORAGE_KEY = "studora-data-v1";
const defaultData = {
  tasks: [
    { id: 1, title: "Revise one chapter of Mathematics", subject: "Mathematics", due: "", priority: "High", done: false },
    { id: 2, title: "Read English literature notes", subject: "English", due: "", priority: "Medium", done: false },
    { id: 3, title: "Practice Physics numericals", subject: "Physics", due: "", priority: "Low", done: true }
  ],
  subjects: [
    { id: 1, name: "Mathematics", color: "purple" },
    { id: 2, name: "Physics", color: "blue" },
    { id: 3, name: "Chemistry", color: "pink" },
    { id: 4, name: "English", color: "green" }
  ],
  exams: []
};

let data = loadData();
let currentFilter = "all";
let timerSeconds = 25 * 60;
let timerInterval = null;
let timerRunning = false;
let toastTimeout;

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : structuredClone(defaultData);
  } catch (error) {
    console.warn("Could not load saved Studora data.", error);
    return structuredClone(defaultData);
  }
}
function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
function makeId() {
  return Date.now() + Math.floor(Math.random() * 1000);
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove("show"), 2400);
}
function formatDate(dateString) {
  if (!dateString) return "No due date";
  const date = new Date(dateString + "T00:00:00");
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}
function daysUntil(dateString) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const target = new Date(dateString + "T00:00:00");
  return Math.ceil((target - today) / 86400000);
}
function updateToday() {
  $("#todayLabel").textContent = new Date().toLocaleDateString(undefined, {
    weekday: "short", day: "numeric", month: "short"
  });
}

function render() {
  renderStats();
  renderTaskLists();
  renderSubjects();
  renderExams();
  updateSubjectOptions();
}
function renderStats() {
  const completed = data.tasks.filter(task => task.done).length;
  const remaining = data.tasks.length - completed;
  const progress = data.tasks.length ? Math.round(completed / data.tasks.length * 100) : 0;
  $("#completedStat").textContent = completed;
  $("#remainingStat").textContent = remaining;
  $("#subjectStat").textContent = data.subjects.length;
  $("#progressStat").textContent = progress + "%";
  $("#taskStatHint").textContent = data.tasks.length ? `${progress}% of your tasks completed` : "Add your first task";
}
function taskMarkup(task) {
  return `<div class="task-row ${task.done ? "done" : ""}">
    <input class="task-check" type="checkbox" data-task-toggle="${task.id}" ${task.done ? "checked" : ""} aria-label="Mark ${escapeHTML(task.title)} complete">
    <div class="task-main"><span class="task-title">${escapeHTML(task.title)}</span>
      <span class="task-meta">${escapeHTML(task.subject || "General")} · ${formatDate(task.due)}</span></div>
    <span class="priority ${escapeHTML(task.priority)}">${escapeHTML(task.priority)}</span>
    <button class="delete-task" data-task-delete="${task.id}" aria-label="Delete task">×</button>
  </div>`;
}
function renderTaskLists() {
  const recent = [...data.tasks].sort((a,b) => Number(a.done) - Number(b.done)).slice(0, 4);
  $("#dashboardTasks").innerHTML = recent.length ? recent.map(taskMarkup).join("") :
    `<div class="empty-state"><strong>No tasks yet</strong>Add a task to start planning your day.</div>`;

  let filtered = [...data.tasks];
  if (currentFilter === "pending") filtered = filtered.filter(task => !task.done);
  if (currentFilter === "done") filtered = filtered.filter(task => task.done);
  $("#allTasks").innerHTML = filtered.length ? filtered.map(taskMarkup).join("") :
    `<div class="empty-state"><strong>Nothing here yet</strong>${currentFilter === "done" ? "Completed tasks will appear here." : "Add a task to build your plan."}</div>`;
  $("#taskCount").textContent = `${filtered.length} task${filtered.length === 1 ? "" : "s"}`;
}
function renderSubjects() {
  const container = $("#subjectCards");
  container.innerHTML = data.subjects.length ? data.subjects.map(subject => {
    const related = data.tasks.filter(task => task.subject === subject.name);
    const completed = related.filter(task => task.done).length;
    const percent = related.length ? Math.round(completed / related.length * 100) : 0;
    return `<article class="subject-card">
      <div class="subject-card-top"><span class="subject-dot ${escapeHTML(subject.color)}"></span><span class="muted small">${related.length} task${related.length === 1 ? "" : "s"}</span></div>
      <h3>${escapeHTML(subject.name)}</h3><p>${completed} completed · ${related.length - completed} remaining</p>
      <div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div>
      <div class="progress-head" style="margin-top:7px"><span>Task completion</span><span>${percent}%</span></div>
      <div class="card-actions"><button class="small-button" data-subject-rename="${subject.id}">Rename</button><button class="small-button" data-subject-delete="${subject.id}">Delete</button></div>
    </article>`;
  }).join("") : `<div class="empty-state"><strong>No subjects added</strong>Add your school subjects to organize tasks.</div>`;

  $("#subjectProgress").innerHTML = data.subjects.length ? data.subjects.slice(0, 5).map(subject => {
    const related = data.tasks.filter(task => task.subject === subject.name);
    const percent = related.length ? Math.round(related.filter(task => task.done).length / related.length * 100) : 0;
    return `<div><div class="progress-head"><span>${escapeHTML(subject.name)}</span><span>${percent}%</span></div><div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div></div>`;
  }).join("") : `<div class="empty-state">Add a subject to see progress.</div>`;
}
function renderExams() {
  const upcoming = [...data.exams].sort((a,b) => a.date.localeCompare(b.date));
  const markup = exam => {
    const days = daysUntil(exam.date);
    const label = days < 0 ? "Past date" : days === 0 ? "Today" : `${days} day${days === 1 ? "" : "s"} left`;
    const date = new Date(exam.date + "T00:00:00");
    return `<div class="exam-row"><div class="date-box"><strong>${date.getDate()}</strong><small>${date.toLocaleDateString(undefined,{month:"short"})}</small></div><div class="exam-info"><strong>${escapeHTML(exam.name)}</strong><small>${label}</small></div></div>`;
  };
  $("#dashboardExams").innerHTML = upcoming.length ? upcoming.slice(0, 3).map(markup).join("") :
    `<div class="empty-state"><strong>No exams added</strong>Add an exam date to keep it in view.</div>`;
  $("#examCards").innerHTML = upcoming.length ? upcoming.map(exam => {
    const date = new Date(exam.date + "T00:00:00");
    const days = daysUntil(exam.date);
    const label = days < 0 ? "Date has passed" : days === 0 ? "Exam is today" : `${days} days remaining`;
    return `<article class="exam-card"><div class="date-box"><strong>${date.getDate()}</strong><small>${date.toLocaleDateString(undefined,{month:"short",year:"numeric"})}</small></div><h3>${escapeHTML(exam.name)}</h3><p>${label}</p><button class="small-button" data-exam-delete="${exam.id}">Remove exam</button></article>`;
  }).join("") : `<div class="empty-state"><strong>No exams scheduled</strong>Add your next exam date here.</div>`;
}
function updateSubjectOptions() {
  const select = $("#taskSubject");
  const current = select.value;
  select.innerHTML = `<option value="">General</option>` + data.subjects.map(s => `<option value="${escapeHTML(s.name)}">${escapeHTML(s.name)}</option>`).join("");
  if (data.subjects.some(s => s.name === current)) select.value = current;
}

function openDialog(id) { $("#" + id).showModal(); }
function closeDialog(id) { $("#" + id).close(); }

function addTask(event) {
  event.preventDefault();
  const title = $("#taskTitle").value.trim();
  if (!title) return;
  data.tasks.unshift({
    id: makeId(), title, subject: $("#taskSubject").value,
    due: $("#taskDate").value, priority: $("#taskPriority").value, done: false
  });
  saveData(); render(); closeDialog("taskDialog"); $("#taskForm").reset();
  showToast("Task added to your list.");
}
function addSubject(event) {
  event.preventDefault();
  const name = $("#subjectName").value.trim();
  if (!name) return;
  if (data.subjects.some(s => s.name.toLowerCase() === name.toLowerCase())) {
    showToast("That subject already exists."); return;
  }
  data.subjects.push({ id: makeId(), name, color: $("#subjectColor").value });
  saveData(); render(); closeDialog("subjectDialog"); $("#subjectForm").reset();
  showToast("Subject added.");
}
function addExam(event) {
  event.preventDefault();
  const name = $("#examName").value.trim(), date = $("#examDate").value;
  if (!name || !date) return;
  data.exams.push({ id: makeId(), name, date });
  saveData(); render(); closeDialog("examDialog"); $("#examForm").reset();
  showToast("Exam date saved.");
}

document.addEventListener("click", event => {
  const toggle = event.target.closest("[data-task-toggle]");
  if (toggle) {
    const task = data.tasks.find(t => t.id === Number(toggle.dataset.taskToggle));
    if (task) { task.done = toggle.checked; saveData(); render(); }
    return;
  }
  const removeTask = event.target.closest("[data-task-delete]");
  if (removeTask) {
    data.tasks = data.tasks.filter(t => t.id !== Number(removeTask.dataset.taskDelete));
    saveData(); render(); showToast("Task deleted."); return;
  }
  const removeExam = event.target.closest("[data-exam-delete]");
  if (removeExam) {
    data.exams = data.exams.filter(e => e.id !== Number(removeExam.dataset.examDelete));
    saveData(); render(); showToast("Exam removed."); return;
  }
  const rename = event.target.closest("[data-subject-rename]");
  if (rename) {
    const subject = data.subjects.find(s => s.id === Number(rename.dataset.subjectRename));
    if (!subject) return;
    const newName = prompt("Enter the new subject name:", subject.name);
    if (newName && newName.trim()) {
      const oldName = subject.name; subject.name = newName.trim();
      data.tasks.forEach(task => { if (task.subject === oldName) task.subject = subject.name; });
      saveData(); render(); showToast("Subject renamed.");
    }
    return;
  }
  const removeSubject = event.target.closest("[data-subject-delete]");
  if (removeSubject) {
    const subject = data.subjects.find(s => s.id === Number(removeSubject.dataset.subjectDelete));
    if (!subject) return;
    if (confirm(`Delete ${subject.name}? Tasks in this subject will become General.`)) {
      data.tasks.forEach(task => { if (task.subject === subject.name) task.subject = ""; });
      data.subjects = data.subjects.filter(s => s.id !== subject.id);
      saveData(); render(); showToast("Subject deleted.");
    }
  }
});

$("#taskForm").addEventListener("submit", addTask);
$("#subjectForm").addEventListener("submit", addSubject);
$("#examForm").addEventListener("submit", addExam);
$("#quickAddBtn").addEventListener("click", () => openDialog("taskDialog"));
$("#addTaskInline").addEventListener("click", () => openDialog("taskDialog"));
$("#taskPageAdd").addEventListener("click", () => openDialog("taskDialog"));
$("#addSubjectBtn").addEventListener("click", () => openDialog("subjectDialog"));
$("#addExamBtn").addEventListener("click", () => openDialog("examDialog"));
$$("[data-close]").forEach(button => button.addEventListener("click", () => closeDialog(button.dataset.close)));
$$(".filter").forEach(button => button.addEventListener("click", () => {
  currentFilter = button.dataset.filter;
  $$(".filter").forEach(b => b.classList.toggle("active", b === button));
  renderTaskLists();
}));

function navigate(viewName) {
  $$(".view").forEach(view => view.classList.remove("active-view"));
  $("#" + viewName + "View").classList.add("active-view");
  $$(".nav-item").forEach(button => button.classList.toggle("active", button.dataset.view === viewName));
  $("#pageLabel").textContent = viewName.charAt(0).toUpperCase() + viewName.slice(1);
  $("#sidebar").classList.remove("open");
  window.scrollTo({ top: 0, behavior: "smooth" });
}
$$(".nav-item").forEach(button => button.addEventListener("click", () => navigate(button.dataset.view)));
$$("[data-goto]").forEach(button => button.addEventListener("click", () => navigate(button.dataset.goto)));
$("#menuBtn").addEventListener("click", () => $("#sidebar").classList.toggle("open"));

// Focus timer
function updateTimerDisplay() {
  const minutes = Math.floor(timerSeconds / 60).toString().padStart(2, "0");
  const seconds = (timerSeconds % 60).toString().padStart(2, "0");
  $("#timerDisplay").textContent = `${minutes}:${seconds}`;
}
function stopTimer() {
  clearInterval(timerInterval); timerInterval = null; timerRunning = false;
  $("#timerStart").textContent = "Start focus";
}
$("#timerStart").addEventListener("click", () => {
  if (timerRunning) { stopTimer(); return; }
  timerRunning = true; $("#timerStart").textContent = "Pause";
  timerInterval = setInterval(() => {
    timerSeconds--;
    updateTimerDisplay();
    if (timerSeconds <= 0) {
      stopTimer(); showToast("Focus session complete. Take a short break!");
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("Studora", { body: "Your focus session is complete." });
      }
    }
  }, 1000);
});
$("#timerReset").addEventListener("click", () => {
  stopTimer(); timerSeconds = Number($(".preset.active").dataset.minutes) * 60; updateTimerDisplay();
});
$$(".preset").forEach(button => button.addEventListener("click", () => {
  stopTimer(); $$(".preset").forEach(b => b.classList.toggle("active", b === button));
  timerSeconds = Number(button.dataset.minutes) * 60; updateTimerDisplay();
}));

// Progressive Web App installation (Android: use browser's Install/Add to Home Screen).
let installPrompt = null;
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault(); installPrompt = event; $("#installBtn").hidden = false;
});
$("#installBtn").addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt(); await installPrompt.userChoice;
  installPrompt = null; $("#installBtn").hidden = true;
});

updateToday();
render();
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(error => console.log("Offline support unavailable:", error)));
}
