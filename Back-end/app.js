/* ===== UTILITIES ===== */

function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function save(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function load(key) {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
}

function todayString() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function dateStr(y, m, d) {
    return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function dayName(dateString) {
    return new Date(dateString + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'long' });
}

function formatTime12(t) {
    if (!t) return '';
    const [h, m] = t.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hr = h % 12 || 12;
    return `${hr}:${String(m).padStart(2, '0')} ${ampm}`;
}

function escHtml(s) {
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
}

function isOverdue(task) {
    return task.dueDate && !task.done && task.dueDate < todayString();
}

/* ===== DATA ===== */

const subjects = load('hive_subjects');
const tasks = load('hive_tasks');
const scheduleEntries = load('hive_schedule');
const notes = load('hive_notes');
const events = load('hive_events');
const completionDates = new Set(load('hive_completion_dates'));

function getSubject(id) {
    return subjects.find(s => s.id === id);
}

function subjectColor(id) {
    const s = getSubject(id);
    return s ? s.color : '#666';
}

function subjectName(id) {
    const s = getSubject(id);
    return s ? s.name : 'No subject';
}

function saveAll() {
    save('hive_subjects', subjects);
    save('hive_tasks', tasks);
    save('hive_schedule', scheduleEntries);
    save('hive_notes', notes);
    save('hive_events', events);
    save('hive_completion_dates', [...completionDates]);
}

/* ===== NAVIGATION ===== */

const navButtons = document.querySelectorAll('nav button');
const sections = document.querySelectorAll('main > section');

navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        sections.forEach(s => s.classList.add('hidden'));
        navButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('view-' + btn.dataset.view).classList.remove('hidden');
    });
});

/* ===== SUBJECT SELECTS ===== */

function populateSubjectSelects() {
    document.querySelectorAll('.subject-select').forEach(sel => {
        const val = sel.value;
        const label = sel.dataset.emptyLabel || 'No subject';
        sel.innerHTML = `<option value="">${escHtml(label)}</option>` +
            subjects.map(s => `<option value="${s.id}">${escHtml(s.name)}</option>`).join('');
        sel.value = val;
    });
}

/* ===== SUBJECTS ===== */

const SUBJECT_COLORS = [
    '#4f8ef7', '#e06c75', '#98c379', '#d19a66', '#c678dd',
    '#56b6c2', '#e5c07b', '#be5046', '#61afef', '#f472b6',
    '#a78bfa', '#34d399', '#fb923c', '#38bdf8', '#f87171'
];

const subjectForm = document.getElementById('subject-form');
const subjectModal = document.getElementById('subject-modal');
const subjectsGrid = document.getElementById('subjects-grid');
const subjectsEmpty = document.getElementById('subjects-empty');
const subjectNameInput = document.getElementById('subject-name-input');
const swatchesContainer = document.getElementById('color-swatches');
const previewDot = document.getElementById('preview-dot');
const previewName = document.getElementById('preview-name');
const subjectColorPreview = document.getElementById('subject-color-preview');
let editingSubjectId = null;
let selectedColor = SUBJECT_COLORS[0];

function initColorSwatches() {
    swatchesContainer.innerHTML = SUBJECT_COLORS.map(c =>
        `<div class="color-swatch" data-color="${c}" style="background:${c}"></div>`
    ).join('');
}

initColorSwatches();

function selectSwatch(color) {
    selectedColor = color;
    swatchesContainer.querySelectorAll('.color-swatch').forEach(sw => {
        sw.classList.toggle('selected', sw.dataset.color === color);
    });
    previewDot.style.background = color;
    subjectColorPreview.style.borderLeftColor = color;
}

swatchesContainer.addEventListener('click', e => {
    const sw = e.target.closest('.color-swatch');
    if (sw) selectSwatch(sw.dataset.color);
});

subjectNameInput.addEventListener('input', () => {
    previewName.textContent = subjectNameInput.value || 'Subject Name';
});

function openSubjectModal(subjectId) {
    editingSubjectId = subjectId || null;
    if (subjectId) {
        const s = getSubject(subjectId);
        subjectNameInput.value = s.name;
        selectSwatch(s.color);
        previewName.textContent = s.name;
        document.getElementById('subject-modal-title').textContent = 'Edit Subject';
        document.getElementById('subject-save-btn').textContent = 'Save Changes';
    } else {
        subjectForm.reset();
        selectSwatch(SUBJECT_COLORS[Math.floor(Math.random() * SUBJECT_COLORS.length)]);
        previewName.textContent = 'Subject Name';
        document.getElementById('subject-modal-title').textContent = 'Add Subject';
        document.getElementById('subject-save-btn').textContent = 'Add Subject';
    }
    subjectModal.classList.remove('hidden');
    subjectNameInput.focus();
}

function closeSubjectModal() {
    subjectModal.classList.add('hidden');
    editingSubjectId = null;
}

document.getElementById('add-subject-btn').addEventListener('click', () => openSubjectModal());
document.getElementById('subject-modal-close').addEventListener('click', closeSubjectModal);
document.getElementById('subject-cancel-btn').addEventListener('click', closeSubjectModal);

subjectModal.addEventListener('click', e => {
    if (e.target === subjectModal) closeSubjectModal();
});

function subjectStats(id) {
    const noteCount = notes.filter(n => n.subjectId === id).length;
    const taskCount = tasks.filter(t => t.subjectId === id).length;
    const classCount = scheduleEntries.filter(e => e.subjectId === id).length;
    return { noteCount, taskCount, classCount };
}

function renderSubjects() {
    const hasSubjects = subjects.length > 0;
    subjectsGrid.classList.toggle('hidden', !hasSubjects);
    subjectsEmpty.classList.toggle('hidden', hasSubjects);

    subjectsGrid.innerHTML = subjects.map(s => {
        const stats = subjectStats(s.id);
        return `
        <div class="subject-card" style="border-left-color:${s.color}" data-id="${s.id}">
            <div class="subject-card-top">
                <span class="subject-card-dot" style="background:${s.color}"></span>
                <span class="subject-card-name">${escHtml(s.name)}</span>
                <div class="subject-card-actions">
                    <button class="subject-card-btn edit" data-id="${s.id}">Edit</button>
                    <button class="subject-card-btn delete" data-id="${s.id}">Delete</button>
                </div>
            </div>
            <div class="subject-card-stats">
                <span class="subject-card-stat">${stats.noteCount} note${stats.noteCount !== 1 ? 's' : ''}</span>
                <span class="subject-card-stat">${stats.taskCount} task${stats.taskCount !== 1 ? 's' : ''}</span>
                <span class="subject-card-stat">${stats.classCount} class${stats.classCount !== 1 ? 'es' : ''}</span>
            </div>
        </div>`;
    }).join('');

    populateSubjectSelects();
    save('hive_subjects', subjects);
}

subjectsGrid.addEventListener('click', e => {
    const btn = e.target.closest('.subject-card-btn');
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.classList.contains('delete')) {
        subjects.splice(subjects.findIndex(s => s.id === id), 1);
        renderSubjects();
    }
    if (btn.classList.contains('edit')) {
        openSubjectModal(id);
    }
});

subjectForm.addEventListener('submit', e => {
    e.preventDefault();
    if (editingSubjectId) {
        const s = getSubject(editingSubjectId);
        s.name = subjectNameInput.value;
        s.color = selectedColor;
    } else {
        subjects.push({ id: newId(), name: subjectNameInput.value, color: selectedColor });
    }
    renderSubjects();
    closeSubjectModal();
});

/* ===== TASKS ===== */

const taskForm = document.getElementById('task-form');
const tasksList = document.getElementById('tasks-list');
const taskTitleInput = document.getElementById('task-title-input');
const taskSubjectInput = document.getElementById('task-subject-input');
const taskDueInput = document.getElementById('task-due-input');
const taskPriorityInput = document.getElementById('task-priority-input');
let editingTaskId = null;
let currentFilter = 'all';

document.getElementById('toggle-task-form-btn').addEventListener('click', () => {
    taskForm.classList.toggle('hidden');
});

function getFilteredTasks() {
    const today = todayString();
    return tasks.filter(t => {
        if (currentFilter === 'today') return t.dueDate === today && !t.done;
        if (currentFilter === 'upcoming') return t.dueDate > today && !t.done;
        if (currentFilter === 'overdue') return isOverdue(t);
        if (currentFilter === 'done') return t.done;
        return true;
    });
}

function renderTasks() {
    const filtered = getFilteredTasks().sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
    });

    tasksList.innerHTML = filtered.map(t => `
        <div class="card task-card ${t.done ? 'done' : ''} ${isOverdue(t) ? 'overdue' : ''}" style="border-left-color:${subjectColor(t.subjectId)}">
            <input type="checkbox" class="task-done-checkbox" data-id="${t.id}" ${t.done ? 'checked' : ''}>
            <div class="task-info">
                <div class="task-title">${escHtml(t.title)}</div>
                <div class="task-meta">${escHtml(subjectName(t.subjectId))}${t.dueDate ? ' &middot; Due ' + t.dueDate : ''} &middot; ${t.priority}</div>
            </div>
            <button class="btn-icon edit-task-btn" data-id="${t.id}">Edit</button>
            <button class="btn-icon delete-task-btn" data-id="${t.id}">Delete</button>
        </div>
    `).join('');

    save('hive_tasks', tasks);
    renderDashboard();
    renderCalendar();
}

document.querySelectorAll('.task-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.task-filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderTasks();
    });
});

tasksList.addEventListener('click', e => {
    const id = e.target.dataset.id;
    if (e.target.classList.contains('delete-task-btn')) {
        tasks.splice(tasks.findIndex(t => t.id === id), 1);
        renderTasks();
    }
    if (e.target.classList.contains('edit-task-btn')) {
        const t = tasks.find(t => t.id === id);
        taskTitleInput.value = t.title;
        taskSubjectInput.value = t.subjectId || '';
        taskDueInput.value = t.dueDate || '';
        taskPriorityInput.value = t.priority;
        editingTaskId = id;
        taskForm.classList.remove('hidden');
    }
});

tasksList.addEventListener('change', e => {
    if (e.target.classList.contains('task-done-checkbox')) {
        const t = tasks.find(t => t.id === e.target.dataset.id);
        t.done = e.target.checked;
        if (t.done) {
            completionDates.add(todayString());
            save('hive_completion_dates', [...completionDates]);
        }
        renderTasks();
    }
});

taskForm.addEventListener('submit', e => {
    e.preventDefault();
    if (editingTaskId) {
        const t = tasks.find(t => t.id === editingTaskId);
        t.title = taskTitleInput.value;
        t.subjectId = taskSubjectInput.value || null;
        t.dueDate = taskDueInput.value || null;
        t.priority = taskPriorityInput.value;
        editingTaskId = null;
    } else {
        tasks.push({
            id: newId(),
            title: taskTitleInput.value,
            subjectId: taskSubjectInput.value || null,
            dueDate: taskDueInput.value || null,
            priority: taskPriorityInput.value,
            done: false
        });
    }
    renderTasks();
    taskForm.reset();
    taskForm.classList.add('hidden');
});

/* ===== QUICK ADD (Dashboard) ===== */

const quickAddForm = document.getElementById('quick-add-form');
quickAddForm.addEventListener('submit', e => {
    e.preventDefault();
    tasks.push({
        id: newId(),
        title: document.getElementById('quick-add-title-input').value,
        subjectId: null,
        dueDate: todayString(),
        priority: 'med',
        done: false
    });
    renderTasks();
    quickAddForm.reset();
});

/* ===== STREAKS ===== */

function calculateStreak() {
    if (completionDates.size === 0) return 0;

    const sorted = [...completionDates].sort().reverse();
    const today = todayString();

    if (sorted[0] !== today) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
        if (sorted[0] !== yStr) return 0;
    }

    let streak = 1;
    let cursor = new Date(sorted[0] + 'T00:00:00');

    for (let i = 1; i < sorted.length; i++) {
        cursor.setDate(cursor.getDate() - 1);
        const expected = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
        if (sorted[i] === expected) {
            streak++;
        } else {
            break;
        }
    }
    return streak;
}

/* ===== DASHBOARD ===== */

function renderDashboard() {
    const today = todayString();

    document.getElementById('dashboard-date').textContent =
        new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    document.getElementById('stat-streak').textContent = calculateStreak();

    const doneCount = tasks.filter(t => t.done).length;
    document.getElementById('stat-done').textContent = doneCount;

    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    const weekStart = `${startOfWeek.getFullYear()}-${String(startOfWeek.getMonth() + 1).padStart(2, '0')}-${String(startOfWeek.getDate()).padStart(2, '0')}`;
    const weekDone = tasks.filter(t => t.done && t.doneDate && t.doneDate >= weekStart).length;
    const recentDone = [...completionDates].filter(d => d >= weekStart).length;
    document.getElementById('stat-week').textContent = weekDone || recentDone;

    const totalNonFuture = tasks.filter(t => !t.dueDate || t.dueDate <= today).length;
    const rate = totalNonFuture > 0 ? Math.round((doneCount / totalNonFuture) * 100) : 0;
    document.getElementById('stat-rate').textContent = rate + '%';

    renderWeekDots();

    const dueToday = tasks.filter(t => t.dueDate === today && !t.done);
    const overdue = tasks.filter(t => isOverdue(t));

    renderMiniTasks(document.getElementById('dashboard-today-list'), dueToday, 'Nothing due today.');
    renderMiniTasks(document.getElementById('dashboard-overdue-list'), overdue, 'All caught up!');

    renderDashboardClasses();
    renderDashboardUpcoming();
}

function renderWeekDots() {
    const container = document.getElementById('week-dots');
    const dayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const now = new Date();
    const todayDow = now.getDay();

    let html = '';
    for (let i = 0; i < 7; i++) {
        const d = new Date(now);
        d.setDate(d.getDate() - todayDow + i);
        const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const active = completionDates.has(ds) ? 'active' : '';
        const isToday = i === todayDow ? 'today' : '';
        html += `<div class="week-dot">
            <div class="week-dot-circle ${active} ${isToday}"></div>
            <span class="week-dot-label">${dayLabels[i]}</span>
        </div>`;
    }
    container.innerHTML = html;
}

function renderMiniTasks(container, arr, emptyMsg) {
    if (arr.length === 0) {
        container.innerHTML = `<p class="empty-message">${emptyMsg}</p>`;
        return;
    }
    container.innerHTML = arr.map(t => `
        <div class="mini-task" style="border-left-color:${subjectColor(t.subjectId)}">
            ${escHtml(t.title)} <span class="task-meta">&mdash; ${escHtml(subjectName(t.subjectId))}</span>
        </div>
    `).join('');
}

function renderDashboardClasses() {
    const container = document.getElementById('dashboard-classes-list');
    const todayDay = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    const todayClasses = scheduleEntries
        .filter(e => e.day === todayDay)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

    if (todayClasses.length === 0) {
        container.innerHTML = '<p class="empty-message">No classes today.</p>';
        return;
    }

    container.innerHTML = todayClasses.map(c => `
        <div class="mini-class" style="border-left-color:${subjectColor(c.subjectId)}">
            <strong>${formatTime12(c.startTime)}</strong> &mdash; ${escHtml(subjectName(c.subjectId))}
            ${c.room ? `<span class="task-meta"> (${escHtml(c.room)})</span>` : ''}
        </div>
    `).join('');
}

function renderDashboardUpcoming() {
    const container = document.getElementById('dashboard-upcoming-list');
    const today = todayString();
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    const nextWeekStr = `${nextWeek.getFullYear()}-${String(nextWeek.getMonth() + 1).padStart(2, '0')}-${String(nextWeek.getDate()).padStart(2, '0')}`;

    const upcoming = events
        .filter(ev => ev.date >= today && ev.date <= nextWeekStr)
        .sort((a, b) => a.date.localeCompare(b.date));

    if (upcoming.length === 0) {
        container.innerHTML = '<p class="empty-message">No upcoming events.</p>';
        return;
    }

    container.innerHTML = upcoming.map(ev => `
        <div class="mini-event" style="border-left-color:${subjectColor(ev.subjectId)}">
            ${escHtml(ev.title)}
            <span class="task-meta">&mdash; ${ev.date}${ev.time ? ' ' + formatTime12(ev.time) : ''}</span>
        </div>
    `).join('');
}

/* ===== CALENDAR ===== */

let calendarDate = new Date();
calendarDate.setDate(1);

const calendarLabel = document.getElementById('calendar-label');
const calendarGrid = document.getElementById('calendar-grid');
const calendarDayDetail = document.getElementById('calendar-day-detail');

function renderCalendar() {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    calendarLabel.textContent = calendarDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = todayString();

    let html = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
        .map(d => `<div class="calendar-headcell">${d}</div>`).join('');

    for (let i = 0; i < firstDay; i++) html += '<div class="calendar-cell empty"></div>';

    for (let day = 1; day <= daysInMonth; day++) {
        const ds = dateStr(year, month, day);
        const dayTasks = tasks.filter(t => t.dueDate === ds);
        const dayEvents = events.filter(ev => ev.date === ds);
        const total = dayTasks.length + dayEvents.length;

        const chips = dayTasks.slice(0, 2).map(t =>
            `<span class="calendar-chip" style="background:${subjectColor(t.subjectId)}"></span>`
        ).join('') + dayEvents.slice(0, 2).map(ev =>
            `<span class="calendar-chip event-chip" style="background:${subjectColor(ev.subjectId)}"></span>`
        ).join('');

        const more = total > 4 ? `<div class="calendar-more">+${total - 4}</div>` : '';

        html += `
            <div class="calendar-cell ${ds === today ? 'today' : ''}" data-date="${ds}">
                <div class="calendar-daynum">${day}</div>
                <div class="calendar-chips">${chips}</div>
                ${more}
            </div>`;
    }

    calendarGrid.innerHTML = html;
}

calendarGrid.addEventListener('click', e => {
    const cell = e.target.closest('.calendar-cell[data-date]');
    if (!cell) return;

    calendarGrid.querySelectorAll('.calendar-cell').forEach(c => c.classList.remove('selected'));
    cell.classList.add('selected');

    const ds = cell.dataset.date;
    const dayTasks = tasks.filter(t => t.dueDate === ds);
    const dayEvents = events.filter(ev => ev.date === ds);

    let html = `<h3>${new Date(ds + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</h3>`;

    if (dayEvents.length > 0) {
        html += '<div style="margin-bottom:12px">';
        dayEvents.forEach(ev => {
            html += `<div class="mini-event" style="border-left-color:${subjectColor(ev.subjectId)}">
                ${escHtml(ev.title)} ${ev.time ? '<span class="task-meta">' + formatTime12(ev.time) + '</span>' : ''}
                <button class="btn-icon delete-event-btn" data-id="${ev.id}" style="margin-left:auto">Delete</button>
            </div>`;
        });
        html += '</div>';
    }

    if (dayTasks.length > 0) {
        dayTasks.forEach(t => {
            html += `<div class="mini-task" style="border-left-color:${subjectColor(t.subjectId)}">
                ${escHtml(t.title)} <span class="task-meta">&mdash; ${escHtml(subjectName(t.subjectId))}</span>
            </div>`;
        });
    }

    if (dayTasks.length === 0 && dayEvents.length === 0) {
        html += '<p class="empty-message">Nothing scheduled.</p>';
    }

    calendarDayDetail.innerHTML = html;
});

calendarDayDetail.addEventListener('click', e => {
    if (e.target.classList.contains('delete-event-btn')) {
        const id = e.target.dataset.id;
        events.splice(events.findIndex(ev => ev.id === id), 1);
        save('hive_events', events);
        renderCalendar();
        renderDashboard();
        calendarDayDetail.innerHTML = '';
    }
});

document.getElementById('calendar-prev-btn').addEventListener('click', () => {
    calendarDate.setMonth(calendarDate.getMonth() - 1);
    renderCalendar();
});

document.getElementById('calendar-next-btn').addEventListener('click', () => {
    calendarDate.setMonth(calendarDate.getMonth() + 1);
    renderCalendar();
});

/* ===== EVENTS ===== */

const eventForm = document.getElementById('event-form');

document.getElementById('toggle-event-form-btn').addEventListener('click', () => {
    eventForm.classList.toggle('hidden');
});

eventForm.addEventListener('submit', e => {
    e.preventDefault();
    events.push({
        id: newId(),
        title: document.getElementById('event-title-input').value,
        subjectId: document.getElementById('event-subject-input').value || null,
        date: document.getElementById('event-date-input').value,
        time: document.getElementById('event-time-input').value || null
    });
    save('hive_events', events);
    renderCalendar();
    renderDashboard();
    eventForm.reset();
    eventForm.classList.add('hidden');
});

/* ===== SCHEDULE ===== */

const scheduleForm = document.getElementById('schedule-form');
const timetable = document.getElementById('timetable');
const scheduleList = document.getElementById('schedule-list');

document.getElementById('toggle-schedule-form-btn').addEventListener('click', () => {
    scheduleForm.classList.toggle('hidden');
});

scheduleForm.addEventListener('submit', e => {
    e.preventDefault();
    scheduleEntries.push({
        id: newId(),
        subjectId: document.getElementById('schedule-subject-input').value,
        day: document.getElementById('schedule-day-input').value,
        startTime: document.getElementById('schedule-start-input').value,
        endTime: document.getElementById('schedule-end-input').value,
        room: document.getElementById('schedule-room-input').value || null
    });
    save('hive_schedule', scheduleEntries);
    renderSchedule();
    renderDashboard();
    scheduleForm.reset();
    scheduleForm.classList.add('hidden');
});

function renderSchedule() {
    renderTimetable();
    renderScheduleList();
}

function renderTimetable() {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const startHour = 7;
    const endHour = 21;
    const todayDay = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    let html = '<div class="tt-header"></div>';
    days.forEach(d => {
        html += `<div class="tt-header ${d === todayDay ? 'today-col' : ''}">${d.slice(0, 3)}</div>`;
    });

    for (let h = startHour; h < endHour; h++) {
        const label = h <= 12 ? `${h}${h < 12 ? 'AM' : 'PM'}` : `${h - 12}PM`;
        html += `<div class="tt-time">${label}</div>`;

        days.forEach((day, di) => {
            html += `<div class="tt-cell" data-day="${day}" data-hour="${h}"></div>`;
        });
    }

    timetable.innerHTML = html;

    const cells = timetable.querySelectorAll('.tt-cell');
    const dayIndexMap = {};
    days.forEach((d, i) => { dayIndexMap[d] = i; });

    scheduleEntries.forEach(entry => {
        const di = dayIndexMap[entry.day];
        if (di === undefined) return;

        const [sh, sm] = entry.startTime.split(':').map(Number);
        const [eh, em] = entry.endTime.split(':').map(Number);
        const startOffset = sh - startHour;
        const durationMin = (eh * 60 + em) - (sh * 60 + sm);

        if (startOffset < 0 || startOffset >= (endHour - startHour)) return;

        const cellIndex = startOffset * days.length + di;
        const cell = cells[cellIndex];
        if (!cell) return;

        const cellH = cell.getBoundingClientRect().height || 40;
        const topPx = (sm / 60) * cellH;
        const heightPx = (durationMin / 60) * cellH;
        const color = subjectColor(entry.subjectId);

        const block = document.createElement('div');
        block.className = 'schedule-block';
        block.style.top = topPx + 'px';
        block.style.height = Math.max(heightPx, 24) + 'px';
        block.style.borderLeftColor = color;
        block.style.backgroundColor = color + '22';
        block.innerHTML = `
            <div class="schedule-block-title">${escHtml(subjectName(entry.subjectId))}</div>
            ${entry.room ? `<div class="schedule-block-room">${escHtml(entry.room)}</div>` : ''}
        `;
        cell.appendChild(block);
    });
}

function renderScheduleList() {
    const dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const sorted = scheduleEntries.slice().sort((a, b) => {
        const di = dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day);
        return di !== 0 ? di : a.startTime.localeCompare(b.startTime);
    });

    scheduleList.innerHTML = sorted.map(entry => `
        <div class="card" style="border-left:3px solid ${subjectColor(entry.subjectId)}">
            <div class="task-info">
                <div class="task-title">${escHtml(subjectName(entry.subjectId))}</div>
                <div class="task-meta">${entry.day} &middot; ${formatTime12(entry.startTime)} - ${formatTime12(entry.endTime)}${entry.room ? ' &middot; ' + escHtml(entry.room) : ''}</div>
            </div>
            <button class="btn-icon delete-schedule-btn" data-id="${entry.id}">Delete</button>
        </div>
    `).join('');
}

scheduleList.addEventListener('click', e => {
    if (e.target.classList.contains('delete-schedule-btn')) {
        const id = e.target.dataset.id;
        scheduleEntries.splice(scheduleEntries.findIndex(s => s.id === id), 1);
        save('hive_schedule', scheduleEntries);
        renderSchedule();
        renderDashboard();
    }
});

/* ===== NOTES ===== */

const notesList = document.getElementById('notes-list');
const notesPlaceholder = document.getElementById('notes-placeholder');
const noteEditArea = document.getElementById('note-edit-area');
const noteTitleInput = document.getElementById('note-title-input');
const noteSubjectSelect = document.getElementById('note-subject-select');
const noteContentInput = document.getElementById('note-content-input');
const notesSubjectFilter = document.getElementById('notes-subject-filter');
let activeNoteId = null;

document.getElementById('new-note-btn').addEventListener('click', () => {
    const note = {
        id: newId(),
        title: 'Untitled Note',
        subjectId: null,
        content: '',
        createdAt: new Date().toISOString()
    };
    notes.push(note);
    save('hive_notes', notes);
    selectNote(note.id);
    renderNotesList();
    noteTitleInput.focus();
    noteTitleInput.select();
});

function getFilteredNotes() {
    const filterSubject = notesSubjectFilter.value;
    let filtered = notes;
    if (filterSubject) filtered = notes.filter(n => n.subjectId === filterSubject);
    return filtered.slice().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

function renderNotesList() {
    const filtered = getFilteredNotes();
    notesList.innerHTML = filtered.map(n => {
        const preview = (n.content || '').slice(0, 60).replace(/\n/g, ' ');
        return `
            <div class="note-item ${n.id === activeNoteId ? 'active' : ''}" data-id="${n.id}">
                <div class="note-item-title">${escHtml(n.title || 'Untitled')}</div>
                <div class="note-item-meta">${escHtml(subjectName(n.subjectId))} &middot; ${preview ? escHtml(preview) : 'Empty note'}</div>
            </div>`;
    }).join('');
}

function selectNote(id) {
    activeNoteId = id;
    const note = notes.find(n => n.id === id);
    if (!note) {
        notesPlaceholder.classList.remove('hidden');
        noteEditArea.classList.add('hidden');
        return;
    }
    notesPlaceholder.classList.add('hidden');
    noteEditArea.classList.remove('hidden');
    noteTitleInput.value = note.title;
    noteSubjectSelect.value = note.subjectId || '';
    noteContentInput.value = note.content || '';
    renderNotesList();
}

notesList.addEventListener('click', e => {
    const item = e.target.closest('.note-item');
    if (item) selectNote(item.dataset.id);
});

notesSubjectFilter.addEventListener('change', renderNotesList);

document.getElementById('save-note-btn').addEventListener('click', () => {
    if (!activeNoteId) return;
    const note = notes.find(n => n.id === activeNoteId);
    if (!note) return;
    note.title = noteTitleInput.value || 'Untitled';
    note.subjectId = noteSubjectSelect.value || null;
    note.content = noteContentInput.value;
    save('hive_notes', notes);
    renderNotesList();
});

document.getElementById('delete-note-btn').addEventListener('click', () => {
    if (!activeNoteId) return;
    notes.splice(notes.findIndex(n => n.id === activeNoteId), 1);
    activeNoteId = null;
    save('hive_notes', notes);
    notesPlaceholder.classList.remove('hidden');
    noteEditArea.classList.add('hidden');
    renderNotesList();
});

/* ===== QUIZ GENERATION ===== */

function parseFlashcards(content) {
    const used = new Set();
    let cards = [];

    const lines = content.split('\n');

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        if (line.includes('::')) {
            const idx = line.indexOf('::');
            const term = line.slice(0, idx).trim();
            const def = line.slice(idx + 2).trim();
            if (term && def) { cards.push({ term, definition: def, type: 'explicit' }); used.add(i); }
            continue;
        }

        if (/^Q:/i.test(line)) {
            const q = line.replace(/^Q:\s*/i, '').trim();
            if (i + 1 < lines.length && /^A:/i.test(lines[i + 1].trim())) {
                const a = lines[i + 1].trim().replace(/^A:\s*/i, '').trim();
                if (q && a) { cards.push({ term: q, definition: a, type: 'explicit' }); used.add(i); used.add(i + 1); }
                i++;
            }
        }
    }

    if (cards.length >= 2) return cards;

    for (let i = 0; i < lines.length; i++) {
        if (used.has(i)) continue;
        const line = lines[i].trim().replace(/^[-*•]\s*/, '').replace(/^\d+[.)]\s*/, '');
        if (!line || line.length < 8) continue;

        const colonMatch = line.match(/^([A-Za-z][A-Za-z\s&,.'()-]{1,50}?)\s*:\s+(.{10,})/);
        if (colonMatch) {
            cards.push({ term: colonMatch[1].trim(), definition: colonMatch[2].trim(), type: 'auto' });
            used.add(i);
            continue;
        }

        const dashMatch = line.match(/^([A-Za-z][A-Za-z\s&,.'()-]{1,50}?)\s+[-–—]\s+(.{10,})/);
        if (dashMatch) {
            cards.push({ term: dashMatch[1].trim(), definition: dashMatch[2].trim(), type: 'auto' });
            used.add(i);
            continue;
        }

        const defMatch = line.match(/^(.{3,50}?)\s+(?:is|are|was|were|refers?\s+to|means|is\s+defined\s+as|is\s+known\s+as|is\s+called)\s+(.{10,})/i);
        if (defMatch) {
            const term = defMatch[1].replace(/^(the|a|an)\s+/i, '').trim();
            cards.push({ term, definition: line, type: 'auto' });
            used.add(i);
        }
    }

    if (cards.length >= 2) return cards;

    const sentences = content
        .replace(/\n+/g, '. ')
        .split(/(?<=[.!?])\s+/)
        .map(s => s.trim().replace(/^[-*•]\s*/, '').replace(/^\d+[.)]\s*/, ''))
        .filter(s => s.length > 20 && s.split(/\s+/).length >= 5);

    for (const sentence of sentences) {
        const words = sentence.split(/\s+/);
        const candidates = [];
        words.forEach((w, idx) => {
            const clean = w.replace(/[^a-zA-Z0-9]/g, '');
            if (idx === 0 || clean.length < 3) return;
            const isCapitalized = /^[A-Z]/.test(clean);
            const isLong = clean.length > 6;
            const isNumber = /^\d+/.test(clean);
            if (isCapitalized || isLong || isNumber) {
                candidates.push({ word: w, clean, index: idx });
            }
        });

        if (candidates.length > 0) {
            const pick = candidates[Math.floor(Math.random() * candidates.length)];
            const blanked = words.map((w, idx) => idx === pick.index ? '______' : w).join(' ');
            cards.push({ term: pick.clean, definition: blanked, type: 'fill-blank' });
        }
    }

    return cards;
}

function generateQuiz(cards) {
    if (cards.length < 2) return null;

    const questions = [];
    const shuffled = cards.slice().sort(() => Math.random() - 0.5);

    shuffled.forEach(card => {
        if (card.type === 'fill-blank') {
            const wrongWords = cards
                .filter(c => c !== card)
                .map(c => c.term)
                .sort(() => Math.random() - 0.5)
                .slice(0, 3);
            const choices = [card.term, ...wrongWords].sort(() => Math.random() - 0.5);
            questions.push({
                type: 'fill-blank',
                question: card.definition,
                correctAnswer: card.term,
                choices
            });
        } else {
            const wrong = cards
                .filter(c => c !== card && c.type !== 'fill-blank')
                .map(c => c.definition)
                .sort(() => Math.random() - 0.5)
                .slice(0, 3);
            if (wrong.length < 1) return;
            const choices = [card.definition, ...wrong].sort(() => Math.random() - 0.5);
            questions.push({
                type: 'definition',
                question: card.term,
                correctAnswer: card.definition,
                choices
            });
        }
    });

    return questions.length >= 2 ? questions : null;
}

/* ===== QUIZ MODAL ===== */

const quizModal = document.getElementById('quiz-modal');
const quizBody = document.getElementById('quiz-body');
let quizState = null;

document.getElementById('quiz-note-btn').addEventListener('click', () => {
    if (!activeNoteId) return;
    const note = notes.find(n => n.id === activeNoteId);
    if (!note || !note.content.trim()) return;

    const cards = parseFlashcards(note.content);
    const questions = generateQuiz(cards);
    if (!questions) {
        quizBody.innerHTML = `<p>Not enough content to generate a quiz.</p>
            <p class="text-muted" style="margin-top:8px">Write more notes — sentences, bullet points, or definitions all work.</p>`;
        document.getElementById('quiz-modal-title').textContent = 'Quiz';
        quizModal.classList.remove('hidden');
        return;
    }

    quizState = { questions, current: 0, score: 0 };
    document.getElementById('quiz-modal-title').textContent = 'Quiz - ' + (note.title || 'Untitled');
    quizModal.classList.remove('hidden');
    renderQuizQuestion();
});

function renderQuizQuestion() {
    if (!quizState) return;
    const { questions, current, score } = quizState;

    if (current >= questions.length) {
        const pct = Math.round((score / questions.length) * 100);
        quizBody.innerHTML = `
            <div class="quiz-result">
                <div class="quiz-score">${pct}%</div>
                <div class="quiz-score-label">${score} out of ${questions.length} correct</div>
                <button class="btn btn-primary" id="quiz-retry-btn">Try Again</button>
                <button class="btn btn-secondary" id="quiz-done-btn" style="margin-left:8px">Done</button>
            </div>`;
        document.getElementById('quiz-retry-btn').addEventListener('click', () => {
            quizState.current = 0;
            quizState.score = 0;
            quizState.questions.sort(() => Math.random() - 0.5);
            quizState.questions.forEach(q => { q.choices.sort(() => Math.random() - 0.5); });
            renderQuizQuestion();
        });
        document.getElementById('quiz-done-btn').addEventListener('click', () => {
            quizModal.classList.add('hidden');
        });
        return;
    }

    const q = questions[current];
    const progress = ((current) / questions.length) * 100;

    quizBody.innerHTML = `
        <div class="quiz-progress">
            <div class="quiz-progress-bar"><div class="quiz-progress-fill" style="width:${progress}%"></div></div>
            <span class="quiz-progress-text">${current + 1}/${questions.length}</span>
        </div>
        <div class="quiz-question">${q.type === 'fill-blank' ? 'Fill in the blank:' : 'What is:'} ${escHtml(q.question)}</div>
        <div class="quiz-choices">
            ${q.choices.map((c, i) => `<button class="quiz-choice" data-idx="${i}">${escHtml(c)}</button>`).join('')}
        </div>
    `;

    quizBody.querySelectorAll('.quiz-choice').forEach(btn => {
        btn.addEventListener('click', () => {
            const selected = q.choices[parseInt(btn.dataset.idx)];
            const correct = selected === q.correctAnswer;
            if (correct) quizState.score++;

            quizBody.querySelectorAll('.quiz-choice').forEach(b => {
                b.classList.add('disabled');
                if (q.choices[parseInt(b.dataset.idx)] === q.correctAnswer) b.classList.add('correct');
                else if (b === btn && !correct) b.classList.add('wrong');
            });

            const nextBtn = document.createElement('button');
            nextBtn.className = 'btn btn-primary quiz-next-btn';
            nextBtn.textContent = current + 1 < questions.length ? 'Next' : 'See Results';
            nextBtn.addEventListener('click', () => {
                quizState.current++;
                renderQuizQuestion();
            });
            quizBody.querySelector('.quiz-choices').after(nextBtn);
        });
    });
}

document.getElementById('quiz-close-btn').addEventListener('click', () => {
    quizModal.classList.add('hidden');
});

/* ===== FLASHCARD REVIEW MODAL ===== */

const reviewModal = document.getElementById('review-modal');
const reviewBody = document.getElementById('review-body');
let reviewState = null;

document.getElementById('review-note-btn').addEventListener('click', () => {
    if (!activeNoteId) return;
    const note = notes.find(n => n.id === activeNoteId);
    if (!note) return;

    const cards = parseFlashcards(note.content);
    if (cards.length === 0) {
        reviewBody.innerHTML = `<p>Not enough content to generate flashcards.</p>
            <p class="text-muted" style="margin-top:8px">Write more notes — sentences, bullet points, or definitions all work.</p>`;
        document.getElementById('review-modal-title').textContent = 'Flashcards';
        reviewModal.classList.remove('hidden');
        return;
    }

    reviewState = { cards: cards.sort(() => Math.random() - 0.5), current: 0, flipped: false, known: 0 };
    document.getElementById('review-modal-title').textContent = 'Flashcards - ' + (note.title || 'Untitled');
    reviewModal.classList.remove('hidden');
    renderFlashcard();
});

function renderFlashcard() {
    if (!reviewState) return;
    const { cards, current, flipped, known } = reviewState;

    if (current >= cards.length) {
        reviewBody.innerHTML = `
            <div class="review-result">
                <div class="review-score">${known} / ${cards.length}</div>
                <div class="review-score-label">cards you knew</div>
                <button class="btn btn-primary" id="review-retry-btn">Review Again</button>
                <button class="btn btn-secondary" id="review-done-btn" style="margin-left:8px">Done</button>
            </div>`;
        document.getElementById('review-retry-btn').addEventListener('click', () => {
            reviewState.current = 0;
            reviewState.known = 0;
            reviewState.flipped = false;
            reviewState.cards.sort(() => Math.random() - 0.5);
            renderFlashcard();
        });
        document.getElementById('review-done-btn').addEventListener('click', () => {
            reviewModal.classList.add('hidden');
        });
        return;
    }

    const card = cards[current];

    reviewBody.innerHTML = `
        <div class="flashcard-progress">${current + 1} of ${cards.length}</div>
        <div class="flashcard" id="flashcard-flip">
            <div>
                <div class="flashcard-label">${flipped
                    ? (card.type === 'fill-blank' ? 'Sentence' : 'Answer')
                    : (card.type === 'fill-blank' ? 'Key Word' : 'Question')}</div>
                <div class="flashcard-text">${escHtml(flipped ? card.definition : card.term)}</div>
                ${!flipped ? '<div class="flashcard-hint">Click to reveal</div>' : ''}
            </div>
        </div>
        ${flipped ? `
        <div class="flashcard-nav">
            <button class="btn btn-danger" id="fc-missed">Missed</button>
            <button class="btn btn-primary" id="fc-knew" style="background:var(--success);border-color:var(--success)">Got It</button>
        </div>` : ''}
    `;

    document.getElementById('flashcard-flip').addEventListener('click', () => {
        if (!reviewState.flipped) {
            reviewState.flipped = true;
            renderFlashcard();
        }
    });

    if (flipped) {
        document.getElementById('fc-knew').addEventListener('click', () => {
            reviewState.known++;
            reviewState.current++;
            reviewState.flipped = false;
            renderFlashcard();
        });
        document.getElementById('fc-missed').addEventListener('click', () => {
            reviewState.current++;
            reviewState.flipped = false;
            renderFlashcard();
        });
    }
}

document.getElementById('review-close-btn').addEventListener('click', () => {
    reviewModal.classList.add('hidden');
});

/* ===== PDF IMPORT ===== */

const pdfUploadBtn = document.getElementById('pdf-upload-btn');
const pdfUploadInput = document.getElementById('pdf-upload-input');
const pdfStatus = document.getElementById('pdf-status');
const pdfPreview = document.getElementById('pdf-preview');

pdfUploadBtn.addEventListener('click', () => pdfUploadInput.click());

pdfUploadInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    pdfStatus.className = 'pdf-status loading';
    pdfStatus.textContent = 'Reading PDF...';
    pdfStatus.classList.remove('hidden');
    pdfPreview.classList.add('hidden');

    if (typeof pdfjsLib === 'undefined') {
        pdfStatus.className = 'pdf-status error';
        pdfStatus.textContent = 'PDF reader failed to load. Check your internet connection and refresh.';
        return;
    }

    try {
        pdfjsLib.GlobalWorkerOptions.workerSrc =
            'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        let fullText = '';

        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            fullText += content.items.map(item => item.str).join(' ') + '\n';
        }

        const found = extractSubjectsFromText(fullText);

        if (found.length === 0) {
            pdfStatus.className = 'pdf-status error';
            pdfStatus.textContent = 'Could not detect subject entries. You can manually add subjects above.';
            return;
        }

        pdfStatus.className = 'pdf-status success';
        pdfStatus.textContent = `Found ${found.length} potential subject(s). Select which to import:`;

        pdfPreview.classList.remove('hidden');
        pdfPreview.innerHTML = found.map((name, i) => `
            <div class="pdf-subject-row">
                <input type="checkbox" id="pdf-sub-${i}" checked>
                <label for="pdf-sub-${i}">${escHtml(name)}</label>
            </div>
        `).join('') + '<button class="btn btn-primary" id="pdf-import-btn" style="margin-top:12px">Import Selected</button>';

        document.getElementById('pdf-import-btn').addEventListener('click', () => {
            const colors = ['#4f8ef7', '#e06c75', '#98c379', '#d19a66', '#c678dd', '#56b6c2', '#e5c07b', '#be5046'];
            let imported = 0;

            found.forEach((name, i) => {
                const cb = document.getElementById('pdf-sub-' + i);
                if (cb && cb.checked) {
                    const exists = subjects.some(s => s.name.toLowerCase() === name.toLowerCase());
                    if (!exists) {
                        subjects.push({
                            id: newId(),
                            name,
                            color: colors[(subjects.length + imported) % colors.length]
                        });
                        imported++;
                    }
                }
            });

            renderSubjects();
            pdfStatus.className = 'pdf-status success';
            pdfStatus.textContent = `Imported ${imported} subject(s).`;
            pdfPreview.classList.add('hidden');
        });

    } catch (err) {
        pdfStatus.className = 'pdf-status error';
        pdfStatus.textContent = 'Error reading PDF: ' + err.message;
    }

    pdfUploadInput.value = '';
});

function extractSubjectsFromText(text) {
    const found = new Set();
    const lines = text.split('\n');

    const codePattern = /\b([A-Z]{2,6}[\s-]?\d{2,4}[A-Z]?)\b/g;

    lines.forEach(line => {
        let match;
        while ((match = codePattern.exec(line)) !== null) {
            let code = match[1].trim();
            const after = line.slice(match.index + match[0].length).trim();
            const descMatch = after.match(/^[\s:.\-]*([A-Za-z][A-Za-z\s&,.\-()]{3,60})/);

            if (descMatch) {
                const desc = descMatch[1].trim()
                    .replace(/\s{2,}/g, ' ')
                    .replace(/[.\s]+$/, '');
                found.add(code + ' - ' + desc);
            } else {
                found.add(code);
            }
        }
    });

    return [...found];
}

/* ===== INIT ===== */

renderSubjects();
renderTasks();
renderSchedule();
renderNotesList();
