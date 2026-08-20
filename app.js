/* =========================================
   DAILY WORKPAD v0.1
========================================= */

const STORAGE_KEY = "daily_workpad_v01";


/* =========================================
   STATE
========================================= */

let state = JSON.parse(
  localStorage.getItem(STORAGE_KEY)
) || {

  projects: [],

  note: "",

  activeProjectId: null,

  startedAt: null,

  elapsed: 0
};


/* =========================================
   HELPERS
========================================= */

const $ = (id) => document.getElementById(id);


function saveData() {

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(state)
  );

}


function todayString() {

  const d = new Date();

  return d.toISOString().slice(0, 10);

}


function prettyDate(date) {

  const d = new Date(date + "T00:00:00");

  return d.toLocaleDateString(
    undefined,
    {
      weekday: "short",
      day: "numeric",
      month: "short"
    }
  );

}


function escapeHTML(text) {

  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

}


function formatTime(seconds) {

  seconds = Math.max(
    0,
    Math.floor(seconds)
  );

  const hours =
    Math.floor(seconds / 3600);

  const minutes =
    Math.floor((seconds % 3600) / 60);

  const secs =
    seconds % 60;

  return (
    String(hours).padStart(2, "0") +
    ":" +
    String(minutes).padStart(2, "0") +
    ":" +
    String(secs).padStart(2, "0")
  );

}


/* =========================================
   TODAY HEADER
========================================= */

function updateToday() {

  const d = new Date();

  $("today").textContent =
    d.toLocaleDateString(
      undefined,
      {
        weekday: "long",
        day: "numeric",
        month: "short"
      }
    );

}


/* =========================================
   TIMER
========================================= */

function getElapsed() {

  let total = state.elapsed;

  if (state.startedAt) {

    total +=
      (Date.now() - state.startedAt) / 1000;

  }

  return total;

}


function updateTimer() {

  $("timer").textContent =
    formatTime(getElapsed());

}


function startProject(id) {

  /*
    If another project is active,
    save its current elapsed time first.
  */

  if (
    state.activeProjectId &&
    state.activeProjectId !== id
  ) {

    pauseTimer();

  }


  state.activeProjectId = id;

  state.startedAt = Date.now();

  state.elapsed = 0;

  saveData();

  render();

}


function pauseTimer() {

  if (!state.startedAt) {
    return;
  }

  state.elapsed =
    getElapsed();

  state.startedAt = null;

  saveData();

  render();

}


function stopTimer() {

  pauseTimer();

  state.activeProjectId = null;

  state.elapsed = 0;

  saveData();

  render();

}


/* =========================================
   ACTIVE PROJECT
========================================= */

function updateActiveProject() {

  const project =
    state.projects.find(
      p => p.id === state.activeProjectId
    );


  if (!project) {

    $("activeProject").textContent =
      "No active project";

    $("startMain").textContent =
      "START";

    return;

  }


  $("activeProject").textContent =
    project.title;


  if (state.startedAt) {

    $("startMain").textContent =
      "PAUSE";

  } else {

    $("startMain").textContent =
      "START";

  }

}


/* =========================================
   PROJECT LIST
========================================= */

function renderProjects() {

  const container =
    $("projects");

  container.innerHTML = "";


  /*
    Only today's projects.
  */

  const projects =
    state.projects.filter(
      p => p.date === todayString()
    );


  if (!projects.length) {

    container.innerHTML =
      `<div class="empty">
        No project yet.<br>
        Tap + to create one.
      </div>`;

    return;

  }


  projects.forEach(project => {

    const completed =
      project.tasks.filter(
        task => task.done
      ).length;


    const total =
      project.tasks.length;


    const taskHTML =
      project.tasks.map(
        (task, index) => {

          return `
            <label class="task ${
              task.done ? "done" : ""
            }">

              <input
                type="checkbox"
                data-project="${project.id}"
                data-task="${index}"
                ${task.done ? "checked" : ""}
              >

              <span>
                ${escapeHTML(task.text)}
              </span>

            </label>
          `;

        }
      ).join("");


    const isActive =
      state.activeProjectId === project.id;


    const element =
      document.createElement("div");

    element.className =
      "project";


    element.innerHTML = `

      <div class="projectName">
        ${escapeHTML(project.title)}
      </div>

      <div class="projectDescription">
        ${escapeHTML(project.description)}
      </div>

      <div class="projectDate">
        ${prettyDate(project.date)}
        · ${completed}/${total} done
      </div>

      <div class="taskGrid">
        ${taskHTML}
      </div>

      <div class="projectButtons">

        <button
          class="smallBtn dark"
          data-start="${project.id}">

          ${
            isActive
              ? "PAUSE"
              : "START"
          }

        </button>


        <button
          class="smallBtn"
          data-delete="${project.id}">

          DELETE

        </button>

      </div>
    `;


    container.appendChild(element);

  });

}


/* =========================================
   TIMELINE
========================================= */

function renderTimeline() {

  const container =
    $("timeline");

  container.innerHTML = "";


  if (!state.projects.length) {

    container.innerHTML =
      `<div class="empty">
        Your work timeline will appear here.
      </div>`;

    return;

  }


  /*
    Newest projects first.
  */

  const projects =
    [...state.projects]
      .sort(
        (a, b) =>
          b.createdAt - a.createdAt
      );


  projects.slice(0, 12).forEach(project => {

    const completed =
      project.tasks.filter(
        t => t.done
      ).length;


    const element =
      document.createElement("div");

    element.className =
      "timelineItem";


    element.innerHTML = `

      <div class="timelineDot"></div>

      <div>

        <div class="timelineTitle">
          ${escapeHTML(project.title)}
        </div>

        <div class="timelineMeta">

          ${prettyDate(project.date)}
          ·
          ${completed}/${project.tasks.length}
          tasks

        </div>

      </div>
    `;


    container.appendChild(element);

  });

}


/* =========================================
   FULL RENDER
========================================= */

function render() {

  updateToday();

  updateActiveProject();

  renderProjects();

  renderTimeline();

  updateTimer();

}


/* =========================================
   NEW PROJECT WINDOW
========================================= */

function openProjectModal() {

  $("projectModal")
    .classList.remove("hidden");

  $("projectTitle").value = "";

  $("projectDescription").value = "";


  const inputs =
    document.querySelectorAll(
      ".taskInput"
    );


  inputs.forEach(input => {

    input.value = "";

  });


  setTimeout(() => {

    $("projectTitle").focus();

  }, 100);

}


function closeModals() {

  document
    .querySelectorAll(".modal")
    .forEach(modal => {

      modal.classList.add("hidden");

    });

}


/* =========================================
   CREATE PROJECT
========================================= */

function createProject() {

  const title =
    $("projectTitle")
      .value
      .trim();


  if (!title) {

    alert(
      "Please enter a project title."
    );

    return;

  }


  const description =
    $("projectDescription")
      .value
      .trim();


  const inputs =
    [...document.querySelectorAll(
      ".taskInput"
    )];


  const tasks =
    inputs
      .map(input =>
        input.value.trim()
      )
      .filter(text => text.length > 0)
      .map(text => ({
        text: text,
        done: false
      }));


  const project = {

    id:
      Date.now().toString(),

    title:

      title,

    description:

      description,

    date:

      todayString(),

    tasks:

      tasks,

    createdAt:

      Date.now()

  };


  state.projects.unshift(
    project
  );


  saveData();

  closeModals();

  render();

}


/* =========================================
   TASK CHECKBOX
========================================= */

function handleTaskChange(event) {

  const checkbox =
    event.target;


  if (
    !checkbox.matches(
      "input[type='checkbox'][data-project]"
    )
  ) {

    return;

  }


  const project =
    state.projects.find(
      p =>
        p.id ===
        checkbox.dataset.project
    );


  if (!project) {
    return;
  }


  const index =
    Number(
      checkbox.dataset.task
    );


  if (!project.tasks[index]) {
    return;
  }


  project.tasks[index].done =
    checkbox.checked;


  saveData();

  render();

}


/* =========================================
   DELETE PROJECT
========================================= */

function deleteProject(id) {

  const project =
    state.projects.find(
      p => p.id === id
    );


  if (!project) {
    return;
  }


  const ok =
    confirm(
      "Delete project \"" +
      project.title +
      "\"?"
    );


  if (!ok) {
    return;
  }


  if (
    state.activeProjectId === id
  ) {

    state.activeProjectId =
      null;

    state.startedAt =
      null;

    state.elapsed =
      0;

  }


  state.projects =
    state.projects.filter(
      p => p.id !== id
    );


  saveData();

  render();

}


/* =========================================
   CALENDAR
========================================= */

function openCalendar() {

  $("calendarModal")
    .classList.remove("hidden");


  $("calendarDate").value =
    todayString();


  renderCalendar();

}


function renderCalendar() {

  const selected =
    $("calendarDate").value;


  const container =
    $("calendarList");


  container.innerHTML = "";


  const projects =
    state.projects.filter(
      p => p.date === selected
    );


  if (!projects.length) {

    container.innerHTML =
      `<div class="empty">
        Nothing planned for this date.
      </div>`;

    return;

  }


  projects.forEach(project => {

    const completed =
      project.tasks.filter(
        t => t.done
      ).length;


    const element =
      document.createElement("div");


    element.className =
      "calendarItem";


    element.innerHTML = `

      <div class="calendarItemTitle">
        ${escapeHTML(project.title)}
      </div>

      <div class="calendarItemMeta">

        ${completed}/${project.tasks.length}
        tasks completed

      </div>

    `;


    container.appendChild(element);

  });

}


/* =========================================
   QUICK NOTE
========================================= */

function loadNote() {

  $("note").value =
    state.note || "";

}


function saveNote() {

  state.note =
    $("note").value;


  saveData();


  const button =
    $("saveNote");


  button.textContent =
    "Saved";


  setTimeout(() => {

    button.textContent =
      "Save";

  }, 1000);

}


/* =========================================
   MAIN START BUTTON
========================================= */

function mainStartButton() {

  /*
    No active project:
    automatically use today's
    first project.
  */

  if (!state.activeProjectId) {

    const project =
      state.projects.find(
        p => p.date === todayString()
      );


    if (!project) {

      openProjectModal();

      return;

    }


    startProject(
      project.id
    );

    return;

  }


  /*
    Active project.
  */

  if (state.startedAt) {

    pauseTimer();

  } else {

    state.startedAt =
      Date.now();

    saveData();

    render();

  }

}


/* =========================================
   CLICK HANDLER
========================================= */

document.addEventListener(
  "click",
  function(event) {


    const startButton =
      event.target.closest(
        "[data-start]"
      );


    if (startButton) {

      const id =
        startButton.dataset.start;


      if (
        state.activeProjectId === id
      ) {

        if (state.startedAt) {

          pauseTimer();

        } else {

          state.startedAt =
            Date.now();

          saveData();

          render();

        }

      } else {

        startProject(id);

      }

      return;

    }


    const deleteButton =
      event.target.closest(
        "[data-delete]"
      );


    if (deleteButton) {

      deleteProject(
        deleteButton.dataset.delete
      );

      return;

    }

  }
);


/* =========================================
   EVENTS
========================================= */

$("addBtn").onclick =
  openProjectModal;


$("navNew").onclick =
  openProjectModal;


$("createProject").onclick =
  createProject;


$("startMain").onclick =
  mainStartButton;


$("saveNote").onclick =
  saveNote;


$("calendarBtn").onclick =
  openCalendar;


$("navCalendar").onclick =
  openCalendar;


$("calendarDate").onchange =
  renderCalendar;


document.addEventListener(
  "change",
  handleTaskChange
);


document
  .querySelectorAll(".closeBtn")
  .forEach(button => {

    button.onclick =
      closeModals;

  });


/*
  Tap outside bottom sheet
  to close.
*/

document
  .querySelectorAll(".modal")
  .forEach(modal => {

    modal.addEventListener(
      "click",
      function(event) {

        if (
          event.target === modal
        ) {

          closeModals();

        }

      }
    );

  });


/* =========================================
   TIMER LOOP
========================================= */

setInterval(
  updateTimer,
  500
);


/* =========================================
   START
========================================= */

loadNote();

render();