document.addEventListener('DOMContentLoaded', () => {
    // Configuration
    const TOTAL_DAYS = 15;
    const SUBJECTS_DATA = [
        { id: 'coa', name: 'COA', totalChapters: 5, color: '#f43f5e' }, // Rose
        { id: 'sam', name: 'SAM', totalChapters: 4, color: '#8b5cf6' }, // Violet
        { id: 'ip', name: 'IP (HTML/CSS/JS)', totalChapters: 4, color: '#06b6d4' }, // Cyan
        { id: 'dsa', name: 'DSA', totalChapters: 6, color: '#10b981' }, // Emerald
        { id: 'oop', name: 'OOP', totalChapters: 4, color: '#f59e0b' }  // Amber
    ];

    // State
    let appState = {
        startDate: null,
        lastVisit: null,
        streak: 0,
        subjects: {}
    };

    // DOM Elements
    const subjectsContainer = document.getElementById('subjects-container');
    const overallProgressCircle = document.getElementById('overall-progress-circle');
    const totalProgressEl = document.getElementById('total-progress');
    const completedChaptersEl = document.getElementById('completed-chapters');
    const daysLeftEl = document.getElementById('days-left');
    const streakCountEl = document.getElementById('streak-count');
    const dailyChapterCountEl = document.getElementById('daily-chapter-count');
    const currentDateEl = document.getElementById('current-date');

    // Initialize
    init();

    function init() {
        loadState();
        checkStreak();
        renderSubjects();
        updateDashboard();

        // Display Date
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        currentDateEl.textContent = new Date().toLocaleDateString('en-US', options);
    }

    function loadState() {
        const stored = localStorage.getItem('examAceState');
        if (stored) {
            appState = JSON.parse(stored);
        } else {
            // First time setup
            appState.startDate = new Date().toISOString();
            appState.lastVisit = new Date().toISOString();
            appState.streak = 1;

            // Initialize subjects with chapters
            SUBJECTS_DATA.forEach(sub => {
                appState.subjects[sub.id] = Array(sub.totalChapters).fill(false); // false = not done
            });
            saveState();
        }
    }

    function saveState() {
        localStorage.setItem('examAceState', JSON.stringify(appState));
    }

    function checkStreak() {
        const today = new Date().setHours(0, 0, 0, 0);
        const lastVisit = new Date(appState.lastVisit).setHours(0, 0, 0, 0);

        if (today > lastVisit) {
            const diffDays = (today - lastVisit) / (1000 * 60 * 60 * 24);
            if (diffDays === 1) {
                appState.streak++;
            } else {
                appState.streak = 1; // Reset streak if missed a day
            }
            appState.lastVisit = new Date().toISOString();
            saveState();
        }

        streakCountEl.textContent = appState.streak;
    }

    function renderSubjects() {
        subjectsContainer.innerHTML = '';

        SUBJECTS_DATA.forEach(subject => {
            const card = document.createElement('div');
            card.className = 'subject-card';
            card.style.borderTop = `4px solid ${subject.color}`;

            // Calculate subject progress
            const chapters = appState.subjects[subject.id];
            const completed = chapters.filter(Boolean).length;
            const percent = (completed / subject.totalChapters) * 100;

            let chaptersHtml = '';
            for (let i = 0; i < subject.totalChapters; i++) {
                const isChecked = chapters[i] ? 'checked' : '';
                chaptersHtml += `
                    <label class="chapter-item">
                        <input type="checkbox" class="chapter-checkbox" data-sub="${subject.id}" data-idx="${i}" ${isChecked}>
                        <span class="chapter-name">Chapter ${i + 1}</span>
                    </label>
                `;
            }

            card.innerHTML = `
                <div class="subject-header">
                    <span class="subject-title" style="color:${subject.color}">${subject.name}</span>
                    <span class="chapter-count">${completed}/${subject.totalChapters}</span>
                </div>
                <div class="subject-progress-bar">
                    <div class="subject-progress-fill" style="width: ${percent}%; background-color: ${subject.color}"></div>
                </div>
                <div class="chapter-list">
                    ${chaptersHtml}
                </div>
            `;

            subjectsContainer.appendChild(card);
        });

        // Add event listeners to checkboxes
        document.querySelectorAll('.chapter-checkbox').forEach(cb => {
            cb.addEventListener('change', (e) => {
                const subId = e.target.getAttribute('data-sub');
                const idx = parseInt(e.target.getAttribute('data-idx'));
                toggleChapter(subId, idx, e.target.checked);
            });
        });
    }

    function toggleChapter(subId, idx, isChecked) {
        appState.subjects[subId][idx] = isChecked;
        saveState();
        renderSubjects(); // Re-render to update counts and bars
        updateDashboard();
    }

    function updateDashboard() {
        // Calculate Totals
        let totalChapters = 0;
        let totalCompleted = 0;

        SUBJECTS_DATA.forEach(sub => {
            totalChapters += sub.totalChapters;
            totalCompleted += appState.subjects[sub.id].filter(Boolean).length;
        });

        // Update Circles and stats
        const overallPercent = Math.round((totalCompleted / totalChapters) * 100);
        const circumference = 2 * Math.PI * 36;
        const offset = circumference - (overallPercent / 100) * circumference;

        overallProgressCircle.style.strokeDashoffset = offset;
        totalProgressEl.textContent = `${overallPercent}%`;
        completedChaptersEl.textContent = totalCompleted;
        // Fix for "23" hardcoded in HTML, dynamic update
        document.querySelector('.number-stat .total').textContent = `/ ${totalChapters}`;

        // Days Left Logic
        const start = new Date(appState.startDate);
        const now = new Date();
        const daysPassed = Math.floor((now - start) / (1000 * 60 * 60 * 24));
        const remaining = Math.max(0, TOTAL_DAYS - daysPassed);
        daysLeftEl.textContent = remaining;

        // Daily Goal Logic
        const remainingChapters = totalChapters - totalCompleted;
        const chaptersPerDay = remaining > 0 ? Math.ceil(remainingChapters / remaining) : remainingChapters;

        if (remaining === 0 && remainingChapters > 0) {
            dailyChapterCountEl.textContent = "ALL";
            document.querySelector('.highlight-card .sub-text').textContent = "Last day! Push hard!";
        } else if (remainingChapters === 0) {
            dailyChapterCountEl.textContent = "0";
            document.querySelector('.highlight-card .sub-text').textContent = "You are done! Good luck!";
        } else {
            dailyChapterCountEl.textContent = chaptersPerDay;
        }
    }
});
