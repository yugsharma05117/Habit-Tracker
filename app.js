// ============================================
// TaskFlow — Complete Application Logic
// ============================================

(function() {
    'use strict';

    // --- Data Store ---
    const Store = {
        get(key, fallback = []) {
            try {
                const data = localStorage.getItem(`taskflow_${key}`);
                return data ? JSON.parse(data) : fallback;
            } catch { return fallback; }
        },
        set(key, value) {
            localStorage.setItem(`taskflow_${key}`, JSON.stringify(value));
        }
    };

    // --- Utility ---
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);
    const genId = () => Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
    const todayStr = () => new Date().toISOString().split('T')[0];
    const formatDate = (iso) => {
        const d = new Date(iso);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    // --- Navigation ---
    function initNav() {
        $$('.nav-item').forEach(item => {
            item.addEventListener('click', () => {
                $$('.nav-item').forEach(n => n.classList.remove('active'));
                item.classList.add('active');
                const section = item.dataset.section;
                $$('.section').forEach(s => s.classList.remove('active'));
                $(`#section-${section}`).classList.add('active');
            });
        });
    }

    // ============================================
    // TASKS MODULE
    // ============================================
    const Tasks = {
        items: [],
        filter: 'all',

        init() {
            this.items = Store.get('tasks', []);
            this.bindEvents();
            this.render();
        },

        bindEvents() {
            $('#btn-add-task').addEventListener('click', () => this.add());
            $('#task-input').addEventListener('keydown', (e) => {
                if (e.key === 'Enter') this.add();
            });
            $('#btn-clear-completed').addEventListener('click', () => this.clearCompleted());
            $$('.filter-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    $$('.filter-btn').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    this.filter = btn.dataset.filter;
                    this.render();
                });
            });
        },

        add() {
            const input = $('#task-input');
            const text = input.value.trim();
            if (!text) return;
            const priority = $('#task-priority').value;
            this.items.unshift({
                id: genId(),
                text,
                priority,
                completed: false,
                createdAt: new Date().toISOString()
            });
            input.value = '';
            this.save();
            this.render();
        },

        toggle(id) {
            const task = this.items.find(t => t.id === id);
            if (task) task.completed = !task.completed;
            this.save();
            this.render();
        },

        delete(id) {
            this.items = this.items.filter(t => t.id !== id);
            this.save();
            this.render();
        },

        clearCompleted() {
            this.items = this.items.filter(t => !t.completed);
            this.save();
            this.render();
        },

        save() {
            Store.set('tasks', this.items);
            updateStats();
        },

        render() {
            const list = $('#task-list');
            let filtered = this.items;
            if (this.filter === 'active') filtered = filtered.filter(t => !t.completed);
            if (this.filter === 'completed') filtered = filtered.filter(t => t.completed);

            if (filtered.length === 0) {
                list.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon">${this.filter === 'completed' ? '🎉' : '✨'}</div>
                        <div class="empty-text">${this.filter === 'completed' ? 'No completed tasks yet.' : this.items.length === 0 ? 'No tasks yet. Add one above to get started!' : 'No active tasks. Great job!'}</div>
                    </div>`;
                return;
            }

            list.innerHTML = filtered.map(task => `
                <div class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
                    <div class="task-checkbox ${task.completed ? 'checked' : ''}" onclick="TaskFlow.Tasks.toggle('${task.id}')"></div>
                    <span class="task-text ${task.completed ? 'completed' : ''}">${this.escapeHtml(task.text)}</span>
                    <span class="task-priority ${task.priority}">${task.priority}</span>
                    <div class="task-actions">
                        <button class="btn-icon" onclick="TaskFlow.Tasks.delete('${task.id}')" title="Delete">🗑</button>
                    </div>
                </div>
            `).join('');
        },

        escapeHtml(str) {
            const div = document.createElement('div');
            div.textContent = str;
            return div.innerHTML;
        }
    };

    // ============================================
    // HABITS MODULE
    // ============================================
    const Habits = {
        items: [],
        selectedColor: '#7c5cfc',
        editingId: null,

        init() {
            this.items = Store.get('habits', []);
            this.bindEvents();
            this.render();
        },

        bindEvents() {
            $('#btn-add-habit').addEventListener('click', () => this.openModal());
            $('#btn-cancel-habit').addEventListener('click', () => this.closeModal());
            $('#btn-save-habit').addEventListener('click', () => this.saveHabit());
            $('#habit-modal').addEventListener('click', (e) => {
                if (e.target.id === 'habit-modal') this.closeModal();
            });
            $$('.color-option').forEach(btn => {
                btn.addEventListener('click', () => {
                    $$('.color-option').forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    // Update border to show selection
                    $$('.color-option').forEach(b => b.style.borderColor = 'transparent');
                    btn.style.borderColor = '#fff';
                    this.selectedColor = btn.dataset.color;
                });
            });
            // Set initial active color border
            const firstColor = document.querySelector('.color-option.active');
            if (firstColor) firstColor.style.borderColor = '#fff';
        },

        openModal(habit = null) {
            this.editingId = habit ? habit.id : null;
            $('#habit-name-input').value = habit ? habit.name : '';
            $('#habit-target-input').value = habit ? habit.target : '5';
            if (habit) {
                this.selectedColor = habit.color;
                $$('.color-option').forEach(b => {
                    b.classList.remove('active');
                    b.style.borderColor = 'transparent';
                    if (b.dataset.color === habit.color) {
                        b.classList.add('active');
                        b.style.borderColor = '#fff';
                    }
                });
            }
            $('#habit-modal').classList.add('active');
            $('#habit-name-input').focus();
        },

        closeModal() {
            $('#habit-modal').classList.remove('active');
            this.editingId = null;
        },

        saveHabit() {
            const name = $('#habit-name-input').value.trim();
            if (!name) return;
            const target = parseInt($('#habit-target-input').value);

            if (this.editingId) {
                const habit = this.items.find(h => h.id === this.editingId);
                if (habit) {
                    habit.name = name;
                    habit.target = target;
                    habit.color = this.selectedColor;
                }
            } else {
                this.items.push({
                    id: genId(),
                    name,
                    target,
                    color: this.selectedColor,
                    completedDates: [],
                    createdAt: todayStr()
                });
            }
            this.save();
            this.closeModal();
            this.render();
        },

        toggleToday(id) {
            const habit = this.items.find(h => h.id === id);
            if (!habit) return;
            const today = todayStr();
            const idx = habit.completedDates.indexOf(today);
            if (idx > -1) {
                habit.completedDates.splice(idx, 1);
            } else {
                habit.completedDates.push(today);
            }
            this.save();
            this.render();
        },

        deleteHabit(id) {
            this.items = this.items.filter(h => h.id !== id);
            this.save();
            this.render();
        },

        getStreak(habit) {
            let streak = 0;
            const today = new Date();
            for (let i = 0; i < 365; i++) {
                const d = new Date(today);
                d.setDate(d.getDate() - i);
                const dateStr = d.toISOString().split('T')[0];
                if (habit.completedDates.includes(dateStr)) {
                    streak++;
                } else if (i > 0) {
                    break;
                }
            }
            return streak;
        },

        getWeekDays(habit) {
            const days = [];
            const today = new Date();
            const dayOfWeek = today.getDay();
            const startOfWeek = new Date(today);
            startOfWeek.setDate(today.getDate() - dayOfWeek);

            for (let i = 0; i < 7; i++) {
                const d = new Date(startOfWeek);
                d.setDate(startOfWeek.getDate() + i);
                const dateStr = d.toISOString().split('T')[0];
                const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
                days.push({
                    label: dayNames[i],
                    date: dateStr,
                    completed: habit.completedDates.includes(dateStr),
                    isToday: dateStr === todayStr()
                });
            }
            return days;
        },

        getWeekProgress(habit) {
            const days = this.getWeekDays(habit);
            const completed = days.filter(d => d.completed).length;
            return Math.round((completed / habit.target) * 100);
        },

        save() {
            Store.set('habits', this.items);
            updateStats();
        },

        render() {
            const grid = $('#habits-grid');
            if (this.items.length === 0) {
                grid.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon">🌱</div>
                        <div class="empty-text">Start building habits! Click "+ New Habit" to begin.</div>
                    </div>`;
                return;
            }

            grid.innerHTML = this.items.map(habit => {
                const streak = this.getStreak(habit);
                const weekDays = this.getWeekDays(habit);
                const progress = Math.min(this.getWeekProgress(habit), 100);
                const todayDone = habit.completedDates.includes(todayStr());

                return `
                    <div class="habit-card card">
                        <div class="habit-header">
                            <span class="habit-name">${this.escapeHtml(habit.name)}</span>
                            <span class="habit-streak"><span class="streak-icon">🔥</span> ${streak}</span>
                        </div>
                        <div class="habit-progress">
                            <div class="progress-bar">
                                <div class="progress-fill" style="width: ${progress}%; background: ${habit.color}"></div>
                            </div>
                            <div class="progress-text">${progress}% of weekly goal</div>
                        </div>
                        <div class="habit-days">
                            ${weekDays.map(day => `
                                <div class="habit-day ${day.completed ? 'completed' : ''} ${day.isToday ? 'today' : ''}" style="${day.completed ? `background: ${habit.color}22; color: ${habit.color}; border-color: ${habit.color}44;` : ''}">
                                    ${day.label}
                                </div>
                            `).join('')}
                        </div>
                        <div class="habit-actions">
                            <button class="habit-toggle ${todayDone ? 'done' : ''}" onclick="TaskFlow.Habits.toggleToday('${habit.id}')">
                                ${todayDone ? '✓ Done Today' : 'Mark Done'}
                            </button>
                            <div>
                                <button class="btn-icon" onclick="TaskFlow.Habits.deleteHabit('${habit.id}')" title="Delete">🗑</button>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        },

        escapeHtml(str) {
            const div = document.createElement('div');
            div.textContent = str;
            return div.innerHTML;
        }
    };

    // ============================================
    // NOTES MODULE
    // ============================================
    const Notes = {
        items: [],
        editingId: null,

        init() {
            this.items = Store.get('notes', []);
            this.bindEvents();
            this.render();
        },

        bindEvents() {
            $('#btn-add-note').addEventListener('click', () => this.openEditor());
            $('#btn-close-note').addEventListener('click', () => this.closeEditor());
            $('#btn-save-note').addEventListener('click', () => this.saveNote());
            $('#btn-delete-note').addEventListener('click', () => this.deleteCurrentNote());
            $('#note-editor').addEventListener('click', (e) => {
                if (e.target.id === 'note-editor') this.closeEditor();
            });
        },

        openEditor(note = null) {
            this.editingId = note ? note.id : null;
            $('#note-title-input').value = note ? note.title : '';
            $('#note-body-input').value = note ? note.body : '';
            $('#note-tag-input').value = note ? (note.tag || '') : '';
            $('#btn-delete-note').style.display = note ? 'inline-flex' : 'none';
            $('#note-editor').classList.add('active');
            $('#note-title-input').focus();
        },

        closeEditor() {
            $('#note-editor').classList.remove('active');
            this.editingId = null;
        },

        saveNote() {
            const title = $('#note-title-input').value.trim() || 'Untitled Note';
            const body = $('#note-body-input').value;
            const tag = $('#note-tag-input').value;

            if (this.editingId) {
                const note = this.items.find(n => n.id === this.editingId);
                if (note) {
                    note.title = title;
                    note.body = body;
                    note.tag = tag;
                    note.updatedAt = new Date().toISOString();
                }
            } else {
                this.items.unshift({
                    id: genId(),
                    title,
                    body,
                    tag,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                });
            }
            this.save();
            this.closeEditor();
            this.render();
        },

        deleteCurrentNote() {
            if (this.editingId) {
                this.items = this.items.filter(n => n.id !== this.editingId);
                this.save();
                this.closeEditor();
                this.render();
            }
        },

        deleteNote(id) {
            this.items = this.items.filter(n => n.id !== id);
            this.save();
            this.render();
        },

        save() {
            Store.set('notes', this.items);
        },

        render() {
            const grid = $('#notes-grid');
            if (this.items.length === 0) {
                grid.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon">💡</div>
                        <div class="empty-text">No notes yet. Start capturing your ideas!</div>
                    </div>`;
                return;
            }

            grid.innerHTML = this.items.map(note => `
                <div class="note-card card" onclick="TaskFlow.Notes.openEditor(TaskFlow.Notes.items.find(n => n.id === '${note.id}'))">
                    <div class="note-title">${this.escapeHtml(note.title)}</div>
                    <div class="note-preview">${this.escapeHtml(note.body || 'Empty note...')}</div>
                    <div class="note-meta">
                        <span>${formatDate(note.updatedAt)}</span>
                        ${note.tag ? `<span class="note-tag">${note.tag}</span>` : ''}
                    </div>
                </div>
            `).join('');
        },

        escapeHtml(str) {
            const div = document.createElement('div');
            div.textContent = str;
            return div.innerHTML;
        }
    };

    // ============================================
    // TIMER MODULE (Pomodoro)
    // ============================================
    const Timer = {
        modes: {
            work: { duration: 25 * 60, label: 'Focus' },
            short: { duration: 5 * 60, label: 'Short Break' },
            long: { duration: 15 * 60, label: 'Long Break' }
        },
        currentMode: 'work',
        timeLeft: 25 * 60,
        totalTime: 25 * 60,
        isRunning: false,
        interval: null,
        sessions: 0,
        currentSession: 0,
        totalFocusSeconds: 0,
        todayFocusSeconds: 0,
        todayDate: '',
        circumference: 2 * Math.PI * 90,

        init() {
            const saved = Store.get('timer', {});
            this.sessions = saved.sessions || 0;
            this.totalFocusSeconds = saved.totalFocusSeconds || 0;
            this.todayDate = saved.todayDate || todayStr();
            this.todayFocusSeconds = (saved.todayDate === todayStr()) ? (saved.todayFocusSeconds || 0) : 0;
            this.currentSession = saved.currentSession || 0;

            // Set up the SVG circle
            const progressCircle = $('#timer-progress');
            progressCircle.style.strokeDasharray = this.circumference;
            progressCircle.style.strokeDashoffset = 0;

            this.bindEvents();
            this.updateDisplay();
            this.updateSessionDots();
            this.updateTimerStats();
        },

        bindEvents() {
            $('#btn-timer-toggle').addEventListener('click', () => this.toggle());
            $('#btn-timer-reset').addEventListener('click', () => this.reset());
            $('#btn-timer-skip').addEventListener('click', () => this.skip());
            $$('.timer-mode-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (this.isRunning) return;
                    this.setMode(btn.dataset.mode);
                });
            });
        },

        setMode(mode) {
            this.currentMode = mode;
            this.timeLeft = this.modes[mode].duration;
            this.totalTime = this.modes[mode].duration;
            this.isRunning = false;
            clearInterval(this.interval);
            
            $$('.timer-mode-btn').forEach(b => b.classList.remove('active'));
            $(`[data-mode="${mode}"]`).classList.add('active');
            
            $('#timer-label').textContent = this.modes[mode].label;
            $('#btn-timer-toggle').textContent = '▶';
            this.updateDisplay();
        },

        toggle() {
            if (this.isRunning) {
                this.pause();
            } else {
                this.start();
            }
        },

        start() {
            this.isRunning = true;
            $('#btn-timer-toggle').textContent = '⏸';
            
            this.interval = setInterval(() => {
                this.timeLeft--;
                
                if (this.currentMode === 'work') {
                    this.todayFocusSeconds++;
                    this.totalFocusSeconds++;
                }
                
                this.updateDisplay();
                
                if (this.timeLeft <= 0) {
                    this.complete();
                }
            }, 1000);
        },

        pause() {
            this.isRunning = false;
            clearInterval(this.interval);
            $('#btn-timer-toggle').textContent = '▶';
            this.saveTimer();
        },

        reset() {
            this.isRunning = false;
            clearInterval(this.interval);
            this.timeLeft = this.modes[this.currentMode].duration;
            this.totalTime = this.modes[this.currentMode].duration;
            $('#btn-timer-toggle').textContent = '▶';
            this.updateDisplay();
        },

        skip() {
            clearInterval(this.interval);
            this.isRunning = false;
            this.complete();
        },

        complete() {
            clearInterval(this.interval);
            this.isRunning = false;
            $('#btn-timer-toggle').textContent = '▶';

            // Play a notification sound effect using Web Audio API
            try {
                const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                const playTone = (freq, startTime, duration) => {
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);
                    osc.frequency.value = freq;
                    osc.type = 'sine';
                    gain.gain.setValueAtTime(0.3, startTime);
                    gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);
                    osc.start(startTime);
                    osc.stop(startTime + duration);
                };
                const now = audioCtx.currentTime;
                playTone(523.25, now, 0.15);
                playTone(659.25, now + 0.15, 0.15);
                playTone(783.99, now + 0.3, 0.3);
            } catch (e) {}

            if (this.currentMode === 'work') {
                this.sessions++;
                this.currentSession++;
                this.updateSessionDots();

                // After 4 sessions, suggest long break
                if (this.currentSession >= 4) {
                    this.currentSession = 0;
                    this.setMode('long');
                } else {
                    this.setMode('short');
                }
            } else {
                this.setMode('work');
            }

            this.saveTimer();
            this.updateTimerStats();
            updateStats();
        },

        updateDisplay() {
            const minutes = Math.floor(this.timeLeft / 60);
            const seconds = this.timeLeft % 60;
            $('#timer-time').textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

            // Update circular progress
            const progress = this.timeLeft / this.totalTime;
            const offset = this.circumference * progress;
            $('#timer-progress').style.strokeDashoffset = this.circumference - offset;
        },

        updateSessionDots() {
            const container = $('#timer-sessions');
            let html = '';
            for (let i = 0; i < 4; i++) {
                let cls = 'session-dot';
                if (i < this.currentSession) cls += ' completed';
                else if (i === this.currentSession) cls += ' active';
                html += `<div class="${cls}"></div>`;
            }
            container.innerHTML = html;
        },

        updateTimerStats() {
            $('#stat-pomodoros').textContent = this.sessions;
            const totalMin = Math.floor(this.totalFocusSeconds / 60);
            $('#stat-total-focus').textContent = totalMin >= 60 ? `${Math.floor(totalMin/60)}h ${totalMin%60}m` : `${totalMin}m`;
            const todayMin = Math.floor(this.todayFocusSeconds / 60);
            $('#stat-today-focus').textContent = todayMin >= 60 ? `${Math.floor(todayMin/60)}h ${todayMin%60}m` : `${todayMin}m`;
        },

        saveTimer() {
            Store.set('timer', {
                sessions: this.sessions,
                totalFocusSeconds: this.totalFocusSeconds,
                todayFocusSeconds: this.todayFocusSeconds,
                todayDate: todayStr(),
                currentSession: this.currentSession
            });
        }
    };

    // ============================================
    // GLOBAL STATS
    // ============================================
    function updateStats() {
        const tasks = Store.get('tasks', []);
        const completedTasks = tasks.filter(t => t.completed).length;
        $('#stat-tasks-done').textContent = completedTasks;

        // Calculate streak from habits
        const habits = Store.get('habits', []);
        let maxStreak = 0;
        habits.forEach(h => {
            let streak = 0;
            const today = new Date();
            for (let i = 0; i < 365; i++) {
                const d = new Date(today);
                d.setDate(d.getDate() - i);
                const dateStr = d.toISOString().split('T')[0];
                if (h.completedDates && h.completedDates.includes(dateStr)) {
                    streak++;
                } else if (i > 0) {
                    break;
                }
            }
            if (streak > maxStreak) maxStreak = streak;
        });
        $('#stat-streak').textContent = `${maxStreak} day${maxStreak !== 1 ? 's' : ''}`;

        const timerData = Store.get('timer', {});
        const focusMin = Math.floor((timerData.totalFocusSeconds || 0) / 60);
        $('#stat-focus').textContent = focusMin >= 60 ? `${Math.floor(focusMin/60)}h ${focusMin%60}m` : `${focusMin} min`;
    }

    // ============================================
    // KEYBOARD SHORTCUTS
    // ============================================
    document.addEventListener('keydown', (e) => {
        // Escape closes modals
        if (e.key === 'Escape') {
            if ($('#note-editor').classList.contains('active')) {
                Notes.closeEditor();
            }
            if ($('#habit-modal').classList.contains('active')) {
                Habits.closeModal();
            }
        }
        // Ctrl+1-4 switch sections
        if (e.ctrlKey && ['1','2','3','4'].includes(e.key)) {
            e.preventDefault();
            const sections = ['tasks', 'habits', 'notes', 'timer'];
            const idx = parseInt(e.key) - 1;
            $$('.nav-item').forEach(n => n.classList.remove('active'));
            $$('.section').forEach(s => s.classList.remove('active'));
            $(`[data-section="${sections[idx]}"]`).classList.add('active');
            $(`#section-${sections[idx]}`).classList.add('active');
        }
    });

    // ============================================
    // INIT
    // ============================================
    function init() {
        initNav();
        Tasks.init();
        Habits.init();
        Notes.init();
        Timer.init();
        updateStats();
    }

    // Expose for onclick handlers
    window.TaskFlow = { Tasks, Habits, Notes, Timer };

    // Start the app
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
