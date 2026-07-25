const navButtons = document.querySelectorAll('nav button');
const sections = document.querySelectorAll('main section');

navButtons.forEach(button => {
    button.addEventListener('click', () => {

        sections.forEach(section => {
            section.classList.add('hidden');
        });

        navButtons.forEach(b => b.classList.remove('active'));
        button.classList.add('active');

        const target = button.dataset.view;
        document.getElementById('view-' + target).classList.remove('hidden');

    });
});

function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function saveToStorage(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function loadFromStorage(key) {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
}

function getSubjectById(id) {
    return subjects.find(subject => subject.id === id);
}

function populateSubjectSelects() {
    document.querySelectorAll('.subject-select').forEach(select => {
        const currentValue = select.value;
        const emptyLabel = select.dataset.emptyLabel || 'No subject';

        select.innerHTML = `<option value="">${emptyLabel}</option>` +
            subjects.map(subject => `<option value="${subject.id}">${subject.name}</option>`).join('');

        select.value = currentValue;
    });
}

const subjectForm = document.getElementById('subject-form');
const subjectsList = document.getElementById('subjects-list');
const subjectNameInput = document.getElementById('subject-name-input');
const subjectColorInput = document.getElementById('subject-color-input');
const subjects = loadFromStorage('hive_subjects');
let editingId = null;

const toggleSubjectFormBtn = document.getElementById('toggle-subject-form-btn');

toggleSubjectFormBtn.addEventListener('click', () => {
    subjectForm.classList.toggle('hidden');
});

function renderSubjects() {
    subjectsList.innerHTML = subjects.map(subject => `
        <div class="card">
            <span class="color-dot" style="background-color: ${subject.color}"></span>
            <span class="subject-name">${subject.name}</span>
            <button class="btn-icon edit-subject-btn" data-id="${subject.id}">Edit</button>
            <button class="btn-icon delete-subject-btn" data-id="${subject.id}">Delete</button>
        </div>
    `).join('');

    populateSubjectSelects();
    saveToStorage('hive_subjects', subjects);
}

subjectsList.addEventListener('click', (event) => {
    if (event.target.classList.contains('delete-subject-btn')) {
        const id = event.target.dataset.id;
        const index = subjects.findIndex(subject => subject.id === id);
        subjects.splice(index, 1);
        renderSubjects();
    }

    if (event.target.classList.contains('edit-subject-btn')) {
        const id = event.target.dataset.id;
        const subject = getSubjectById(id);

        subjectNameInput.value = subject.name;
        subjectColorInput.value = subject.color;
        editingId = id;
        subjectForm.classList.remove('hidden');
    }
});

subjectForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const nameValue = subjectNameInput.value;
    const colorValue = subjectColorInput.value;

    if (editingId !== null) {
        const subject = getSubjectById(editingId);
        subject.name = nameValue;
        subject.color = colorValue;
        editingId = null;
    } else {
        subjects.push({ id: newId(), name: nameValue, color: colorValue });
    }

    renderSubjects();
    subjectForm.reset();
    subjectForm.classList.add('hidden');
});

renderSubjects();

function todayString() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function isOverdue(task) {
    return task.dueDate && !task.done && task.dueDate < todayString();
}

const taskForm = document.getElementById('task-form');
const tasksList = document.getElementById('tasks-list');
const taskTitleInput = document.getElementById('task-title-input');
const taskSubjectInput = document.getElementById('task-subject-input');
const taskDueInput = document.getElementById('task-due-input');
const taskPriorityInput = document.getElementById('task-priority-input');
const tasks = loadFromStorage('hive_tasks');
let editingTaskId = null;
let currentFilter = 'all';

const toggleTaskFormBtn = document.getElementById('toggle-task-form-btn');

toggleTaskFormBtn.addEventListener('click', () => {
    taskForm.classList.toggle('hidden');
});

function getFilteredTasks() {
    const today = todayString();
    return tasks.filter(task => {
        if (currentFilter === 'today') return task.dueDate === today && !task.done;
        if (currentFilter === 'upcoming') return task.dueDate > today && !task.done;
        if (currentFilter === 'overdue') return isOverdue(task);
        if (currentFilter === 'done') return task.done;
        return true;
    });
}

function renderTasks() {
    const filtered = getFilteredTasks().slice().sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
    });

    tasksList.innerHTML = filtered.map(task => {
        const subject = getSubjectById(task.subjectId);
        const subjectColor = subject ? subject.color : '#999';
        const subjectName = subject ? subject.name : 'No subject';

        return `
            <div class="card task-card ${task.done ? 'done' : ''} ${isOverdue(task) ? 'overdue' : ''}" style="border-left-color: ${subjectColor}">
                <input type="checkbox" class="task-done-checkbox" data-id="${task.id}" ${task.done ? 'checked' : ''}>
                <div class="task-info">
                    <div class="task-title">${task.title}</div>
                    <div class="task-meta">${subjectName}${task.dueDate ? ' • Due ' + task.dueDate : ''} • ${task.priority}</div>
                </div>
                <button class="btn-icon edit-task-btn" data-id="${task.id}">Edit</button>
                <button class="btn-icon delete-task-btn" data-id="${task.id}">Delete</button>
            </div>
        `;
    }).join('');

    saveToStorage('hive_tasks', tasks);
    renderDashboard();
    renderCalendar();
}

document.querySelectorAll('.task-filter-btn').forEach(button => {
    button.addEventListener('click', () => {
        document.querySelectorAll('.task-filter-btn').forEach(b => b.classList.remove('active'));
        button.classList.add('active');
        currentFilter = button.dataset.filter;
        renderTasks();
    });
});

tasksList.addEventListener('click', (event) => {
    if (event.target.classList.contains('delete-task-btn')) {
        const id = event.target.dataset.id;
        const index = tasks.findIndex(task => task.id === id);
        tasks.splice(index, 1);
        renderTasks();
    }

    if (event.target.classList.contains('edit-task-btn')) {
        const id = event.target.dataset.id;
        const task = tasks.find(t => t.id === id);

        taskTitleInput.value = task.title;
        taskSubjectInput.value = task.subjectId || '';
        taskDueInput.value = task.dueDate || '';
        taskPriorityInput.value = task.priority;
        editingTaskId = id;
        taskForm.classList.remove('hidden');
    }
});

tasksList.addEventListener('change', (event) => {
    if (event.target.classList.contains('task-done-checkbox')) {
        const id = event.target.dataset.id;
        const task = tasks.find(t => t.id === id);
        task.done = event.target.checked;
        renderTasks();
    }
});

taskForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const titleValue = taskTitleInput.value;
    const subjectValue = taskSubjectInput.value || null;
    const dueValue = taskDueInput.value || null;
    const priorityValue = taskPriorityInput.value;

    if (editingTaskId !== null) {
        const task = tasks.find(t => t.id === editingTaskId);
        task.title = titleValue;
        task.subjectId = subjectValue;
        task.dueDate = dueValue;
        task.priority = priorityValue;
        editingTaskId = null;
    } else {
        tasks.push({
            id: newId(),
            title: titleValue,
            subjectId: subjectValue,
            dueDate: dueValue,
            priority: priorityValue,
            done: false
        });
    }

    renderTasks();
    taskForm.reset();
    taskForm.classList.add('hidden');
});

const dashboardDateEl = document.getElementById('dashboard-date');
const dashboardTodayList = document.getElementById('dashboard-today-list');
const dashboardOverdueList = document.getElementById('dashboard-overdue-list');
const quickAddForm = document.getElementById('quick-add-form');
const quickAddTitleInput = document.getElementById('quick-add-title-input');

function renderMiniTaskList(container, taskArray, emptyMessage) {
    if (taskArray.length === 0) {
        container.innerHTML = `<p class="empty-message">${emptyMessage}</p>`;
        return;
    }

    container.innerHTML = taskArray.map(task => {
        const subject = getSubjectById(task.subjectId);
        const subjectColor = subject ? subject.color : '#999';
        const subjectName = subject ? subject.name : 'No subject';

        return `
            <div class="mini-task" style="border-left-color: ${subjectColor}">
                ${task.title} <span class="task-meta">— ${subjectName}</span>
            </div>
        `;
    }).join('');
}

function renderDashboard() {
    const today = todayString();

    dashboardDateEl.textContent = new Date().toLocaleDateString(undefined, {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });

    const dueToday = tasks.filter(task => task.dueDate === today && !task.done);
    const overdue = tasks.filter(task => isOverdue(task));

    renderMiniTaskList(dashboardTodayList, dueToday, 'Nothing due today.');
    renderMiniTaskList(dashboardOverdueList, overdue, 'Nothing overdue.');
}

quickAddForm.addEventListener('submit', (event) => {
    event.preventDefault();

    tasks.push({
        id: newId(),
        title: quickAddTitleInput.value,
        subjectId: null,
        dueDate: todayString(),
        priority: 'med',
        done: false
    });

    renderTasks();
    quickAddForm.reset();
});

let calendarViewDate = new Date();
calendarViewDate.setDate(1);

const calendarLabel = document.getElementById('calendar-label');
const calendarGrid = document.getElementById('calendar-grid');
const calendarDayDetail = document.getElementById('calendar-day-detail');

function formatDateStr(year, month, day) {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function renderCalendar() {
    const year = calendarViewDate.getFullYear();
    const month = calendarViewDate.getMonth();

    calendarLabel.textContent = calendarViewDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = todayString();

    let html = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
        .map(day => `<div class="calendar-headcell">${day}</div>`)
        .join('');

    for (let i = 0; i < firstWeekday; i++) {
        html += `<div class="calendar-cell empty"></div>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = formatDateStr(year, month, day);
        const dayTasks = tasks.filter(task => task.dueDate === dateStr);

        const chips = dayTasks.slice(0, 3).map(task => {
            const subject = getSubjectById(task.subjectId);
            const color = subject ? subject.color : '#999';
            return `<span class="calendar-chip" style="background-color: ${color}"></span>`;
        }).join('');

        const moreLabel = dayTasks.length > 3 ? `<div class="calendar-more">+${dayTasks.length - 3}</div>` : '';

        html += `
            <div class="calendar-cell ${dateStr === today ? 'today' : ''}" data-date="${dateStr}">
                <div class="calendar-daynum">${day}</div>
                <div class="calendar-chips">${chips}</div>
                ${moreLabel}
            </div>
        `;
    }

    calendarGrid.innerHTML = html;
}

calendarGrid.addEventListener('click', (event) => {
    const cell = event.target.closest('.calendar-cell[data-date]');
    if (!cell) return;

    const dateStr = cell.dataset.date;
    const dayTasks = tasks.filter(task => task.dueDate === dateStr);

    calendarDayDetail.innerHTML = `<h3>${dateStr}</h3><div id="calendar-day-tasks"></div>`;
    renderMiniTaskList(document.getElementById('calendar-day-tasks'), dayTasks, 'No tasks due this day.');
});

document.getElementById('calendar-prev-btn').addEventListener('click', () => {
    calendarViewDate.setMonth(calendarViewDate.getMonth() - 1);
    renderCalendar();
});

document.getElementById('calendar-next-btn').addEventListener('click', () => {
    calendarViewDate.setMonth(calendarViewDate.getMonth() + 1);
    renderCalendar();
});

renderTasks();