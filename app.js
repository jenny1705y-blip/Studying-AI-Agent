const STORAGE_KEY = "pulseplan-phase1";

const demoState = {
  profile: {
    studentName: "Yuna",
    focusHours: 4,
    studyStart: "16:00",
  },
  exams: [
    { id: crypto.randomUUID(), subject: "Math", title: "Unit 3 Midterm", date: offsetDate(3) },
    { id: crypto.randomUUID(), subject: "Biology", title: "Cell Systems Quiz", date: offsetDate(6) },
  ],
  tasks: [
    {
      id: crypto.randomUUID(),
      subject: "Math",
      title: "Practice 20 quadratic questions",
      estimateMinutes: 75,
      actualMinutes: null,
      priority: "high",
      dueDate: offsetDate(2),
      completed: false,
      completedAt: null,
    },
    {
      id: crypto.randomUUID(),
      subject: "Biology",
      title: "Rewrite ATP and respiration summary",
      estimateMinutes: 50,
      actualMinutes: 60,
      priority: "medium",
      dueDate: offsetDate(-1),
      completed: true,
      completedAt: offsetDateTime(-2),
    },
    {
      id: crypto.randomUUID(),
      subject: "English",
      title: "Annotate persuasive speech examples",
      estimateMinutes: 45,
      actualMinutes: null,
      priority: "medium",
      dueDate: offsetDate(0),
      completed: false,
      completedAt: null,
    },
    {
      id: crypto.randomUUID(),
      subject: "Chemistry",
      title: "Memorize ionic bonding flashcards",
      estimateMinutes: 30,
      actualMinutes: 25,
      priority: "low",
      dueDate: offsetDate(-5),
      completed: true,
      completedAt: offsetDateTime(-7),
    },
  ],
  plans: [],
};

let state = loadState();

const dom = {
  profileForm: document.querySelector("#profile-form"),
  examForm: document.querySelector("#exam-form"),
  taskForm: document.querySelector("#task-form"),
  generatePlanBtn: document.querySelector("#generate-plan-btn"),
  resetDemoBtn: document.querySelector("#reset-demo-btn"),
  todaySummary: document.querySelector("#today-summary"),
  examCount: document.querySelector("#exam-count"),
  carryoverCount: document.querySelector("#carryover-count"),
  reviewCount: document.querySelector("#review-count"),
  accuracyRate: document.querySelector("#accuracy-rate"),
  examList: document.querySelector("#exam-list"),
  taskList: document.querySelector("#task-list"),
  planList: document.querySelector("#plan-list"),
  reviewList: document.querySelector("#review-list"),
  taskTemplate: document.querySelector("#task-item-template"),
  planTemplate: document.querySelector("#plan-item-template"),
  reviewTemplate: document.querySelector("#review-item-template"),
  studentName: document.querySelector("#student-name"),
  focusHours: document.querySelector("#focus-hours"),
  studyStart: document.querySelector("#study-start"),
};

hydrateForms();
render();

dom.profileForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);

  state.profile = {
    studentName: String(formData.get("studentName")).trim(),
    focusHours: Number(formData.get("focusHours")),
    studyStart: String(formData.get("studyStart")),
  };

  persistAndRender();
});

dom.examForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);

  state.exams.unshift({
    id: crypto.randomUUID(),
    subject: String(formData.get("subject")).trim(),
    title: String(formData.get("title")).trim(),
    date: String(formData.get("date")),
  });

  event.currentTarget.reset();
  persistAndRender();
});

dom.taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);

  state.tasks.unshift({
    id: crypto.randomUUID(),
    subject: String(formData.get("subject")).trim(),
    title: String(formData.get("title")).trim(),
    estimateMinutes: Number(formData.get("estimateMinutes")),
    actualMinutes: null,
    priority: String(formData.get("priority")),
    dueDate: String(formData.get("dueDate")),
    completed: false,
    completedAt: null,
  });

  event.currentTarget.reset();
  persistAndRender();
});

dom.generatePlanBtn.addEventListener("click", () => {
  state.plans = buildStudyPlan(state);
  persistAndRender();
});

dom.resetDemoBtn.addEventListener("click", () => {
  state = structuredClone(demoState);
  persistAndRender();
  hydrateForms();
});

function render() {
  const tasks = getSortedTasks(state.tasks);
  const activeTasks = tasks.filter((task) => !task.completed);
  const reviewItems = buildReviewQueue(state.tasks);
  const accuracy = calculateAccuracy(state.tasks);

  renderTodaySummary(activeTasks, reviewItems);
  renderStats(activeTasks, reviewItems, accuracy);
  renderExams(state.exams);
  renderTasks(activeTasks);
  renderPlan(state.plans);
  renderReview(reviewItems);
}

function renderTodaySummary(activeTasks, reviewItems) {
  const overdueCount = activeTasks.filter((task) => isPastDate(task.dueDate)).length;
  const totalMinutes = activeTasks.reduce((sum, task) => sum + task.estimateMinutes, 0);
  const greetingName = state.profile.studentName || "Student";

  dom.todaySummary.innerHTML = `
    <div>
      <strong>${greetingName}</strong>
      <span>${formatTodayLabel()} study overview</span>
    </div>
    <div>
      <strong>${Math.round(totalMinutes / 60 * 10) / 10}h</strong>
      <span>estimated workload still open</span>
    </div>
    <div>
      <strong>${overdueCount}</strong>
      <span>tasks need carry-over attention</span>
    </div>
    <div>
      <strong>${reviewItems.length}</strong>
      <span>review prompts are ready before new study sessions</span>
    </div>
  `;
}

function renderStats(activeTasks, reviewItems, accuracy) {
  dom.examCount.textContent = String(state.exams.length);
  dom.carryoverCount.textContent = String(activeTasks.filter((task) => isPastDate(task.dueDate)).length);
  dom.reviewCount.textContent = String(reviewItems.length);
  dom.accuracyRate.textContent = `${accuracy}%`;
}

function renderTasks(tasks) {
  if (!tasks.length) {
    dom.taskList.innerHTML = `<p>No open tasks yet. Add your first study task to begin building the planner.</p>`;
    dom.taskList.classList.add("empty-state");
    return;
  }

  dom.taskList.classList.remove("empty-state");
  dom.taskList.innerHTML = "";

  tasks.forEach((task) => {
    const fragment = dom.taskTemplate.content.cloneNode(true);
    const root = fragment.querySelector(".list-item");
    const title = fragment.querySelector("h3");
    const pill = fragment.querySelector(".pill");
    const meta = fragment.querySelector(".item-meta");
    const subtext = fragment.querySelector(".item-subtext");
    const completeBtn = fragment.querySelector(".complete-task-btn");
    const logTimeBtn = fragment.querySelector(".log-time-btn");

    title.textContent = `${task.subject} · ${task.title}`;
    pill.textContent = isPastDate(task.dueDate) ? "Carry-over" : priorityLabel(task.priority);
    meta.textContent = `Due ${formatDate(task.dueDate)} · Estimated ${task.estimateMinutes} min`;
    subtext.textContent = isPastDate(task.dueDate)
      ? "This task is overdue and should be pulled into today's plan first."
      : "This task is queued for planning and can inform the generated daily schedule.";

    completeBtn.addEventListener("click", () => {
      markTaskComplete(task.id);
    });

    logTimeBtn.addEventListener("click", () => {
      const answer = window.prompt("How many minutes did this task actually take?", task.estimateMinutes);
      if (!answer) return;
      const actualMinutes = Number(answer);
      if (Number.isNaN(actualMinutes) || actualMinutes <= 0) return;
      logActualTime(task.id, actualMinutes);
    });

    root.dataset.taskId = task.id;
    dom.taskList.appendChild(fragment);
  });
}

function renderExams(exams) {
  if (!exams.length) {
    dom.examList.innerHTML = `<p>No exams yet. Add an exam so the planner can prioritize what is actually urgent.</p>`;
    dom.examList.classList.add("empty-state");
    return;
  }

  dom.examList.classList.remove("empty-state");
  dom.examList.innerHTML = "";

  [...exams]
    .sort((left, right) => new Date(left.date) - new Date(right.date))
    .forEach((exam) => {
      const fragment = dom.reviewTemplate.content.cloneNode(true);
      fragment.querySelector("h3").textContent = `${exam.subject} · ${exam.title}`;
      fragment.querySelector(".review-pill").textContent = daysUntilLabel(exam.date);
      fragment.querySelector(".item-meta").textContent = `Scheduled for ${formatDate(exam.date)}`;
      fragment.querySelector(".item-subtext").textContent = "Nearby exam dates raise the urgency of related study blocks.";
      dom.examList.appendChild(fragment);
    });
}

function renderPlan(plans) {
  if (!plans.length) {
    dom.planList.innerHTML = `<p>Generate today's study plan to turn your tasks into an order you can actually follow.</p>`;
    dom.planList.classList.add("empty-state");
    return;
  }

  dom.planList.classList.remove("empty-state");
  dom.planList.innerHTML = "";

  plans.forEach((plan) => {
    const fragment = dom.planTemplate.content.cloneNode(true);
    fragment.querySelector("h3").textContent = plan.title;
    fragment.querySelector(".plan-pill").textContent = `${plan.blockMinutes} min`;
    fragment.querySelector(".item-meta").textContent = `${plan.start} - ${plan.end}`;
    fragment.querySelector(".item-subtext").textContent = plan.reason;
    dom.planList.appendChild(fragment);
  });
}

function renderReview(reviewItems) {
  if (!reviewItems.length) {
    dom.reviewList.innerHTML = `<p>No review items are due yet. Completed tasks with actual study history will appear here.</p>`;
    dom.reviewList.classList.add("empty-state");
    return;
  }

  dom.reviewList.classList.remove("empty-state");
  dom.reviewList.innerHTML = "";

  reviewItems.forEach((item) => {
    const fragment = dom.reviewTemplate.content.cloneNode(true);
    fragment.querySelector("h3").textContent = `${item.subject} · ${item.title}`;
    fragment.querySelector(".review-pill").textContent = `${item.stage} review`;
    fragment.querySelector(".item-meta").textContent = `Due now · Based on completion from ${formatDate(item.completedAt)}`;
    fragment.querySelector(".item-subtext").textContent = "Use this as a short warm-up quiz or recap before starting a new timer.";
    dom.reviewList.appendChild(fragment);
  });
}

function markTaskComplete(taskId) {
  state.tasks = state.tasks.map((task) => (
    task.id === taskId
      ? { ...task, completed: true, completedAt: new Date().toISOString() }
      : task
  ));
  persistAndRender();
}

function logActualTime(taskId, actualMinutes) {
  state.tasks = state.tasks.map((task) => (
    task.id === taskId ? { ...task, actualMinutes } : task
  ));
  persistAndRender();
}

function buildStudyPlan(currentState) {
  const activeTasks = getSortedTasks(currentState.tasks).filter((task) => !task.completed);
  const reviewItems = buildReviewQueue(currentState.tasks);
  const focusMinutes = Math.round((currentState.profile.focusHours || 4) * 60);
  const plan = [];
  let cursor = currentState.profile.studyStart || "16:00";
  let remainingMinutes = focusMinutes;

  reviewItems.slice(0, 2).forEach((item) => {
    const blockMinutes = 15;
    if (remainingMinutes < blockMinutes) return;
    plan.push({
      title: `Review: ${item.subject} · ${item.title}`,
      blockMinutes,
      start: cursor,
      end: addMinutes(cursor, blockMinutes),
      reason: `Spaced repetition checkpoint from your ${item.stage.toLowerCase()} review cycle.`,
    });
    cursor = addMinutes(cursor, blockMinutes);
    remainingMinutes -= blockMinutes;
  });

  for (const task of activeTasks) {
    if (remainingMinutes <= 0) break;
    const blockMinutes = Math.min(task.estimateMinutes, remainingMinutes);
    const urgency = isPastDate(task.dueDate)
      ? "Overdue task moved to the front of the queue."
      : `Timed against the ${formatDate(task.dueDate)} due date and ${priorityLabel(task.priority).toLowerCase()} priority.`;

    plan.push({
      title: `${task.subject} · ${task.title}`,
      blockMinutes,
      start: cursor,
      end: addMinutes(cursor, blockMinutes),
      reason: urgency,
    });

    cursor = addMinutes(cursor, blockMinutes);
    remainingMinutes -= blockMinutes;
  }

  if (!plan.length) {
    plan.push({
      title: "Reflection block",
      blockMinutes: 20,
      start: cursor,
      end: addMinutes(cursor, 20),
      reason: "No open tasks were found, so use today to review notes and prepare upcoming materials.",
    });
  }

  return plan;
}

function buildReviewQueue(tasks) {
  const reviewOffsets = [
    { label: "2-day", days: 2 },
    { label: "7-day", days: 7 },
    { label: "21-day", days: 21 },
  ];

  const now = new Date();
  return tasks
    .filter((task) => task.completed && task.completedAt)
    .flatMap((task) => reviewOffsets.map((offset) => {
      const dueAt = new Date(task.completedAt);
      dueAt.setDate(dueAt.getDate() + offset.days);
      return dueAt <= now
        ? {
            id: `${task.id}-${offset.days}`,
            subject: task.subject,
            title: task.title,
            stage: offset.label,
            completedAt: task.completedAt,
          }
        : null;
    }))
    .filter(Boolean)
    .sort((left, right) => new Date(left.completedAt) - new Date(right.completedAt));
}

function getSortedTasks(tasks) {
  const priorityWeight = { high: 0, medium: 1, low: 2 };
  return [...tasks].sort((left, right) => {
    const overdueDifference = Number(isPastDate(left.dueDate)) - Number(isPastDate(right.dueDate));
    if (overdueDifference !== 0) return overdueDifference * -1;

    const dateDiff = new Date(left.dueDate) - new Date(right.dueDate);
    if (dateDiff !== 0) return dateDiff;

    return priorityWeight[left.priority] - priorityWeight[right.priority];
  });
}

function calculateAccuracy(tasks) {
  const completedWithActual = tasks.filter((task) => task.completed && task.actualMinutes);
  if (!completedWithActual.length) return 0;

  const averageError = completedWithActual.reduce((sum, task) => {
    const delta = Math.abs(task.estimateMinutes - task.actualMinutes) / task.estimateMinutes;
    return sum + delta;
  }, 0) / completedWithActual.length;

  return Math.max(0, Math.round((1 - averageError) * 100));
}

function hydrateForms() {
  dom.studentName.value = state.profile.studentName || "";
  dom.focusHours.value = state.profile.focusHours || 4;
  dom.studyStart.value = state.profile.studyStart || "16:00";
}

function persistAndRender() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  render();
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : structuredClone(demoState);
  } catch {
    return structuredClone(demoState);
  }
}

function offsetDate(days) {
  const value = new Date();
  value.setDate(value.getDate() + days);
  return value.toISOString().slice(0, 10);
}

function offsetDateTime(days) {
  const value = new Date();
  value.setDate(value.getDate() + days);
  return value.toISOString();
}

function isPastDate(dateString) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateString);
  target.setHours(0, 0, 0, 0);
  return target < today;
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(dateString));
}

function formatTodayLabel() {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(new Date());
}

function addMinutes(timeString, minutesToAdd) {
  const [hours, minutes] = timeString.split(":").map(Number);
  const result = new Date();
  result.setHours(hours, minutes + minutesToAdd, 0, 0);
  return result.toTimeString().slice(0, 5);
}

function priorityLabel(priority) {
  return `${priority.charAt(0).toUpperCase()}${priority.slice(1)} priority`;
}

function daysUntilLabel(dateString) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateString);
  target.setHours(0, 0, 0, 0);
  const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return "Past";
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "1 day left";
  return `${diffDays} days left`;
}
