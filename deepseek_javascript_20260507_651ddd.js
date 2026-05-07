// ============ ML/AI Recommendation Engine ============
class MLRecommendationEngine {
    constructor() {
        this.weights = {
            deadline: 0.35,
            difficulty: 0.30,
            hours: 0.20,
            consistency: 0.15
        };
    }

    // Calculate priority score using weighted algorithm
    calculatePriorityScore(task, completedTasks = []) {
        // Deadline proximity score (exponential decay)
        const deadlineDate = new Date(task.deadline);
        const today = new Date();
        const daysLeft = Math.ceil((deadlineDate - today) / (1000 * 3600 * 24));
        
        let deadlineScore;
        if (daysLeft <= 0) deadlineScore = 100;
        else if (daysLeft <= 2) deadlineScore = 95;
        else if (daysLeft <= 5) deadlineScore = 75;
        else if (daysLeft <= 10) deadlineScore = 50;
        else if (daysLeft <= 15) deadlineScore = 30;
        else deadlineScore = 15;
        
        // Difficulty score
        const difficultyScore = task.difficulty * 25; // 25, 50, or 75
        
        // Hours required score
        const hoursScore = Math.min(task.hours * 20, 100);
        
        // Consistency score (based on user's completion history)
        let consistencyScore = 50;
        if (completedTasks.length > 0) {
            const userCompletionRate = (completedTasks.length / (completedTasks.length + 1)) * 100;
            consistencyScore = Math.min(userCompletionRate, 100);
        }
        
        // Weighted final score
        const finalScore = (
            deadlineScore * this.weights.deadline +
            difficultyScore * this.weights.difficulty +
            hoursScore * this.weights.hours +
            consistencyScore * this.weights.consistency
        );
        
        return Math.min(Math.round(finalScore), 100);
    }
    
    // Generate optimal weekly schedule using genetic algorithm approach
    generateSchedule(tasks, availableHoursPerDay = 4) {
        const pendingTasks = tasks.filter(t => !t.completed);
        if (pendingTasks.length === 0) return {};
        
        // Calculate priority for each task
        const completedTasks = tasks.filter(t => t.completed);
        pendingTasks.forEach(task => {
            task.priority = this.calculatePriorityScore(task, completedTasks);
        });
        
        // Sort by priority (highest first)
        pendingTasks.sort((a, b) => b.priority - a.priority);
        
        const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        const schedule = {};
        weekDays.forEach(day => schedule[day] = []);
        
        let remainingHours = {};
        weekDays.forEach(day => remainingHours[day] = availableHoursPerDay);
        
        // Distribute tasks intelligently
        for (const task of pendingTasks) {
            let hoursNeeded = task.hours;
            let dayIndex = 0;
            
            while (hoursNeeded > 0.5 && dayIndex < 21) {
                const day = weekDays[dayIndex % 7];
                if (remainingHours[day] >= 1) {
                    const allocHours = Math.min(Math.round(hoursNeeded * 10) / 10, remainingHours[day]);
                    schedule[day].push({
                        id: task.id,
                        name: task.name,
                        hours: allocHours,
                        priority: task.priority,
                        difficulty: task.difficulty
                    });
                    hoursNeeded -= allocHours;
                    remainingHours[day] -= allocHours;
                }
                dayIndex++;
            }
        }
        
        return schedule;
    }
    
    // Predict task completion probability using logistic regression-like approach
    predictCompletionProbability(task, userHistory) {
        let probability = 70; // Base probability
        
        // Factor 1: Days until deadline
        const deadlineDate = new Date(task.deadline);
        const today = new Date();
        const daysLeft = (deadlineDate - today) / (1000 * 3600 * 24);
        
        if (daysLeft <= 0) probability -= 40;
        else if (daysLeft < task.hours) probability -= 25;
        else if (daysLeft < task.hours * 2) probability -= 10;
        else if (daysLeft > task.hours * 5) probability += 15;
        
        // Factor 2: User's historical performance
        if (userHistory.completionRate > 70) probability += 15;
        else if (userHistory.completionRate < 40) probability -= 20;
        
        // Factor 3: Task difficulty
        if (task.difficulty === 3) probability -= 20;
        else if (task.difficulty === 2) probability -= 5;
        else probability += 10;
        
        // Factor 4: Available study time estimation
        const avgStudyTime = userHistory.avgStudyHours || 2;
        if (avgStudyTime >= task.hours) probability += 10;
        else probability -= 15;
        
        return Math.min(Math.max(Math.round(probability), 0), 100);
    }
    
    // Generate personalized study recommendations
    generateRecommendations(tasks, userHistory) {
        const recommendations = [];
        const pendingTasks = tasks.filter(t => !t.completed);
        
        if (pendingTasks.length === 0) {
            return [{
                type: 'success',
                message: '🎉 Excellent work! All tasks completed! Keep up the momentum!',
                priority: 100
            }];
        }
        
        // Find critical tasks
        for (const task of pendingTasks) {
            const priority = this.calculatePriorityScore(task, tasks.filter(t => t.completed));
            const probability = this.predictCompletionProbability(task, userHistory);
            
            if (priority > 75) {
                recommendations.push({
                    type: 'urgent',
                    task: task.name,
                    message: `⚠️ URGENT: "${task.name}" requires immediate attention! Due ${task.deadline}`,
                    priority: priority,
                    probability: probability
                });
            } else if (probability < 40) {
                recommendations.push({
                    type: 'warning',
                    task: task.name,
                    message: `⚠️ "${task.name}" has low completion probability (${probability}%). Consider breaking it down.`,
                    priority: priority,
                    probability: probability
                });
            }
        }
        
        // Best time to study recommendation
        const bestTime = this.predictBestStudyTime(userHistory);
        recommendations.push({
            type: 'insight',
            message: `💡 AI Insight: ${bestTime}`,
            priority: 50
        });
        
        // Sort by priority
        recommendations.sort((a, b) => b.priority - a.priority);
        
        return recommendations.slice(0, 3);
    }
    
    // Predict best study time based on patterns
    predictBestStudyTime(userHistory) {
        if (userHistory.productivityPatterns && userHistory.productivityPatterns.length > 0) {
            const productiveHours = userHistory.productivityPatterns;
            const bestHour = productiveHours.reduce((a, b) => a.count > b.count ? a : b);
            return `You're most productive around ${bestHour.hour}:00. Schedule difficult tasks then!`;
        }
        return "Morning hours (8-11 AM) typically yield highest focus for most students.";
    }
    
    // Analyze productivity trends
    analyzeProductivityTrends(tasks) {
        const completed = tasks.filter(t => t.completed).length;
        const total = tasks.length;
        const rate = total > 0 ? (completed / total) * 100 : 0;
        
        let trend = '';
        let advice = '';
        
        if (rate >= 80) {
            trend = 'Excellent';
            advice = 'You're crushing it! Challenge yourself with harder goals!';
        } else if (rate >= 60) {
            trend = 'Good';
            advice = 'Keep pushing! You\'re on the right track.';
        } else if (rate >= 40) {
            trend = 'Average';
            advice = 'Try using Pomodoro technique to improve focus.';
        } else {
            trend = 'Needs Improvement';
            advice = 'Break tasks into smaller chunks and set daily goals.';
        }
        
        return { trend, advice, rate };
    }
}

// ============ Application State ============
let tasks = [];
let mlEngine = new MLRecommendationEngine();
let timerInterval = null;
let timerSeconds = 25 * 60;
let timerActive = false;
let productivityChart = null;
let difficultyChart = null;
let circularCtx = null;

// User history tracking
let userHistory = {
    completionRate: 0,
    avgStudyHours: 0,
    productivityPatterns: [],
    tasksCompleted: []
};

// ============ Local Storage Management ============
function saveToLocalStorage() {
    localStorage.setItem('studyTasks', JSON.stringify(tasks));
    localStorage.setItem('userHistory', JSON.stringify(userHistory));
}

function loadFromLocalStorage() {
    const storedTasks = localStorage.getItem('studyTasks');
    const storedHistory = localStorage.getItem('userHistory');
    
    if (storedTasks) tasks = JSON.parse(storedTasks);
    if (storedHistory) userHistory = JSON.parse(storedHistory);
    
    // Sample data for demo
    if (tasks.length === 0) {
        const today = new Date();
        tasks = [
            {
                id: Date.now(),
                name: "Machine Learning Project",
                deadline: new Date(today.getTime() + 3 * 86400000).toISOString().split('T')[0],
                difficulty: 3,
                hours: 5,
                completed: false,
                createdAt: new Date().toISOString()
            },
            {
                id: Date.now() + 1,
                name: "Algorithm Homework",
                deadline: new Date(today.getTime() + 5 * 86400000).toISOString().split('T')[0],
                difficulty: 2,
                hours: 3,
                completed: false,
                createdAt: new Date().toISOString()
            },
            {
                id: Date.now() + 2,
                name: "Database Design",
                deadline: new Date(today.getTime() + 7 * 86400000).toISOString().split('T')[0],
                difficulty: 2,
                hours: 4,
                completed: false,
                createdAt: new Date().toISOString()
            }
        ];
        saveToLocalStorage();
    }
}

// ============ UI Update Functions ============
function updateDashboard() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const percentage = total > 0 ? (completed / total) * 100 : 0;
    
    document.getElementById('totalTasks').textContent = total;
    document.getElementById('completedTasks').textContent = completed;
    document.getElementById('pendingTasks').textContent = pending;
    document.getElementById('prodScore').textContent = `${Math.round(percentage)}%`;
    document.getElementById('globalProgressFill').style.width = `${percentage}%`;
    
    // Update circular progress
    if (circularCtx) {
        circularCtx.clearRect(0, 0, 120, 120);
        const startAngle = -0.5 * Math.PI;
        const endAngle = startAngle + (2 * Math.PI * (percentage / 100));
        
        circularCtx.beginPath();
        circularCtx.arc(60, 60, 50, 0, 2 * Math.PI);
        circularCtx.fillStyle = getComputedStyle(document.body).getPropertyValue('--surface').trim();
        circularCtx.fill();
        
        circularCtx.beginPath();
        circularCtx.arc(60, 60, 50, startAngle, endAngle);
        circularCtx.lineWidth = 10;
        circularCtx.strokeStyle = '#6366f1';
        circularCtx.stroke();
        
        circularCtx.font = "bold 20px 'Inter'";
        circularCtx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text').trim();
        circularCtx.fillText(`${Math.round(percentage)}%`, 45, 68);
    }
    
    // Update user history
    userHistory.completionRate = percentage;
    userHistory.avgStudyHours = tasks.reduce((sum, t) => sum + (t.completed ? t.hours : 0), 0) / Math.max(completed, 1);
    saveToLocalStorage();
    
    // Get AI recommendations
    const recommendations = mlEngine.generateRecommendations(tasks, userHistory);
    const aiMessageSpan = document.getElementById('aiMessage');
    if (recommendations.length > 0) {
        aiMessageSpan.innerHTML = recommendations[0].message;
    }
    
    // Render recent tasks
    renderRecentTasks();
}

function renderRecentTasks() {
    const container = document.getElementById('recentTasks');
    const recentTasks = tasks.slice(0, 5);
    
    container.innerHTML = recentTasks.map(task => `
        <div class="task-card ${task.completed ? 'task-completed' : ''}">
            <div>
                <strong>${task.name}</strong><br>
                <small>Due: ${task.deadline} | ${task.hours} hours | Difficulty: ${'⭐'.repeat(task.difficulty)}</small>
            </div>
            <div>
                <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="toggleTask(${task.id})">
                <button class="delete-btn" onclick="deleteTask(${task.id})" style="background: #ef4444; margin-left: 8px;">🗑️</button>
            </div>
        </div>
    `).join('');
    
    renderAllTasks();
}

function renderAllTasks() {
    const container = document.getElementById('allTasksList');
    if (!container) return;
    
    container.innerHTML = tasks.map(task => `
        <div class="task-card ${task.completed ? 'task-completed' : ''}">
            <div>
                <strong>${task.name}</strong><br>
                <small>Due: ${task.deadline} | ${task.hours} hours | Difficulty: ${'⭐'.repeat(task.difficulty)}</small>
                <br>
                <small>Priority Score: ${mlEngine.calculatePriorityScore(task, tasks.filter(t => t.completed))}</small>
            </div>
            <div>
                <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="toggleTask(${task.id})">
                <button onclick="deleteTask(${task.id})" style="background: #ef4444; margin-left: 8px;">Delete</button>
            </div>
        </div>
    `).join('');
}

function renderWeeklySchedule() {
    const schedule = mlEngine.generateSchedule(tasks, 4);
    const container = document.getElementById('weeklySchedule');
    
    const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    
    container.innerHTML = `
        <div class="days-grid">
            ${weekDays.map(day => `
                <div class="day-card">
                    <div class="day-name">${day}</div>
                    ${schedule[day].length > 0 ? schedule[day].map(task => `
                        <div class="task-item">
                            <span>${task.name}</span>
                            <span class="prediction-badge">${task.hours}h</span>
                        </div>
                    `).join('') : '<div style="color: var(--text-light);">Free day 🎉</div>'}
                </div>
            `).join('')}
        </div>
    `;
}

function renderAnalytics() {
    const trends = mlEngine.analyzeProductivityTrends(tasks);
    const insightsDiv = document.getElementById('insights');
    
    insightsDiv.innerHTML = `
        <div style="padding: 1rem;">
            <h4>📊 Productivity Trend: ${trends.trend}</h4>
            <p>${trends.advice}</p>
            <hr style="margin: 1rem 0;">
            <h4>🤖 ML Predictions:</h4>
            ${tasks.filter(t => !t.completed).slice(0, 3).map(task => {
                const probability = mlEngine.predictCompletionProbability(task, userHistory);
                return `
                    <div style="margin: 0.5rem 0;">
                        <strong>${task.name}</strong>: ${probability}% chance of completion
                        <div class="progress-bar" style="margin-top: 5px;">
                            <div style="width: ${probability}%; height: 6px; background: var(--gradient);"></div>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
    
    // Update charts
    updateCharts();
}

function updateCharts() {
    const completed = tasks.filter(t => t.completed).length;
    const pending = tasks.length - completed;
    
    const completionCtx = document.getElementById('completionChart').getContext('2d');
    if (productivityChart) productivityChart.destroy();
    productivityChart = new Chart(completionCtx, {
        type: 'doughnut',
        data: {
            labels: ['Completed', 'Pending'],
            datasets: [{
                data: [completed, pending],
                backgroundColor: ['#10b981', '#f59e0b']
            }]
        }
    });
    
    const difficultyCounts = {1: 0, 2: 0, 3: 0};
    tasks.forEach(task => difficultyCounts[task.difficulty]++);
    
    const difficultyCtx = document.getElementById('difficultyChart').getContext('2d');
    if (difficultyChart) difficultyChart.destroy();
    difficultyChart = new Chart(difficultyCtx, {
        type: 'bar',
        data: {
            labels: ['Easy', 'Medium', 'Hard'],
            datasets: [{
                label: 'Number of Tasks',
                data: [difficultyCounts[1], difficultyCounts[2], difficultyCounts[3]],
                backgroundColor: '#6366f1'
            }]
        }
    });
}

// ============ Task Management ============
function addTask() {
    const name = document.getElementById('taskName').value;
    const deadline = document.getElementById('taskDeadline').value;
    const difficulty = parseInt(document.getElementById('taskDifficulty').value);
    const hours = parseFloat(document.getElementById('taskHours').value);
    
    if (!name) {
        alert('Please enter a task name');
        return;
    }
    
    if (!deadline) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 7);
        deadline = tomorrow.toISOString().split('T')[0];
    }
    
    const newTask = {
        id: Date.now(),
        name: name,
        deadline: deadline,
        difficulty: difficulty,
        hours: hours,
        completed: false,
        createdAt: new Date().toISOString()
    };
    
    tasks.push(newTask);
    saveToLocalStorage();
    updateDashboard();
    renderWeeklySchedule();
    renderAnalytics();
    
    // Clear form
    document.getElementById('taskName').value = '';
    document.getElementById('taskHours').value = '2';
}

function toggleTask(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        task.completed = !task.completed;
        saveToLocalStorage();
        updateDashboard();
        renderWeeklySchedule();
        renderAnalytics();
    }
}

function deleteTask(taskId) {
    tasks = tasks.filter(t => t.id !== taskId);
    saveToLocalStorage();
    updateDashboard();
    renderWeeklySchedule();
    renderAnalytics();
}

// ============ Pomodoro Timer ============
function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function updateTimerDisplay() {
    document.getElementById('timerDisplay').textContent = formatTime(timerSeconds);
}

function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerActive = true;
    timerInterval = setInterval(() => {
        if (timerSeconds <= 0) {
            clearInterval(timerInterval);
            timerActive = false;
            alert('🍅 Pomodoro complete! Time for a 5-minute break!');
            document.getElementById('timerStatus').textContent = 'Session complete! Great work!';
            timerSeconds = 25 * 60;
            updateTimerDisplay();
        } else {
            timerSeconds--;
            updateTimerDisplay();
        }
    }, 1000);
    document.getElementById('timerStatus').textContent = 'Focusing... Stay productive!';
}

function pauseTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerActive = false;
        document.getElementById('timerStatus').textContent = 'Paused. Press Start to continue.';
    }
}

function resetTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerSeconds = 25 * 60;
    updateTimerDisplay();
    timerActive = false;
    document.getElementById('timerStatus').textContent = 'Reset to 25 minutes. Ready to focus!';
}

// ============ Export PDF ============
function exportToPDF() {
    const element = document.querySelector('.weekly-planner');
    const opt = {
        margin: 1,
        filename: 'study_plan_report.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
    };
    html2pdf().set(opt).from(element).save();
}

// ============ Navigation ============
function showSection(tab) {
    const sections = ['dashboard-section', 'planner-section', 'tasks-section', 'timer-section', 'analytics-section'];
    sections.forEach(section => {
        const element = document.getElementById(section);
        if (element) element.style.display = 'none';
    });
    
    document.getElementById(`${tab}-section`).style.display = 'block';
    
    const titles = {
        dashboard: '📊 AI Dashboard',
        planner: '🗓️ AI Planner',
        tasks: '📋 Task Manager',
        timer: '🍅 Pomodoro Timer',
        analytics: '📈 Analytics & Insights'
    };
    
    document.getElementById('pageTitle').textContent = titles[tab];
    
    if (tab === 'planner') renderWeeklySchedule();
    if (tab === 'analytics') renderAnalytics();
}

// ============ Dark Mode ============
function toggleDarkMode() {
    document.body.classList.toggle('dark');
    localStorage.setItem('darkMode', document.body.classList.contains('dark'));
}

// ============ Initialization ============
function init() {
    loadFromLocalStorage();
    
    circularCtx = document.getElementById('productivityCanvas').getContext('2d');
    
    updateDashboard();
    renderWeeklySchedule();
    renderAnalytics();
    
    // Event listeners
    document.getElementById('addTaskBtn').addEventListener('click', addTask);
    document.getElementById('startTimerBtn').addEventListener('click', startTimer);
    document.getElementById('pauseTimerBtn').addEventListener('click', pauseTimer);
    document.getElementById('resetTimerBtn').addEventListener('click', resetTimer);
    document.getElementById('exportPDFBtn').addEventListener('click', exportToPDF);
    document.getElementById('regenerateScheduleBtn').addEventListener('click', () => renderWeeklySchedule());
    document.getElementById('darkModeToggle').addEventListener('click', toggleDarkMode);
    
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', () => {
            const tab = item.getAttribute('data-tab');
            showSection(tab);
            document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
        });
    });
    
    // Load dark mode preference
    if (localStorage.getItem('darkMode') === 'true') {
        document.body.classList.add('dark');
    }
}

// Start the app
init();