/**
 * StudyFlow AI - Client-Side State Store & Application Controller
 */

// ==========================================
// 1. Centralized State Store (Local Storage)
// ==========================================
const STORAGE_KEY = 'studyflow_ai_state_v1';

const defaultState = {
  theme: 'light',
  streak: 5,
  lastActiveDate: new Date().toISOString().split('T')[0],
  tasks: [
    {
      id: 'task-1',
      title: 'Review QuickSort partitioning & recursion tree',
      subject: 'Algorithms',
      duration: '45 mins',
      priority: 'high',
      completed: true,
      date: new Date().toISOString().split('T')[0]
    },
    {
      id: 'task-2',
      title: 'Solve 3 Binary Search Tree problem sets',
      subject: 'Algorithms',
      duration: '45 mins',
      priority: 'medium',
      completed: false,
      date: new Date().toISOString().split('T')[0]
    },
    {
      id: 'task-3',
      title: 'Database Transactions & ACID properties review',
      subject: 'DBMS',
      duration: '30 mins',
      priority: 'high',
      completed: false,
      date: new Date().toISOString().split('T')[0]
    },
    {
      id: 'task-4',
      title: 'Computer Networks TCP 3-Way Handshake analysis',
      subject: 'Networks',
      duration: '45 mins',
      priority: 'low',
      completed: false,
      date: new Date().toISOString().split('T')[0]
    }
  ],
  sessions: [
    {
      id: 'fs-1',
      topic: 'QuickSort Partitioning',
      subject: 'Algorithms',
      durationMinutes: 45,
      confidence: 4,
      notes: 'Mastered 2-pointer Lomuto and Hoare schemes.',
      timestamp: Date.now() - 3600000 * 20
    },
    {
      id: 'fs-2',
      topic: 'Relational Algebra & SQL Joins',
      subject: 'DBMS',
      durationMinutes: 25,
      confidence: 3,
      notes: 'Understood theta joins vs natural joins.',
      timestamp: Date.now() - 3600000 * 10
    },
    {
      id: 'fs-3',
      topic: 'TCP vs UDP Protocols',
      subject: 'Networks',
      durationMinutes: 30,
      confidence: 4,
      notes: 'Reviewed sliding window and congestion control.',
      timestamp: Date.now() - 3600000 * 2
    }
  ],
  quizzes: [
    {
      id: 'qz-1',
      topic: 'Algorithms',
      score: 4,
      total: 5,
      accuracy: 80,
      weakTopics: ['QuickSelect Worst Case'],
      timestamp: Date.now() - 86400000
    },
    {
      id: 'qz-2',
      topic: 'DBMS',
      score: 3,
      total: 5,
      accuracy: 60,
      weakTopics: ['B-Tree Index Splitting'],
      timestamp: Date.now() - 43200000
    }
  ],
  subjects: [
    { name: 'Algorithms', mastery: 82, totalMinutes: 240 },
    { name: 'DBMS', mastery: 68, totalMinutes: 180 },
    { name: 'Networks', mastery: 75, totalMinutes: 150 }
  ],
  weakTopics: ['B-Tree Indexing', 'Graph BFS/DFS Cycle Detection', 'Dynamic Programming Memoization'],
  exams: [
    { id: 'ex-1', title: 'Data Structures Midterm Exam', subject: 'Algorithms', daysLeft: 8, date: 'Oct 8' },
    { id: 'ex-2', title: 'Database Systems Assessment', subject: 'DBMS', daysLeft: 18, date: 'Oct 18' }
  ],
  currentPlan: null
};

class Store {
  constructor() {
    this.state = this.load();
    this.updateStreak();
  }

  load() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        return { ...defaultState, ...JSON.parse(data) };
      }
    } catch (e) {
      console.warn('Could not read from localStorage, using default state');
    }
    return { ...defaultState };
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.warn('Could not save to localStorage', e);
    }
  }

  updateStreak() {
    const today = new Date().toISOString().split('T')[0];
    if (this.state.lastActiveDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      if (this.state.lastActiveDate === yesterday) {
        this.state.streak += 1;
      }
      this.state.lastActiveDate = today;
      this.save();
    }
  }

  addTask(task) {
    this.state.tasks.unshift({
      id: 'task-' + Date.now(),
      title: task.title,
      subject: task.subject || 'General',
      duration: task.duration || '45 mins',
      priority: task.priority || 'medium',
      completed: false,
      date: new Date().toISOString().split('T')[0]
    });
    this.save();
  }

  toggleTask(taskId) {
    const task = this.state.tasks.find(t => t.id === taskId);
    if (task) {
      task.completed = !task.completed;
      this.save();
    }
  }

  addSession(session) {
    this.state.sessions.unshift({
      id: 'fs-' + Date.now(),
      ...session,
      timestamp: Date.now()
    });

    // Update subject time
    const subj = this.state.subjects.find(s => s.name.toLowerCase() === (session.subject || '').toLowerCase());
    if (subj) {
      subj.totalMinutes += session.durationMinutes || 25;
    } else if (session.subject) {
      this.state.subjects.push({
        name: session.subject,
        mastery: 70,
        totalMinutes: session.durationMinutes || 25
      });
    }

    this.save();
  }

  addQuizResult(result) {
    this.state.quizzes.unshift({
      id: 'qz-' + Date.now(),
      ...result,
      timestamp: Date.now()
    });

    // Add weak topics if any
    if (result.weakTopics && result.weakTopics.length > 0) {
      result.weakTopics.forEach(wt => {
        if (!this.state.weakTopics.includes(wt)) {
          this.state.weakTopics.unshift(wt);
        }
      });
      this.state.weakTopics = this.state.weakTopics.slice(0, 8);
    }

    this.save();
  }

  setTheme(theme) {
    this.state.theme = theme;
    this.save();
  }
}

const store = new Store();

// ==========================================
// 2. Global DOM & Application State
// ==========================================
let currentQuizData = null;
let currentQuestionIndex = 0;
let quizScore = 0;
let quizUserAnswers = [];

let timerInterval = null;
let timerSecondsLeft = 25 * 60;
let timerTotalSeconds = 25 * 60;
let timerIsRunning = false;
let selectedConfidence = 3;

let activeChatMode = 'default';

// ==========================================
// 3. UI Helpers
// ==========================================
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${type === 'success' ? '✓' : (type === 'error' ? '✕' : 'ℹ')}</span> <span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 200);
  }, 3200);
}

function showLoading(text = 'Gemini is thinking...') {
  const loading = document.getElementById('loading');
  const loadingText = document.getElementById('loading-text');
  loadingText.textContent = text;
  loading.classList.remove('hidden');
}

function hideLoading() {
  document.getElementById('loading').classList.add('hidden');
}

function formatTime(timestamp) {
  const d = new Date(timestamp);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// ==========================================
// 4. View Switching & Theme Navigation
// ==========================================
function initNavigation() {
  const navTabs = document.querySelectorAll('.nav-tab');
  navTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const viewId = tab.dataset.view;
      switchView(viewId);
    });
  });

  // Theme toggle
  const themeToggle = document.getElementById('theme-toggle');
  const themeIcon = document.getElementById('theme-icon');

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
  }

  applyTheme(store.state.theme);

  themeToggle.addEventListener('click', () => {
    const nextTheme = store.state.theme === 'dark' ? 'light' : 'dark';
    store.setTheme(nextTheme);
    applyTheme(nextTheme);
  });

  // Date banner
  const liveDate = document.getElementById('live-date');
  if (liveDate) {
    const options = { weekday: 'short', month: 'short', day: 'numeric' };
    liveDate.textContent = new Date().toLocaleDateString(undefined, options);
  }
}

function switchView(viewId) {
  document.querySelectorAll('.nav-tab').forEach(tab => {
    const isActive = tab.dataset.view === viewId;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });

  document.querySelectorAll('.app-view').forEach(view => {
    view.classList.toggle('active', view.id === `view-${viewId}`);
  });

  // Render view-specific content
  if (viewId === 'dashboard') renderDashboard();
  if (viewId === 'analytics') renderAnalytics();
}

// ==========================================
// 5. Dashboard Controller
// ==========================================
function renderDashboard() {
  // 1. Streak
  document.getElementById('header-streak-count').textContent = store.state.streak;
  document.getElementById('dash-streak-number').textContent = store.state.streak;

  // 2. Today's progress calculation
  const totalTasks = store.state.tasks.length;
  const completedTasks = store.state.tasks.filter(t => t.completed).length;
  const percent = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  document.getElementById('dash-progress-percent').textContent = `${percent}%`;
  document.getElementById('dash-progress-fraction').textContent = `${completedTasks}/${totalTasks} done`;
  document.getElementById('dash-progress-status').textContent = percent === 100 ? 'All Tasks Done! 🎉' : (percent > 0 ? 'Good momentum!' : 'Ready to start');

  // Today's studied time from sessions
  const todayStart = new Date().setHours(0,0,0,0);
  const minutesToday = store.state.sessions
    .filter(s => s.timestamp >= todayStart)
    .reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
  document.getElementById('dash-time-studied').textContent = `${minutesToday}m studied today`;

  // Animate radial meter (circumference = 2 * PI * 40 ≈ 251.2)
  const meter = document.getElementById('dash-radial-meter');
  const circumference = 251.2;
  const offset = circumference - (percent / 100) * circumference;
  meter.style.strokeDashoffset = offset;

  // 3. Exam countdown
  if (store.state.exams.length > 0) {
    const nextExam = store.state.exams[0];
    document.getElementById('dash-next-exam-days').textContent = nextExam.daysLeft;
    document.getElementById('dash-next-exam-title').textContent = nextExam.title;
  }

  // 4. Weekly hours
  const sevenDaysAgo = Date.now() - 7 * 86400000;
  const weeklyMins = store.state.sessions
    .filter(s => s.timestamp >= sevenDaysAgo)
    .reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
  document.getElementById('dash-weekly-hours').textContent = (weeklyMins / 60).toFixed(1);

  // 5. Tasks checklist
  const taskList = document.getElementById('dash-task-list');
  taskList.innerHTML = '';

  if (store.state.tasks.length === 0) {
    taskList.innerHTML = `<div class="empty-state" style="padding: 16px;"><p>No tasks scheduled. Add one below!</p></div>`;
  } else {
    store.state.tasks.forEach(task => {
      const item = document.createElement('div');
      item.className = `task-item ${task.completed ? 'completed' : ''}`;
      item.innerHTML = `
        <div class="task-left">
          <input type="checkbox" class="task-checkbox" data-id="${task.id}" ${task.completed ? 'checked' : ''}>
          <div class="task-details">
            <span class="task-text">${escapeHtml(task.title)}</span>
            <span class="task-sub">${escapeHtml(task.subject)}</span>
          </div>
        </div>
        <div class="task-right">
          <span class="duration-tag">⏱️ ${escapeHtml(task.duration)}</span>
          <span class="priority-badge ${task.priority}">${task.priority}</span>
        </div>
      `;

      item.querySelector('.task-checkbox').addEventListener('change', () => {
        store.toggleTask(task.id);
        renderDashboard();
      });

      taskList.appendChild(item);
    });
  }

  // 6. Exams list
  const examList = document.getElementById('dash-exam-list');
  examList.innerHTML = '';
  store.state.exams.forEach(exam => {
    const row = document.createElement('div');
    row.className = 'exam-item';
    row.innerHTML = `
      <div class="exam-info">
        <h4>${escapeHtml(exam.title)}</h4>
        <p>${escapeHtml(exam.subject)} • Target Date: ${escapeHtml(exam.date)}</p>
      </div>
      <div class="exam-badge">${exam.daysLeft} days left</div>
    `;
    examList.appendChild(row);
  });

  // 7. Subject mastery list
  const subjectList = document.getElementById('dash-subject-list');
  subjectList.innerHTML = '';
  store.state.subjects.forEach(subj => {
    const hours = (subj.totalMinutes / 60).toFixed(1);
    const item = document.createElement('div');
    item.className = 'subject-item';
    item.innerHTML = `
      <div class="subject-item-header">
        <span>${escapeHtml(subj.name)}</span>
        <span>${subj.mastery}% Mastery • ${hours} hrs</span>
      </div>
      <div class="subject-bar-track">
        <div class="subject-bar-fill" style="width: ${subj.mastery}%;"></div>
      </div>
    `;
    subjectList.appendChild(item);
  });

  // 8. Weak topics list
  const weakList = document.getElementById('dash-weak-topics-list');
  weakList.innerHTML = '';
  store.state.weakTopics.forEach(topic => {
    const tag = document.createElement('button');
    tag.type = 'button';
    tag.className = 'weak-topic-tag';
    tag.innerHTML = `<span>⚠️</span> <span>${escapeHtml(topic)}</span>`;
    tag.title = 'Click to quiz on this weak topic';
    tag.addEventListener('click', () => {
      switchView('quiz');
      document.getElementById('quiz-topic-input').value = topic;
    });
    weakList.appendChild(tag);
  });

  // 9. Load AI Recommendations if not already loaded
  fetchDashboardRecommendations();
}

let recommendationsFetched = false;
async function fetchDashboardRecommendations() {
  if (recommendationsFetched) return;
  recommendationsFetched = true;

  try {
    const response = await fetch('/api/planner/recommendations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subjects: store.state.subjects.map(s => s.name),
        streak: store.state.streak,
        completedTasksCount: store.state.tasks.filter(t => t.completed).length,
        totalTasksCount: store.state.tasks.length,
        weakTopics: store.state.weakTopics
      })
    });

    const data = await response.json();
    if (data.recommendations) {
      renderRecommendations(data);
    }
  } catch (err) {
    console.warn('Could not load AI recommendations', err);
  }
}

function renderRecommendations(data) {
  if (data.motivationQuote) {
    document.getElementById('dash-motivation-quote').textContent = data.motivationQuote;
  }

  const container = document.getElementById('dash-recommendations-list');
  container.innerHTML = '';

  data.recommendations.slice(0, 3).forEach(rec => {
    const item = document.createElement('div');
    item.className = 'rec-item';
    item.innerHTML = `
      <div class="rec-content">
        <h4>${escapeHtml(rec.title)}</h4>
        <p>${escapeHtml(rec.description)}</p>
      </div>
      <button class="rec-action-btn" data-action="${rec.actionType}" data-subject="${escapeHtml(rec.subject || '')}">
        ${rec.actionType === 'quiz' ? '🎯 Quiz' : (rec.actionType === 'focus' ? '⏱️ Focus' : '💬 Review')}
      </button>
    `;

    item.querySelector('.rec-action-btn').addEventListener('click', (e) => {
      const action = e.target.dataset.action;
      if (action === 'quiz') {
        switchView('quiz');
        if (store.state.weakTopics.length > 0) {
          document.getElementById('quiz-topic-input').value = store.state.weakTopics[0];
        }
      } else if (action === 'focus') {
        switchView('focus');
      } else {
        switchView('chat');
      }
    });

    container.appendChild(item);
  });
}

// Quick Actions Buttons in Dashboard
function initQuickActions() {
  document.getElementById('qa-focus-btn').addEventListener('click', () => switchView('focus'));
  document.getElementById('qa-quiz-btn').addEventListener('click', () => switchView('quiz'));
  document.getElementById('qa-buddy-btn').addEventListener('click', () => switchView('chat'));
  document.getElementById('qa-plan-btn').addEventListener('click', () => switchView('planner'));

  document.getElementById('refresh-recommendation-btn').addEventListener('click', () => {
    recommendationsFetched = false;
    showToast('Refreshing recommendations...', 'info');
    fetchDashboardRecommendations();
  });

  // Task Add Modal
  const modal = document.getElementById('add-task-modal');
  document.getElementById('dash-add-task-btn').addEventListener('click', () => {
    modal.classList.remove('hidden');
  });

  document.getElementById('close-task-modal').addEventListener('click', () => {
    modal.classList.add('hidden');
  });

  document.getElementById('cancel-task-btn').addEventListener('click', () => {
    modal.classList.add('hidden');
  });

  document.getElementById('quick-task-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('task-title-input').value.trim();
    const subject = document.getElementById('task-subject-input').value.trim();
    const priority = document.getElementById('task-priority-input').value;
    const duration = document.getElementById('task-duration-input').value;

    if (title) {
      store.addTask({ title, subject, priority, duration });
      modal.classList.add('hidden');
      document.getElementById('quick-task-form').reset();
      showToast('Task added to schedule!', 'success');
      renderDashboard();
    }
  });

  // Add exam button simple prompt
  document.getElementById('dash-add-exam-btn').addEventListener('click', () => {
    const title = prompt('Exam or Target Milestone Title:');
    if (!title) return;
    const subject = prompt('Subject (e.g. Algorithms):') || 'General';
    const days = parseInt(prompt('Days remaining until exam:'), 10) || 14;

    store.state.exams.push({
      id: 'ex-' + Date.now(),
      title,
      subject,
      daysLeft: days,
      date: `In ${days} days`
    });
    store.save();
    renderDashboard();
    showToast('Exam added!', 'success');
  });
}

// ==========================================
// 6. AI Study Planner Controller
// ==========================================
function initPlanner() {
  const form = document.getElementById('study-planner-form');
  const emptyState = document.getElementById('plan-empty-state');
  const timeline = document.getElementById('plan-schedule-timeline');
  const planActions = document.getElementById('plan-actions');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const subjects = document.getElementById('planner-subjects').value.trim();
    const topics = document.getElementById('planner-topics').value.trim();
    const examDate = document.getElementById('planner-exam-date').value;
    const hoursPerDay = document.getElementById('planner-hours').value;
    const studyDays = document.getElementById('planner-days').value;
    const knowledgeLevel = document.getElementById('planner-level').value;
    const weakTopics = document.getElementById('planner-weak-topics').value.trim();

    try {
      showLoading('Gemini is generating your personalized study roadmap...');
      const response = await fetch('/api/planner/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjects,
          topics,
          examDate,
          hoursPerDay,
          studyDays,
          knowledgeLevel,
          weakTopics
        })
      });

      const data = await response.json();
      if (!response.ok || data.error) {
        throw new Error(data.error || 'Failed to generate study plan');
      }

      store.state.currentPlan = data.plan;
      store.save();
      renderStudyPlan(data.plan);
      showToast('Study Plan successfully generated!', 'success');
    } catch (err) {
      console.error('Plan generation error:', err);
      showToast(err.message, 'error');
    } finally {
      hideLoading();
    }
  });

  document.getElementById('regenerate-plan-btn').addEventListener('click', () => {
    form.dispatchEvent(new Event('submit'));
  });

  document.getElementById('apply-plan-tasks-btn').addEventListener('click', () => {
    if (!store.state.currentPlan || !store.state.currentPlan.schedule) return;

    let addedCount = 0;
    const day1 = store.state.currentPlan.schedule[0];
    if (day1 && day1.tasks) {
      day1.tasks.forEach(t => {
        store.addTask({
          title: `${t.topic} (${t.studyActivity})`,
          subject: t.subject,
          duration: t.estimatedDuration,
          priority: t.priority
        });
        addedCount++;
      });
    }

    renderDashboard();
    showToast(`Added ${addedCount} tasks from Day 1 to your checklist!`, 'success');
  });

  // If there's already a plan in storage, render it
  if (store.state.currentPlan) {
    renderStudyPlan(store.state.currentPlan);
  }
}

function renderStudyPlan(plan) {
  const emptyState = document.getElementById('plan-empty-state');
  const timeline = document.getElementById('plan-schedule-timeline');
  const planActions = document.getElementById('plan-actions');

  document.getElementById('plan-title').textContent = plan.planTitle || 'Your Personalized Study Plan';
  document.getElementById('plan-overview').textContent = plan.overview || '';

  emptyState.style.display = 'none';
  timeline.style.display = 'flex';
  planActions.style.display = 'flex';

  timeline.innerHTML = '';

  (plan.schedule || []).forEach(day => {
    const dayCard = document.createElement('div');
    dayCard.className = 'plan-day-card';

    let tasksHtml = '';
    (day.tasks || []).forEach(task => {
      tasksHtml += `
        <div class="plan-task-box">
          <div class="plan-task-meta">
            <span class="plan-task-subject">${escapeHtml(task.subject)}</span>
            <span class="priority-badge ${task.priority}">${task.priority}</span>
          </div>
          <h4 class="plan-task-topic">${escapeHtml(task.topic)}</h4>
          <p class="plan-task-activity">${escapeHtml(task.studyActivity)}</p>
          <div class="plan-task-footer">
            <span class="duration-tag">⏱️ ${escapeHtml(task.estimatedDuration)}</span>
            <span class="plan-revision-flag">🔄 ${escapeHtml(task.revisionRequirement)}</span>
          </div>
        </div>
      `;
    });

    dayCard.innerHTML = `
      <div class="plan-day-header">
        <div class="plan-day-title">
          <span class="plan-day-badge">Day ${day.dayNumber}</span>
          <span class="plan-day-name">${escapeHtml(day.dayOfWeek)} (${escapeHtml(day.date)})</span>
        </div>
        <span class="plan-daily-focus">${escapeHtml(day.dailyFocus)}</span>
      </div>
      <div class="plan-tasks-grid">
        ${tasksHtml}
      </div>
    `;

    timeline.appendChild(dayCard);
  });
}

// ==========================================
// 7. AI Quiz Arena Controller
// ==========================================
function initQuiz() {
  const form = document.getElementById('quiz-start-form');
  const setupStage = document.getElementById('quiz-setup-stage');
  const activeStage = document.getElementById('quiz-active-stage');
  const resultsStage = document.getElementById('quiz-results-stage');

  // Topic chip click handler
  document.querySelectorAll('.topic-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.getElementById('quiz-topic-input').value = chip.dataset.topic;
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const topic = document.getElementById('quiz-topic-input').value.trim();
    if (!topic) return;

    try {
      showLoading(`Generating 5 MCQs on "${topic}" with Gemini...`);
      const response = await fetch('/api/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic })
      });

      const data = await response.json();
      if (!response.ok || data.error) {
        throw new Error(data.error || 'Failed to generate quiz');
      }

      currentQuizData = data.quiz;
      startQuizSession(topic);
    } catch (err) {
      console.error('Quiz start error:', err);
      showToast(err.message, 'error');
    } finally {
      hideLoading();
    }
  });

  document.getElementById('quiz-next-btn').addEventListener('click', () => {
    currentQuestionIndex++;
    if (currentQuestionIndex < currentQuizData.questions.length) {
      displayQuizQuestion(currentQuestionIndex);
    } else {
      finishQuizSession();
    }
  });

  document.getElementById('quiz-retake-btn').addEventListener('click', () => {
    if (currentQuizData) {
      startQuizSession(currentQuizData.topic);
    }
  });

  document.getElementById('quiz-new-topic-btn').addEventListener('click', () => {
    setupStage.style.display = 'block';
    activeStage.style.display = 'none';
    resultsStage.style.display = 'none';
    document.getElementById('quiz-topic-input').value = '';
  });

  document.getElementById('quiz-goto-buddy-btn').addEventListener('click', () => {
    switchView('chat');
    const input = document.getElementById('chat-user-input');
    if (currentQuizData) {
      input.value = `I just took a quiz on ${currentQuizData.topic}. Can you explain the core concepts I should review?`;
    }
  });
}

function startQuizSession(topic) {
  currentQuestionIndex = 0;
  quizScore = 0;
  quizUserAnswers = [];

  document.getElementById('quiz-setup-stage').style.display = 'none';
  document.getElementById('quiz-results-stage').style.display = 'none';
  document.getElementById('quiz-active-stage').style.display = 'block';

  document.getElementById('quiz-active-topic').textContent = topic;
  displayQuizQuestion(0);
}

function displayQuizQuestion(index) {
  const q = currentQuizData.questions[index];
  const total = currentQuizData.questions.length;

  document.getElementById('quiz-step-label').textContent = `Question ${index + 1} of ${total}`;
  document.getElementById('quiz-running-score').textContent = quizScore;
  document.getElementById('quiz-progress-fill').style.width = `${((index + 1) / total) * 100}%`;

  document.getElementById('quiz-question-text').textContent = q.question;

  const explanationBox = document.getElementById('quiz-explanation-box');
  explanationBox.style.display = 'none';

  const optionsGrid = document.getElementById('quiz-options-grid');
  optionsGrid.innerHTML = '';

  const letters = ['A', 'B', 'C', 'D'];
  q.options.forEach((opt, optIndex) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'option-btn';
    btn.innerHTML = `
      <span class="option-letter">${letters[optIndex]}</span>
      <span class="option-text">${escapeHtml(opt)}</span>
    `;

    btn.addEventListener('click', () => handleOptionSelected(optIndex, q, btn, optionsGrid));
    optionsGrid.appendChild(btn);
  });
}

function handleOptionSelected(selectedIndex, question, selectedBtn, optionsGrid) {
  // Disable all options
  const allBtns = optionsGrid.querySelectorAll('.option-btn');
  allBtns.forEach(b => b.disabled = true);

  const isCorrect = selectedIndex === question.answerIndex;
  quizUserAnswers.push({
    questionIndex: currentQuestionIndex,
    question: question.question,
    selectedIndex,
    correctIndex: question.answerIndex,
    isCorrect
  });

  if (isCorrect) {
    quizScore++;
    selectedBtn.classList.add('correct');
  } else {
    selectedBtn.classList.add('incorrect');
    // Highlight correct one
    allBtns[question.answerIndex].classList.add('correct');
  }

  document.getElementById('quiz-running-score').textContent = quizScore;

  // Show explanation
  const explanationBox = document.getElementById('quiz-explanation-box');
  const resultTitle = document.getElementById('quiz-result-title');
  const explanationText = document.getElementById('quiz-explanation-text');

  resultTitle.textContent = isCorrect ? '✓ Correct!' : '✕ Incorrect';
  resultTitle.className = `explanation-title ${isCorrect ? 'correct' : 'incorrect'}`;
  explanationText.textContent = question.explanation;

  const isLastQuestion = currentQuestionIndex === currentQuizData.questions.length - 1;
  document.getElementById('quiz-next-btn').textContent = isLastQuestion ? 'View Results ➔' : 'Next Question ➔';

  explanationBox.style.display = 'flex';
}

function finishQuizSession() {
  document.getElementById('quiz-active-stage').style.display = 'none';
  const resultsStage = document.getElementById('quiz-results-stage');
  resultsStage.style.display = 'block';

  const total = currentQuizData.questions.length;
  const accuracy = Math.round((quizScore / total) * 100);

  document.getElementById('quiz-final-score').textContent = `${quizScore}/${total}`;
  document.getElementById('quiz-final-accuracy').textContent = `${accuracy}% Accuracy`;

  const emoji = document.getElementById('quiz-final-emoji');
  const heading = document.getElementById('quiz-results-title');
  if (accuracy >= 80) {
    emoji.textContent = '🌟';
    heading.textContent = 'Outstanding Mastery!';
  } else if (accuracy >= 60) {
    emoji.textContent = '👍';
    heading.textContent = 'Good Effort!';
  } else {
    emoji.textContent = '📚';
    heading.textContent = 'Needs More Revision';
  }

  // Identify weak areas from missed questions
  const missed = quizUserAnswers.filter(a => !a.isCorrect);
  const weakIdentified = [];
  if (missed.length > 0) {
    weakIdentified.push(currentQuizData.topic);
  }

  const analysisBox = document.getElementById('quiz-weak-analysis');
  if (missed.length === 0) {
    analysisBox.innerHTML = `
      <p style="color: var(--success); font-weight: 600;">✓ Perfect score! You have proven solid conceptual mastery in <strong>${escapeHtml(currentQuizData.topic)}</strong>.</p>
    `;
  } else {
    analysisBox.innerHTML = `
      <h4 style="margin-bottom: 6px; font-weight: 700;">💡 AI Recommendation:</h4>
      <p style="color: var(--text-secondary); margin-bottom: 10px;">
        You missed ${missed.length} question(s) in <strong>${escapeHtml(currentQuizData.topic)}</strong>. We recommend scheduling a 25-minute Focus Session on these specific sub-concepts or asking the Study Buddy for simplified examples.
      </p>
      <span class="weak-topic-tag">Added "${escapeHtml(currentQuizData.topic)}" to Weak Topics</span>
    `;
  }

  // Save to store
  store.addQuizResult({
    topic: currentQuizData.topic,
    score: quizScore,
    total,
    accuracy,
    weakTopics: weakIdentified
  });

  renderDashboard();
}

// ==========================================
// 8. Focus Mode Controller (Pomodoro)
// ==========================================
function initFocusMode() {
  const startBtn = document.getElementById('timer-start-btn');
  const pauseBtn = document.getElementById('timer-pause-btn');
  const resetBtn = document.getElementById('timer-reset-btn');
  const endBtn = document.getElementById('timer-end-btn');
  const stateBadge = document.getElementById('focus-state-badge');

  // Preset duration buttons
  document.querySelectorAll('.duration-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (timerIsRunning) return;
      document.querySelectorAll('.duration-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const mins = parseInt(btn.dataset.minutes, 10);
      setTimerDuration(mins);
    });
  });

  function setTimerDuration(minutes) {
    timerTotalSeconds = minutes * 60;
    timerSecondsLeft = timerTotalSeconds;
    updateTimerDisplay();
  }

  function updateTimerDisplay() {
    const mins = Math.floor(timerSecondsLeft / 60);
    const secs = timerSecondsLeft % 60;
    document.getElementById('timer-digits').textContent =
      `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    // Circular progress (circumference = 2 * PI * 105 ≈ 659.7)
    const ring = document.getElementById('timer-progress-ring');
    const circumference = 659.7;
    const progress = (timerTotalSeconds - timerSecondsLeft) / timerTotalSeconds;
    const offset = circumference * (1 - progress);
    ring.style.strokeDashoffset = offset;
  }

  startBtn.addEventListener('click', () => {
    timerIsRunning = true;
    startBtn.style.display = 'none';
    pauseBtn.style.display = 'inline-flex';
    endBtn.style.display = 'inline-flex';
    stateBadge.textContent = 'Focusing...';
    stateBadge.classList.add('active');

    timerInterval = setInterval(() => {
      if (timerSecondsLeft > 0) {
        timerSecondsLeft--;
        updateTimerDisplay();
      } else {
        clearInterval(timerInterval);
        handleTimerComplete();
      }
    }, 1000);
  });

  pauseBtn.addEventListener('click', () => {
    timerIsRunning = false;
    clearInterval(timerInterval);
    startBtn.style.display = 'inline-flex';
    pauseBtn.style.display = 'none';
    stateBadge.textContent = 'Paused';
    stateBadge.classList.remove('active');
  });

  resetBtn.addEventListener('click', () => {
    timerIsRunning = false;
    clearInterval(timerInterval);
    timerSecondsLeft = timerTotalSeconds;
    updateTimerDisplay();
    startBtn.style.display = 'inline-flex';
    pauseBtn.style.display = 'none';
    endBtn.style.display = 'none';
    stateBadge.textContent = 'Ready';
    stateBadge.classList.remove('active');
  });

  endBtn.addEventListener('click', () => {
    clearInterval(timerInterval);
    handleTimerComplete();
  });

  // Modal and save
  const completeModal = document.getElementById('focus-complete-modal');
  document.querySelectorAll('.conf-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.conf-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedConfidence = parseInt(btn.dataset.conf, 10);
    });
  });

  document.getElementById('save-focus-session-btn').addEventListener('click', () => {
    const topic = document.getElementById('focus-topic-input').value.trim() || 'General Focus';
    const notes = document.getElementById('focus-notes').value.trim();
    const durationCompleted = Math.max(1, Math.round((timerTotalSeconds - timerSecondsLeft) / 60));

    store.addSession({
      topic,
      subject: 'Study Session',
      durationMinutes: durationCompleted,
      confidence: selectedConfidence,
      notes
    });

    completeModal.classList.add('hidden');
    document.getElementById('focus-notes').value = '';
    resetBtn.click();
    showToast('Focus session saved to your history!', 'success');
    renderDashboard();
    renderAnalytics();
  });
}

function handleTimerComplete() {
  const completeModal = document.getElementById('focus-complete-modal');
  const topic = document.getElementById('focus-topic-input').value.trim() || 'Study Session';
  const durationCompleted = Math.max(1, Math.round((timerTotalSeconds - timerSecondsLeft) / 60));

  document.getElementById('modal-focus-duration').textContent = `${durationCompleted} minutes`;
  document.getElementById('modal-focus-topic').textContent = topic;
  completeModal.classList.remove('hidden');
}

// ==========================================
// 9. Study Analytics Controller
// ==========================================
function renderAnalytics() {
  // 1. Total study time
  const totalMins = store.state.sessions.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
  const totalHours = (totalMins / 60).toFixed(1);
  document.getElementById('analytics-total-hours').textContent = totalHours;

  // 2. Weekly study time
  const sevenDaysAgo = Date.now() - 7 * 86400000;
  const weeklyMins = store.state.sessions
    .filter(s => s.timestamp >= sevenDaysAgo)
    .reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
  document.getElementById('analytics-weekly-hours').textContent = (weeklyMins / 60).toFixed(1);

  // 3. Quiz Accuracy
  if (store.state.quizzes.length > 0) {
    const avgAcc = Math.round(
      store.state.quizzes.reduce((acc, q) => acc + q.accuracy, 0) / store.state.quizzes.length
    );
    document.getElementById('analytics-quiz-accuracy').textContent = `${avgAcc}%`;
    document.getElementById('analytics-quizzes-taken').textContent = `From ${store.state.quizzes.length} quizzes taken`;
  } else {
    document.getElementById('analytics-quiz-accuracy').textContent = 'N/A';
    document.getElementById('analytics-quizzes-taken').textContent = 'Take a quiz to see accuracy';
  }

  // 4. Tasks Completed
  const totalTasks = store.state.tasks.length;
  const completedTasks = store.state.tasks.filter(t => t.completed).length;
  document.getElementById('analytics-tasks-ratio').textContent = `${completedTasks}/${totalTasks}`;
  const taskPercent = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
  document.getElementById('analytics-tasks-percent').textContent = `${taskPercent}% completion rate`;

  // 5. Data-driven AI insights (Strictly derived from real data)
  renderRealDataInsights();

  // 6. Weekly bar chart
  renderWeeklyChart();

  // 7. Subject breakdown
  renderSubjectAnalytics();

  // 8. Strong vs weak topics
  renderMasteryBreakdown();

  // 9. Recent sessions history
  renderSessionHistory();
}

function renderRealDataInsights() {
  const list = document.getElementById('analytics-insights-list');
  list.innerHTML = '';

  const insights = [];

  // Check quiz performance
  if (store.state.quizzes.length > 0) {
    const bestQuiz = [...store.state.quizzes].sort((a, b) => b.accuracy - a.accuracy)[0];
    const lowestQuiz = [...store.state.quizzes].sort((a, b) => a.accuracy - b.accuracy)[0];

    if (bestQuiz && bestQuiz.accuracy >= 80) {
      insights.push(`Your quiz accuracy in <strong>${escapeHtml(bestQuiz.topic)}</strong> is ${bestQuiz.accuracy}%, showing strong conceptual retention.`);
    }
    if (lowestQuiz && lowestQuiz.accuracy < 70) {
      insights.push(`<strong>${escapeHtml(lowestQuiz.topic)}</strong> scored ${lowestQuiz.accuracy}% and appears to need more targeted revision.`);
    }
  }

  // Check study sessions timing
  if (store.state.sessions.length > 0) {
    const hours = store.state.sessions.map(s => new Date(s.timestamp).getHours());
    const evenings = hours.filter(h => h >= 17 && h <= 23).length;
    const mornings = hours.filter(h => h >= 6 && h < 12).length;
    const afternoons = hours.filter(h => h >= 12 && h < 17).length;

    let peakTime = 'afternoon';
    if (evenings >= mornings && evenings >= afternoons) peakTime = 'evening';
    else if (mornings >= afternoons) peakTime = 'morning';

    insights.push(`Most of your completed focus sessions happen in the <strong>${peakTime}</strong>.`);
  }

  // Check streak
  if (store.state.streak >= 3) {
    insights.push(`You have maintained an active study streak for <strong>${store.state.streak} consecutive days</strong>.`);
  }

  if (insights.length === 0) {
    insights.push('Complete your first focus session and quiz to start generating personalized data-driven insights.');
  }

  insights.forEach(text => {
    const item = document.createElement('div');
    item.className = 'insight-item';
    item.innerHTML = `<span class="insight-bullet">✦</span> <span>${text}</span>`;
    list.appendChild(item);
  });
}

function renderWeeklyChart() {
  const chart = document.getElementById('weekly-bar-chart');
  chart.innerHTML = '';

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dailyHours = [0, 0, 0, 0, 0, 0, 0];

  const now = new Date();
  const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
  startOfWeek.setHours(0,0,0,0);

  store.state.sessions.forEach(s => {
    const d = new Date(s.timestamp);
    if (d >= startOfWeek) {
      dailyHours[d.getDay()] += (s.durationMinutes || 0) / 60;
    }
  });

  const maxVal = Math.max(...dailyHours, 2.5);

  days.forEach((dayName, idx) => {
    const hrs = dailyHours[idx];
    const fillPercent = Math.min(100, Math.round((hrs / maxVal) * 100));

    const col = document.createElement('div');
    col.className = 'chart-bar-col';
    col.innerHTML = `
      <span class="chart-bar-value">${hrs > 0 ? hrs.toFixed(1) + 'h' : ''}</span>
      <div class="chart-bar-wrap">
        <div class="chart-bar-fill" style="height: ${fillPercent}%;"></div>
      </div>
      <span class="chart-bar-label">${dayName}</span>
    `;
    chart.appendChild(col);
  });
}

function renderSubjectAnalytics() {
  const container = document.getElementById('analytics-subject-breakdown');
  container.innerHTML = '';

  store.state.subjects.forEach(subj => {
    const hrs = (subj.totalMinutes / 60).toFixed(1);
    const item = document.createElement('div');
    item.className = 'subject-item';
    item.innerHTML = `
      <div class="subject-item-header">
        <span>${escapeHtml(subj.name)}</span>
        <span>${hrs} hrs logged • ${subj.mastery}% mastery</span>
      </div>
      <div class="subject-bar-track">
        <div class="subject-bar-fill" style="width: ${subj.mastery}%;"></div>
      </div>
    `;
    container.appendChild(item);
  });
}

function renderMasteryBreakdown() {
  const strongWrap = document.getElementById('analytics-strong-topics');
  const weakWrap = document.getElementById('analytics-weak-topics');

  strongWrap.innerHTML = '';
  weakWrap.innerHTML = '';

  // Strong topics (quizzes >= 80% or mastery >= 80%)
  const strong = [];
  store.state.quizzes.filter(q => q.accuracy >= 80).forEach(q => {
    if (!strong.includes(q.topic)) strong.push(q.topic);
  });
  if (strong.length === 0) strong.push('Binary Search', 'Linear Algebra Foundations');

  strong.forEach(t => {
    const chip = document.createElement('span');
    chip.className = 'topic-chip';
    chip.style.borderColor = 'var(--success)';
    chip.style.color = 'var(--success-text)';
    chip.textContent = t;
    strongWrap.appendChild(chip);
  });

  // Weak topics
  store.state.weakTopics.forEach(t => {
    const chip = document.createElement('span');
    chip.className = 'topic-chip';
    chip.style.borderColor = 'var(--warning)';
    chip.style.color = 'var(--warning-text)';
    chip.textContent = t;
    weakWrap.appendChild(chip);
  });
}

function renderSessionHistory() {
  const list = document.getElementById('analytics-session-history');
  list.innerHTML = '';

  if (store.state.sessions.length === 0) {
    list.innerHTML = `<div class="empty-state" style="padding: 12px;"><p>No sessions completed yet.</p></div>`;
    return;
  }

  store.state.sessions.slice(0, 5).forEach(s => {
    const item = document.createElement('div');
    item.className = 'session-history-item';
    item.innerHTML = `
      <div>
        <strong>${escapeHtml(s.topic)}</strong>
        <span style="color: var(--text-secondary); font-size: 11px; margin-left: 6px;">${new Date(s.timestamp).toLocaleDateString()}</span>
      </div>
      <span class="duration-tag">⏱️ ${s.durationMinutes}m</span>
    `;
    list.appendChild(item);
  });
}

// ==========================================
// 10. AI Study Buddy Chat Controller
// ==========================================
function initChatBuddy() {
  const form = document.getElementById('chat-form');
  const input = document.getElementById('chat-user-input');
  const messagesContainer = document.getElementById('chat-messages');
  const clearBtn = document.getElementById('clear-chat-btn');

  // Mode chips
  document.querySelectorAll('.mode-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.mode-chip').forEach(c => c.style.background = '');
      chip.style.background = 'var(--brand-primary-subtle)';
      activeChatMode = chip.dataset.mode;
      showToast(`Mode switched: ${chip.textContent.trim()}`, 'info');

      // Adjust placeholder
      if (activeChatMode === 'explain_simply') {
        input.placeholder = 'Enter a complex topic to explain simply...';
      } else if (activeChatMode === 'example') {
        input.placeholder = 'Enter a concept to see concrete practical examples...';
      } else if (activeChatMode === 'analogy') {
        input.placeholder = 'Enter an abstract idea to get a real-world analogy...';
      } else if (activeChatMode === 'flashcards') {
        input.placeholder = 'Enter a topic to generate study flashcards...';
      } else {
        input.placeholder = 'Ask your study question...';
      }
      input.focus();
    });
  });

  // Suggested prompts
  document.querySelectorAll('.prompt-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      input.value = pill.textContent.trim();
      form.dispatchEvent(new Event('submit'));
    });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const message = input.value.trim();
    if (!message) return;

    input.value = '';
    addChatMessage(message, 'user');

    // Add typing indicator
    const typingId = addTypingIndicator();

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          mode: activeChatMode
        })
      });

      const data = await response.json();
      removeTypingIndicator(typingId);

      if (!response.ok || data.error) {
        throw new Error(data.error || 'Failed to get response');
      }

      addChatMessage(data.response, 'assistant', message);
    } catch (err) {
      removeTypingIndicator(typingId);
      addChatMessage(`Sorry, I ran into an error: ${err.message}`, 'assistant');
    }
  });

  clearBtn.addEventListener('click', () => {
    if (confirm('Clear chat conversation?')) {
      messagesContainer.innerHTML = `
        <div class="message assistant">
          <div class="message-meta">
            <span class="sender-name">🎓 AI Study Buddy</span>
            <span class="message-time">Just now</span>
          </div>
          <div class="message-content">
            Chat cleared! What study topic would you like to explore next?
          </div>
        </div>
      `;
    }
  });
}

function addChatMessage(content, sender, originalPrompt = null) {
  const container = document.getElementById('chat-messages');
  const msg = document.createElement('div');
  msg.className = `message ${sender}`;

  const timeStr = formatTime(Date.now());
  const senderLabel = sender === 'user' ? 'You' : '🎓 AI Study Buddy';

  let actionsHtml = '';
  if (sender === 'assistant') {
    actionsHtml = `
      <div class="message-actions">
        <button class="msg-action-btn copy-btn" title="Copy response">📋 Copy</button>
        ${originalPrompt ? `<button class="msg-action-btn regen-btn" title="Regenerate response">🔄 Retry</button>` : ''}
      </div>
    `;
  }

  msg.innerHTML = `
    <div class="message-meta">
      <span class="sender-name">${senderLabel}</span>
      <span class="message-time">${timeStr}</span>
    </div>
    <div class="message-content">${escapeHtml(content)}</div>
    ${actionsHtml}
  `;

  if (sender === 'assistant') {
    const copyBtn = msg.querySelector('.copy-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(content).then(() => {
          showToast('Copied to clipboard!', 'success');
        });
      });
    }

    const regenBtn = msg.querySelector('.regen-btn');
    if (regenBtn && originalPrompt) {
      regenBtn.addEventListener('click', () => {
        document.getElementById('chat-user-input').value = originalPrompt;
        document.getElementById('chat-form').dispatchEvent(new Event('submit'));
      });
    }
  }

  container.appendChild(msg);
  container.scrollTop = container.scrollHeight;
}

function addTypingIndicator() {
  const container = document.getElementById('chat-messages');
  const id = 'typing-' + Date.now();
  const indicator = document.createElement('div');
  indicator.id = id;
  indicator.className = 'message assistant';
  indicator.innerHTML = `
    <div class="message-content" style="display: flex; gap: 4px; align-items: center;">
      <span style="font-size: 12px; color: var(--text-secondary);">AI Study Buddy is typing...</span>
    </div>
  `;
  container.appendChild(indicator);
  container.scrollTop = container.scrollHeight;
  return id;
}

function removeTypingIndicator(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

// ==========================================
// 11. Health Check & Initialization
// ==========================================
async function checkServerHealth() {
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    console.log('[StudyFlow AI] Server Health Status:', data);
  } catch (e) {
    console.warn('[StudyFlow AI] Health check warning: server might not be running on localhost:3000 yet');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initQuickActions();
  initPlanner();
  initQuiz();
  initFocusMode();
  initChatBuddy();
  renderDashboard();
  checkServerHealth();
});
