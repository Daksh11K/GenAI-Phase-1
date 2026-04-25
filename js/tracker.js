class WellnessTracker {
    constructor() {
        this.data = window.StorageManager.getTrackerData();
        this.initDOM();
        this.bindEvents();
        this.renderState();
    }

    initDOM() {
        this.moodBtns = document.querySelectorAll('.mood-btn');
        this.moodFeedback = document.getElementById('mood-feedback');
        this.habitCheckboxes = document.querySelectorAll('.habit-checkbox input');
        
        this.metricSleep = document.getElementById('metric-sleep');
        this.metricWater = document.getElementById('metric-water');
        this.metricSteps = document.getElementById('metric-steps');
        
        this.calcScoreBtn = document.getElementById('calc-score-btn');
        this.scoreDisplay = document.getElementById('score-display');
        this.scoreValue = document.getElementById('score-value');
        this.scoreMessage = document.getElementById('score-message');
    }

    bindEvents() {
        // Mood
        this.moodBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const mood = e.target.closest('.mood-btn').dataset.mood;
                this.setMood(mood);
            });
        });

        // Habits
        this.habitCheckboxes.forEach(cb => {
            cb.addEventListener('change', (e) => {
                const habit = e.target.dataset.habit;
                this.data.habits[habit] = e.target.checked;
                this.save();
                this.calculateScore(); // auto recalc if showing
            });
        });

        // Metrics auto-save
        [this.metricSleep, this.metricWater, this.metricSteps].forEach(input => {
            input.addEventListener('input', () => {
                this.data.metrics.sleep = this.metricSleep.value;
                this.data.metrics.water = this.metricWater.value;
                this.data.metrics.steps = this.metricSteps.value;
                this.save();
            });
        });

        // Calc Score
        this.calcScoreBtn.addEventListener('click', () => {
            this.calculateScore();
            this.scoreDisplay.classList.remove('hidden');
        });
    }

    setMood(mood) {
        this.data.mood = mood;
        this.save();
        this.renderMood();
        
        // Provide some localized immediate feedback
        const messages = {
            'good': 'Glad to hear! Keep up the positive momentum. 🌟',
            'okay': 'That\'s perfectly fine. Maybe try a quick walk to boost your mood! 🌱',
            'low': 'Take it easy today. Remember to breathe and be kind to yourself. 💙'
        };
        this.moodFeedback.innerText = messages[mood];
    }

    renderMood() {
        this.moodBtns.forEach(btn => {
            if (btn.dataset.mood === this.data.mood) {
                btn.classList.add('selected');
            } else {
                btn.classList.remove('selected');
            }
        });
    }

    renderState() {
        this.renderMood();
        if (this.data.mood) {
           this.setMood(this.data.mood); // trigger text
        }
        
        this.habitCheckboxes.forEach(cb => {
            cb.checked = this.data.habits[cb.dataset.habit] || false;
        });

        this.metricSleep.value = this.data.metrics.sleep || '';
        this.metricWater.value = this.data.metrics.water || '';
        this.metricSteps.value = this.data.metrics.steps || '';
    }

    calculateScore() {
        let score = 0;
        let maxScore = 100;
        
        // Habit score (Max 50: 10 each)
        Object.values(this.data.habits).forEach(completed => {
            if (completed) score += 10;
        });

        // Sleep score (Max 20)
        const sleep = parseFloat(this.data.metrics.sleep) || 0;
        if (sleep >= 7 && sleep <= 9) score += 20;
        else if (sleep >= 5) score += 10;

        // Water score (Max 15)
        const water = parseFloat(this.data.metrics.water) || 0;
        if (water >= 8) score += 15;
        else if (water >= 4) score += 7;

        // Steps score (Max 15)
        const steps = parseInt(this.data.metrics.steps) || 0;
        if (steps >= 8000) score += 15;
        else if (steps >= 4000) score += 7;

        // Visual updates
        this.scoreValue.innerText = score;
        
        // Dynamic styling based on score
        let color = 'var(--accent-color)';
        if (score < 40) color = '#ef4444';      // Red
        else if (score < 70) color = '#f59e0b'; // Yellow

        document.querySelector('.score-circle').style.background = `conic-gradient(${color} ${score}%, var(--bg-primary) 0)`;

        // Encouraging msg
        let msg = '';
        if (score >= 80) msg = "Excellent habits today! Keep thriving! 🔥";
        else if (score >= 50) msg = "Good effort! A little more water or movement can boost this! 👍";
        else msg = "Small steps! Focus on just one healthy habit next. 🌱";
        
        this.scoreMessage.innerText = msg;
        this.scoreMessage.style.color = color;
    }

    save() {
        window.StorageManager.saveTrackerData(this.data);
    }
}

window.WellnessTracker = WellnessTracker;
