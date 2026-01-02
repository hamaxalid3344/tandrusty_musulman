// ========== Initialize ==========
let currentQuestion = 0;
let userAnswers = [];
let quizData = [];
let stats = { correct: 0, wrong: 0, total: 0 };
let answeredQuestions = new Set();
let settings = {
    darkMode: false,
    sound: true,
    themeColor: '#4F46E5',
    questionsCount: 10,
    autoNextTime: 1500
};

document.addEventListener('DOMContentLoaded', function() {
    // Show splash screen
    showSplashScreen();
    loadSettings();
    loadPDFs();
    setupCustomSelect();
    loadQuiz();
    setupNavigation();
    setupSettings(); // ئەمە هێشتا کار دەکات
    loadStats();

     // Setup install prompt
    setupInstallPrompt();
});

// ========== PWA Install Prompt ==========
let deferredPrompt;

// ========== Splash Screen ==========
function showSplashScreen() {
    const splash = document.getElementById('splash-screen');
    
    setTimeout(() => {
        splash.style.display = 'none';
        
        // Show install prompt after splash
        setTimeout(() => {
            checkInstallPrompt();
        }, 500);
    }, 3000); // 3 چرکە
}

// ========== Settings ==========
function loadSettings() {
    const saved = localStorage.getItem('app-settings');
    if (saved) {
        settings = JSON.parse(saved);
    }
    applySettings();
}

function saveSettings() {
    localStorage.setItem('app-settings', JSON.stringify(settings));
}

function applySettings() {
    // Dark Mode
    if (settings.darkMode) {
        document.body.classList.add('dark-mode');
        document.getElementById('dark-mode-toggle').checked = true;
    }
    
    // Theme Color
    document.documentElement.style.setProperty('--primary', settings.themeColor);
    
    // Sound
    document.getElementById('sound-toggle').checked = settings.sound;
    
    // Quiz Settings
    // ئەو دوو لاینە کۆنە سڕاونەتەوە
    // Custom dropdown values will be loaded in setupSettingsDropdowns()
}

function setupSettings() {
    // Dark Mode Toggle
    document.getElementById('dark-mode-toggle').addEventListener('change', (e) => {
        settings.darkMode = e.target.checked;
        document.body.classList.toggle('dark-mode', e.target.checked);
        saveSettings();
    });
    
    // Sound Toggle
    document.getElementById('sound-toggle').addEventListener('change', (e) => {
        settings.sound = e.target.checked;
        saveSettings();
        if (e.target.checked) {
            playSound('success');
        }
    });
    
    // Theme Color
    document.querySelectorAll('.color-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const color = btn.getAttribute('data-color');
            settings.themeColor = color;
            
            document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            document.documentElement.style.setProperty('--primary', color);
            
            saveSettings();
        });
        
        if (btn.getAttribute('data-color') === settings.themeColor) {
            btn.classList.add('active');
        }
    });
    
    // Quiz Settings
    setupSettingsDropdowns();
    
    // Clear Data

}

// ←←← لێرە ئەم فانکشنە نوێیە زیاد بکە ←←←
function setupSettingsDropdowns() {
    const questionsSelect = document.getElementById('questions-count-select');
    const autoNextSelect = document.getElementById('auto-next-select');
    
    // ئەگەر elements نەدۆزرانەوە، return بکە
    if (!questionsSelect || !autoNextSelect) {
        console.log('Settings dropdowns not found');
        return;
    }
    
    // Questions Count setup
    const questionsOptions = questionsSelect.querySelectorAll('.option-setting');
    
    questionsSelect.querySelector('.select-trigger-setting').addEventListener('click', () => {
        questionsSelect.classList.toggle('open');
        autoNextSelect.classList.remove('open');
    });
    
    questionsOptions.forEach(option => {
        option.addEventListener('click', () => {
            const value = option.getAttribute('data-value');
            const text = option.querySelector('span').textContent;
            
            questionsSelect.querySelector('.select-value').textContent = text;
            questionsOptions.forEach(opt => opt.classList.remove('active'));
            option.classList.add('active');
            
            settings.questionsCount = value === 'all' ? 'all' : parseInt(value);
            saveSettings();
            showNotification('✓ ژمارەی پرسیار گۆڕدرا', 'success');
            questionsSelect.classList.remove('open');
        });
    });
    
    // Auto Next Time setup
    const autoNextOptions = autoNextSelect.querySelectorAll('.option-setting');
    
    autoNextSelect.querySelector('.select-trigger-setting').addEventListener('click', () => {
        autoNextSelect.classList.toggle('open');
        questionsSelect.classList.remove('open');
    });
    
    autoNextOptions.forEach(option => {
        option.addEventListener('click', () => {
            const value = option.getAttribute('data-value');
            const text = option.querySelector('span').textContent;
            
            autoNextSelect.querySelector('.select-value').textContent = text;
            autoNextOptions.forEach(opt => opt.classList.remove('active'));
            option.classList.add('active');
            
            settings.autoNextTime = parseInt(value);
            saveSettings();
            showNotification('✓ کاتی ئۆتۆماتیک گۆڕدرا', 'success');
            autoNextSelect.classList.remove('open');
        });
    });
    
    // Close on outside click
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.custom-select-setting')) {
            questionsSelect.classList.remove('open');
            autoNextSelect.classList.remove('open');
        }
    });
}

// ========== Sound Effects ==========
function playSound(type) {
    if (!settings.sound) return;
    
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    if (type === 'success') {
        oscillator.frequency.value = 800;
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
    } else if (type === 'error') {
        oscillator.frequency.value = 200;
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
    }
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.3);
}

// ========== Navigation ==========
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const screens = document.querySelectorAll('.screen');
    
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const targetScreen = item.getAttribute('data-screen');
            switchScreen(targetScreen);
        });
    });
}

function switchScreen(targetScreen) {
    const navItems = document.querySelectorAll('.nav-item');
    const screens = document.querySelectorAll('.screen');
    
    navItems.forEach(nav => nav.classList.remove('active'));
    screens.forEach(screen => screen.classList.remove('active'));
    
    document.querySelector(`.nav-item[data-screen="${targetScreen}"]`)?.classList.add('active');
    document.getElementById(`${targetScreen}-screen`).classList.add('active');
    
    if (targetScreen === 'stats') {
        updateStatsDisplay();
    }
}

function setupMenu() {
    const menuBtn = document.getElementById('menu-btn');
    const statsBtn = document.getElementById('stats-btn');
    const sideMenu = document.getElementById('side-menu');
    const overlay = document.getElementById('overlay');
    
    menuBtn.addEventListener('click', () => {
        sideMenu.classList.add('active');
        overlay.classList.add('active');
    });
    
    statsBtn.addEventListener('click', () => {
        switchScreen('stats');
    });
    
    overlay.addEventListener('click', closeSideMenu);
}

function closeSideMenu() {
    document.getElementById('side-menu').classList.remove('active');
    document.getElementById('overlay').classList.remove('active');
}



function filterPDFs() {
    // وەرگرتنی بەهای هەڵبژێردراو لە هەر فلتەرێک
    const getSelectedValue = (id) => {
        const el = document.getElementById(id);
        if (!el) return '';
        const active = el.querySelector('.select-option.active');
        return active ? active.getAttribute('data-value') : '';
    };

    const yearVal = getSelectedValue('year-filter');
    const termVal = getSelectedValue('term-filter');
    const subjectVal = getSelectedValue('subject-filter');

    const cards = document.querySelectorAll('.pdf-card');

    cards.forEach(card => {
        const cYear = card.getAttribute('data-year');
        const cTerm = card.getAttribute('data-term');
        const cSubject = card.getAttribute('data-subject');

        // مەرج: یان فلتەر بەتاڵە (هەموو)، یان یەکسانە
        const matchYear = (yearVal === '' || cYear === yearVal);
        const matchTerm = (termVal === '' || cTerm === termVal);
        const matchSubject = (subjectVal === '' || cSubject === subjectVal);

        if (matchYear && matchTerm && matchSubject) {
            card.style.display = 'flex';
        } else {
            card.style.display = 'none';
        }
    });
}


window.selectOption = function(selectedIndex) {
    if (userAnswers[currentQuestion] !== undefined) return;
    
    const question = quizData[currentQuestion];
    userAnswers[currentQuestion] = selectedIndex;
    
    const container = document.getElementById('question-container');
    const options = container.querySelectorAll('.option-item');
    const correctIndex = question.correctAnswer;
    
    if (!options || options.length === 0) return;

    if (options[selectedIndex]) {
        if (selectedIndex === correctIndex) {
            // ئەگەر وەڵامەکە ڕاست بوو
            options[selectedIndex].classList.add('correct');
            playSound('success');
            stats.correct++;
            showNotification('ئافەرم! وەڵامەکەت ڕاستە', 'success');
        } else {
            // ئەگەر وەڵامەکە هەڵە بوو
            options[selectedIndex].classList.add('wrong');
            playSound('error');
            stats.wrong++;
            
            // ---> ئەمە زیادکرا: پەیامی هەڵە <---
            showNotification('بەداخەوە، وەڵامەکەت هەڵەیە', 'error');
        }
    }

    // نیشاندانی ڕوونکردنەوە
    const explanationBox = document.getElementById('explanation-box');
    const explanationText = document.getElementById('explanation-text');
    
    if (explanationBox && explanationText) {
        const letter = String.fromCharCode(65 + correctIndex);
        const explanation = question.explanation || `وەڵامی ڕاست بڕگەی (${letter}) ـە.`;
        
        explanationText.textContent = explanation;
        explanationBox.style.display = 'block';
        
        setTimeout(() => {
            explanationBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 100);
    }

    saveStats();
};



// لە سەرەتای فایلەکە دڵنیابە ئەمانە هەن
let quizSubjectFilter = '';
let quizYearFilter = '';

function setupQuizFilters() {
    console.log("Setting up quiz filters..."); // Debug

    // Subject Select
    const subjectSelect = document.getElementById('quiz-subject-select');
    if (!subjectSelect) {
        console.error("Subject select not found!");
        return;
    }

    const subjectOptions = subjectSelect.querySelectorAll('.select-option');
    const subjectTrigger = subjectSelect.querySelector('.select-trigger');
    const subjectText = subjectSelect.querySelector('.select-text');

    // لادانی کۆنەکان
    const newSubjTrigger = subjectTrigger.cloneNode(true);
    subjectTrigger.parentNode.replaceChild(newSubjTrigger, subjectTrigger);

    newSubjTrigger.onclick = (e) => {
        e.stopPropagation();
        subjectSelect.classList.toggle('open');
        document.getElementById('quiz-year-select')?.classList.remove('open');
    };

    subjectOptions.forEach(opt => {
        opt.onclick = (e) => {
            e.stopPropagation();
            quizSubjectFilter = opt.getAttribute('data-value');
            console.log("Subject selected:", quizSubjectFilter); // Debug
            subjectText.textContent = opt.textContent;
            subjectOptions.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
            subjectSelect.classList.remove('open');
        };
    });

    // Year Select
    const yearSelect = document.getElementById('quiz-year-select');
    if (!yearSelect) return;

    const yearOptions = yearSelect.querySelectorAll('.select-option');
    const yearTrigger = yearSelect.querySelector('.select-trigger');
    const yearText = yearSelect.querySelector('.select-text');

    const newYearTrigger = yearTrigger.cloneNode(true);
    yearTrigger.parentNode.replaceChild(newYearTrigger, yearTrigger);

    newYearTrigger.onclick = (e) => {
        e.stopPropagation();
        yearSelect.classList.toggle('open');
        document.getElementById('quiz-subject-select')?.classList.remove('open');
    };

    yearOptions.forEach(opt => {
        opt.onclick = (e) => {
            e.stopPropagation();
            quizYearFilter = opt.getAttribute('data-value');
            console.log("Year selected:", quizYearFilter); // Debug
            yearText.textContent = opt.textContent;
            yearOptions.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
            yearSelect.classList.remove('open');
        };
    });
}

function loadQuiz() {
    console.log("Loading quiz screen..."); // Debug

    const setupContainer = document.getElementById('quiz-setup-container');
    const activeContainer = document.getElementById('quiz-active-container');
    
    if (!setupContainer || !activeContainer) {
        console.error("Quiz containers missing in HTML!");
        return;
    }
    
    setupContainer.style.display = 'flex';
    activeContainer.style.display = 'none';
    
    setupQuizFilters();
    
    const startBtn = document.getElementById('start-quiz-btn');
    if (startBtn) {
        console.log("Start button found, attaching listener..."); // Debug
        const newBtn = startBtn.cloneNode(true);
        startBtn.parentNode.replaceChild(newBtn, startBtn);
        
        newBtn.addEventListener('click', function() {
            console.log("Start button clicked!"); // Debug
            startCustomQuiz();
        });
    } else {
        console.error("Start button not found!");
    }
}

function startCustomQuiz() {
    console.log("Starting custom quiz..."); // Debug
    
    // دڵنیابوونەوە لەوەی allQuestions هەیە
    if (typeof allQuestions === 'undefined' || !allQuestions || allQuestions.length === 0) {
        console.error("No questions loaded! Check data.js");
        showNotification('پرسیارەکان بارنەکراون، تکایە ئینتەرنێت پشکنە یان ڕیفرێش بکە', 'error');
        return;
    }

    let filteredQuestions = [...allQuestions];
    console.log("Total questions before filter:", filteredQuestions.length);

    if (quizSubjectFilter !== '') {
        filteredQuestions = filteredQuestions.filter(q => q.subject === quizSubjectFilter);
    }

    if (quizYearFilter !== '') {
        filteredQuestions = filteredQuestions.filter(q => q.year === quizYearFilter);
    }
    
    console.log("Questions after filter:", filteredQuestions.length);

    if (filteredQuestions.length === 0) {
        showNotification('هیچ پرسیارێک بەردەست نییە بۆ ئەم هەڵبژاردنە', 'error');
        return;
    }

    // Shuffle and Slice
    if (settings && settings.questionsCount && settings.questionsCount !== 'all') {
        filteredQuestions.sort(() => Math.random() - 0.5);
        filteredQuestions = filteredQuestions.slice(0, parseInt(settings.questionsCount));
    } else {
        filteredQuestions.sort(() => Math.random() - 0.5);
    }

    quizData = filteredQuestions;
    currentQuestion = 0;
    userAnswers = [];
    
    // Switch screens
    document.getElementById('quiz-setup-container').style.display = 'none';
    document.getElementById('quiz-active-container').style.display = 'block';
    
    displayQuestion();
    
    // Setup next button
    const nextBtn = document.getElementById('next-question-btn');
    if (nextBtn) {
        const newNextBtn = nextBtn.cloneNode(true);
        nextBtn.parentNode.replaceChild(newNextBtn, nextBtn);
        newNextBtn.addEventListener('click', nextQuestion);
    }
}


function displayQuestion() {
    const container = document.getElementById('question-container');
    const question = quizData[currentQuestion];
    
    // شاردنەوەی ڕوونکردنەوەی پرسیاری پێشوو
    const explanationBox = document.getElementById('explanation-box');
    if (explanationBox) explanationBox.style.display = 'none';
    
    if (!question) return;

    // نوێکردنەوەی پڕۆگرێس بار
    const progressFill = document.getElementById('progress-fill');
    const progressText = document.getElementById('progress-text');
    const total = quizData.length;
    
    if (progressFill) progressFill.style.width = `${((currentQuestion + 1) / total) * 100}%`;
    if (progressText) progressText.textContent = `${currentQuestion + 1}/${total}`;

    // دروستکردنی لیستەکە بە کلاسەکانی options-list و option-item
    const optionsHTML = question.options.map((option, i) => `
        <div class="option-item" onclick="window.selectOption(${i})">
            <span class="option-letter">${String.fromCharCode(65 + i)}</span>
            <span class="option-text">${option}</span>
        </div>
    `).join('');

    container.innerHTML = `
        <div class="question-header">${question.question}</div>
        <div class="options-list">${optionsHTML}</div>
    `;

    // گۆڕینی دەقی دوگمەی دواتر
    const nextBtn = document.getElementById('next-question-btn');
    if (nextBtn) {
        if (currentQuestion === quizData.length - 1) {
            nextBtn.innerHTML = '<span style="font-family: UniSIRWAN Qabas">تەواوکردن و ئەنجام</span><i class="fas fa-check-circle"></i>';
        } else {
            nextBtn.innerHTML = '<span style="font-family: UniSIRWAN Qabas">دواتر</span> <i class="fas fa-arrow-left"></i>';
        }
    }
}



// تەنها ئەم فانکشنانە بگۆڕە لە فایلی mobile-app.js

function selectOption(selected, allOptions, question) {
    if (answeredQuestions.has(currentQuestion)) {
        return;
    }
    
    allOptions.forEach(opt => opt.classList.remove('selected'));
    selected.classList.add('selected');
    
    const selectedIndex = parseInt(selected.getAttribute('data-index'));
    userAnswers[currentQuestion] = selectedIndex;
    
    const isCorrect = selectedIndex === question.correct;
    
    setTimeout(() => {
        if (isCorrect) {
            selected.classList.add('correct');
            stats.correct++;
            playSound('success');
            showNotification('وەڵامی ڕاست!', 'success');
        } else {
            selected.classList.add('wrong');
            allOptions[question.correct].classList.add('correct');
            stats.wrong++;
            playSound('error');
            showNotification('وەڵامی هەڵە!', 'error');
        }
        
        stats.total++;
        answeredQuestions.add(currentQuestion);
        saveStats();
        updateStatsDisplay();
        
        setTimeout(() => {
            if (currentQuestion < quizData.length - 1) {
                nextQuestion();
            } else {
                // کاتێک تەواو بوو، پێشتر Review Screen پیشان بدە
                showReviewScreen();
            }
        }, settings.autoNextTime);
        
    }, 300);
}

// ========== Review Screen (پیشاندانی وەڵامە ڕاستەکان) ==========
function showReviewScreen() {
    const container = document.getElementById('question-container');
    
    let reviewHTML = `
        <div class="review-header">
            <h2 style="font-size: 1.3rem; color: var(--primary); margin-bottom: 8px;">
                <i class="fas fa-clipboard-check"></i> پێداچوونەوەی وەڵامەکان
            </h2>
            <p style="color: var(--text-secondary); margin-bottom: 20px;">
                سەرجەم پرسیار و وەڵامە ڕاستەکان
            </p>
        </div>
        <div class="review-list">
    `;
    
    quizData.forEach((q, index) => {
        const userAnswer = userAnswers[index];
        const isCorrect = userAnswer === q.correct;
        const icon = isCorrect ? '<i class="fa-solid fa-check"></i>' : '<i class="fa-solid fa-xmark"></i>';
        const statusClass = isCorrect ? 'correct-item' : 'wrong-item';
        
        reviewHTML += `
            <div class="review-item ${statusClass}">
                <div class="review-question">
                    <span class="review-icon">${icon}</span>
                    <span class="review-number">${index + 1}.</span>
                    <span>${q.question}</span>
                </div>
                <div class="review-answer correct-answer">
                    <i class="fas fa-check-circle"></i>
                    <strong>وەڵامی ڕاست:</strong> ${q.options[q.correct]}
                </div>
                ${!isCorrect && userAnswer !== undefined ? `
                    <div class="review-answer wrong-answer">
                        <i class="fas fa-times-circle"></i>
                        <strong>تۆ هەڵبژاردت:</strong> ${q.options[userAnswer]}
                    </div>
                ` : ''}
            </div>
        `;
    });
    
    reviewHTML += `
        </div>
        <div class="review-actions">
            <button onclick="showFinalResults()" class="action-btn primary" style="width: 100%;">
                <span style="font-family: UniSIRWAN Qabas">بینینی ئەنجامی کۆتایی</span> </span><i class="fas fa-arrow-left"></i>
            </button>
        </div>
    `;
    
    container.innerHTML = reviewHTML;
    container.style.maxHeight = 'calc(100vh - 300px)';
    container.style.overflowY = 'auto';
    
    // دوگمەکانی خوارەوە بشارەوە
    document.querySelector('.action-buttons').style.display = 'none';
}

function showFinalResults() {
    const percentage = ((stats.correct / stats.total) * 100).toFixed(0);
    let message = '';
    let emoji = '';
    
    if (percentage >= 90) {
        message = 'نایاب! تۆ زۆر بەهرەمەندی 🌟';
        emoji = '🏆';
    } else if (percentage >= 70) {
        message = 'زۆر باش! بەردەوام بە 💪';
        emoji = '🎉';
    } else if (percentage >= 50) {
        message = 'باش بوو، بەڵام دەتوانیت باشتر بیت 📚';
        emoji = '👍';
    } else {
        message = 'پێویستە زیاتر مەشق بکەیت 📖';
        emoji = '💪';
    }
    
    const container = document.getElementById('question-container');
    container.style.maxHeight = 'none';
    container.style.overflowY = 'visible';
    
    const resultHTML = `
        <div style="text-align: center; padding: 30px;">
            <div style="font-size: 4rem; margin-bottom: 20px;">${emoji}</div>
            <h2 style="font-size: 1.5rem; margin-bottom: 16px; color: var(--primary);">تەواوبوو!</h2>
            <p style="font-size: 1.2rem; color: var(--text-secondary); margin-bottom: 24px;">${message}</p>
            <div style="font-size: 3rem; font-weight: bold; color: var(--secondary); margin-bottom: 12px;">${percentage}%</div>
            <div style="display: flex; gap: 20px; justify-content: center; margin-top: 24px;">
                <div style="text-align: center;">
                    <div style="font-size: 2rem; color: var(--secondary);">✓ ${stats.correct}</div>
                    <div style="font-size: 0.9rem; color: var(--text-secondary);">ڕاست</div>
                </div>
                <div style="text-align: center;">
                    <div style="font-size: 2rem; color: var(--danger);">✗ ${stats.wrong}</div>
                    <div style="font-size: 0.9rem; color: var(--text-secondary);">هەڵە</div>
                </div>
            </div>
            <div style="display: flex; gap: 10px; margin-top: 30px;">
                <button onclick="showReviewScreen()" style="flex: 1; padding: 14px; background: var(--warning); color: white; border: none; border-radius: 12px; font-size: 1rem; cursor: pointer;">
                    <i class="fas fa-eye"></i> وەڵامەکان
                </button>
                <button onclick="restartQuiz()" style="flex: 1; padding: 14px; background: var(--primary); color: white; border: none; border-radius: 12px; font-size: 1rem; cursor: pointer;">
                    <i class="fas fa-rotate-right"></i> دووبارە
                </button>
            </div>
        </div>
    `;
    
    container.innerHTML = resultHTML;
    document.querySelector('.action-buttons').style.display = 'none';
    playSound('success');
}

function restartQuiz() {
    answeredQuestions.clear();
    userAnswers = [];
    currentQuestion = 0;
    document.querySelector('.action-buttons').style.display = 'flex';
    loadQuiz();
}


function showAnswer() {
    const question = quizData[currentQuestion];
    const options = document.querySelectorAll('.option-item');
    
    if (!answeredQuestions.has(currentQuestion)) {
        options[question.correct].classList.add('correct');
        showNotification('💡 وەڵامی ڕاست پیشاندرا', 'info');
    }
}

function nextQuestion() {
    // دڵنیابوونەوە لەوەی وەڵام دراوەتەوە
    if (userAnswers[currentQuestion] === undefined) {
        showNotification('تکایە سەرەتا وەڵامی پرسیارەکە بدەرەوە', 'warning');
        return;
    }

    if (currentQuestion < quizData.length - 1) {
        // چوونە پرسیاری دواتر
        currentQuestion++;
        displayQuestion();
        
        // سکڕۆڵ بۆ سەرەوە
        document.getElementById('quiz-active-container').scrollIntoView({ behavior: 'smooth' });
    } else {
        // کۆتایی کوێز
        finishQuiz();
    }
}

function finishQuiz() {
    const container = document.getElementById('question-container');
    const explanationBox = document.getElementById('explanation-box');
    const nextBtn = document.getElementById('next-question-btn');
    
    // شاردنەوەی شتە زیادەکان
    if (explanationBox) explanationBox.style.display = 'none';
    if (nextBtn) nextBtn.style.display = 'none';

    // هەژمارکردنی نمرە
    let correctCount = 0;
    userAnswers.forEach((ans, index) => {
        if (ans === quizData[index].correctAnswer) correctCount++;
    });
    
    const score = Math.round((correctCount / quizData.length) * 100);
    let message = '';
    let icon = '';
    let colorClass = '';

    if (score >= 90) { message = 'نایابە!'; icon = 'fa-trophy'; colorClass = 'text-success'; }
    else if (score >= 70) { message = 'زۆر باشە!'; icon = 'fa-star'; colorClass = 'text-primary'; }
    else if (score >= 50) { message = 'باشە'; icon = 'fa-thumbs-up'; colorClass = 'text-warning'; }
    else { message = 'هەوڵ بدەرەوە'; icon = 'fa-redo'; colorClass = 'text-danger'; }

    // HTMLـی ئەنجام + دوگمەی گەڕانەوە
    container.innerHTML = `
        <div class="quiz-results" style="text-align: center; padding: 20px;">
            <div class="result-icon ${colorClass}" style="font-size: 4rem; margin-bottom: 15px;">
                <i class="fas ${icon}"></i>
            </div>
            <h2 style="margin-bottom: 10px;">${message}</h2>
            <div class="score-circle" style="
                width: 120px; height: 120px; border-radius: 50%; 
                background: var(--bg-secondary); margin: 0 auto 20px;
                display: flex; flex-direction: column; justify-content: center;
                border: 4px solid var(--primary);">
                <span style="font-size: 2rem; font-weight: bold;">${score}%</span>
                <span style="font-size: 0.9rem; opacity: 0.8;">${correctCount}/${quizData.length}</span>
            </div>
            
            <button onclick="returnToQuizSetup()" class="action-btn primary" style="width: 100%; margin-top: 20px;">
                <span style="font-family: UniSIRWAN Qabas">گەڕانەوە بۆ سەرەتا</span><i class="fas fa-home"></i>
            </button>
        </div>
    `;
}

// فەنکشنی گەڕانەوە بۆ سەرەتا
function returnToQuizSetup() {
    document.getElementById('quiz-active-container').style.display = 'none';
    document.getElementById('quiz-setup-container').style.display = 'flex';
    
    // ڕیستکردنی دوگمەی دواتر بۆ کوێزی داهاتوو
    const nextBtn = document.getElementById('next-question-btn');
    if (nextBtn) {
        nextBtn.style.display = 'block';
        nextBtn.innerHTML = '<span style="font-family: UniSIRWAN Qabas">دواتر</span> <i class="fas fa-arrow-left"></i>';
    }
}



function showFinalResults() {
    const percentage = ((stats.correct / stats.total) * 100).toFixed(0);
    let message = '';
    let emoji = '';
    
    if (percentage >= 90) {
        message = 'نایاب! تۆ زۆر بەهرەمەندی 🌟';
        emoji = '🏆';
    } else if (percentage >= 70) {
        message = 'زۆر باش! بەردەوام بە 💪';
        emoji = '🎉';
    } else if (percentage >= 50) {
        message = 'باش بوو، بەڵام دەتوانیت باشتر بیت 📚';
        emoji = '👍';
    } else {
        message = 'پێویستە زیاتر مەشق بکەیت 📖';
        emoji = '💪';
    }
    
    const resultHTML = `
        <div style="text-align: center; padding: 30px;">
            <div style="font-size: 4rem; margin-bottom: 20px;">${emoji}</div>
            <h2 style="font-size: 1.5rem; margin-bottom: 16px; color: var(--primary);">تەواوبوو!</h2>
            <p style="font-size: 1.2rem; color: var(--text-secondary); margin-bottom: 24px;">${message}</p>
            <div style="font-size: 3rem; font-weight: bold; color: var(--secondary); margin-bottom: 12px;">${percentage}%</div>
            <div style="display: flex; gap: 20px; justify-content: center; margin-top: 24px;">
                <div style="text-align: center;">
                    <div style="font-size: 2rem; color: var(--secondary);">✓ ${stats.correct}</div>
                    <div style="font-size: 0.9rem; color: var(--text-secondary);">ڕاست</div>
                </div>
                <div style="text-align: center;">
                    <div style="font-size: 2rem; color: var(--danger);">✗ ${stats.wrong}</div>
                    <div style="font-size: 0.9rem; color: var(--text-secondary);">هەڵە</div>
                </div>
            </div>
            <button onclick="restartQuiz()" style="margin-top: 30px; padding: 14px 32px; background: var(--primary); color: white; border: none; border-radius: 12px; font-size: 1rem; cursor: pointer;">
                <span style="font-family: UniSIRWAN Qabas">دەستپێکردنەوە</span></span> <i class="fas fa-rotate-right"></i>
            </button>
        </div>
    `;
    
    document.getElementById('question-container').innerHTML = resultHTML;
    playSound('success');
}

function restartQuiz() {
    answeredQuestions.clear();
    userAnswers = [];
    currentQuestion = 0;
    loadQuiz();
}

function updateProgress() {
    const progress = ((currentQuestion + 1) / quizData.length) * 100;
    document.getElementById('progress-fill').style.width = `${progress}%`;
    document.getElementById('progress-text').textContent = `${currentQuestion + 1}/${quizData.length}`;
}

// ========== Stats ==========
function loadStats() {
    const saved = localStorage.getItem('quiz-stats');
    if (saved) {
        stats = JSON.parse(saved);
    }
    updateStatsDisplay();
}

function saveStats() {
    localStorage.setItem('quiz-stats', JSON.stringify(stats));
}

function updateStatsDisplay() {
    document.getElementById('correct-stat').textContent = stats.correct;
    document.getElementById('wrong-stat').textContent = stats.wrong;
    document.getElementById('total-stat').textContent = stats.total;
}

document.getElementById('reset-btn').addEventListener('click', () => {
    if (confirm('دڵنیایت دەتەوێت هەموو ئامارەکان بسڕیتەوە؟')) {
        stats = { correct: 0, wrong: 0, total: 0 };
        saveStats();
        updateStatsDisplay();
        showNotification('✅ ئامارەکان سڕانەوە', 'success');
    }
});

// ========== Notification ==========
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        right: 50%;
        transform: translateX(50%);
        background: ${type === 'success' ? '#10B981' : type === 'error' ? '#EF4444' : '#4F46E5'};
        color: white;
        padding: 12px 24px;
        border-radius: 12px;
        font-weight: 600;
        z-index: 9999;
        animation: slideDown 0.3s ease;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        max-width: 90%;
        text-align: center;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideUp 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

const style = document.createElement('style');
style.textContent = `
    @keyframes slideDown {
        from { opacity: 0; transform: translate(50%, -20px); }
        to { opacity: 1; transform: translate(50%, 0); }
    }
    @keyframes slideUp {
        from { opacity: 1; transform: translate(50%, 0); }
        to { opacity: 0; transform: translate(50%, -20px); }
    }
`;
document.head.appendChild(style);

// ========== Custom Select Dropdown ==========
function setupCustomSelect() {
    const filters = ['year', 'term', 'subject'];

    filters.forEach(id => {
        const wrapper = document.getElementById(id + '-filter');
        if (!wrapper) return; // ئەگەر نەبوو، وازی لێ بێنە

        const trigger = wrapper.querySelector('.select-trigger');
        const options = wrapper.querySelectorAll('.select-option');
        const textLabel = wrapper.querySelector('.select-text');

        // کردنەوە و داخستن
        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            // داخستنی ئەوانی تر
            document.querySelectorAll('.custom-select').forEach(el => {
                if (el !== wrapper) el.classList.remove('open');
            });
            wrapper.classList.toggle('open');
        });

        // هەڵبژاردن
        options.forEach(opt => {
            opt.addEventListener('click', (e) => {
                e.stopPropagation();
                
                // گۆڕینی دەق
                textLabel.textContent = opt.textContent;
                
                // گۆڕینی کلاس
                options.forEach(o => o.classList.remove('active'));
                opt.classList.add('active');
                
                // داخستن
                wrapper.classList.remove('open');
                
                // جێبەجێکردنی فلتەر
                filterPDFs();
            });
        });
    });

    // داخستن کاتێک کلیک لە دەرەوە دەکرێت
    document.addEventListener('click', () => {
        document.querySelectorAll('.custom-select').forEach(el => el.classList.remove('open'));
    });
}


// گۆڕینی فانکشنی filterPDFs
function filterPDFs() {
    // ١. وەرگرتنی بەهاکان
    const getVal = (id) => {
        const el = document.getElementById(id);
        if (!el) return '';
        const active = el.querySelector('.select-option.active');
        return active ? active.getAttribute('data-value') : '';
    };

    const yearVal = getVal('year-filter');
    const termVal = getVal('term-filter');
    const subjectVal = getVal('subject-filter'); // ← زیادکراو

    // ٢. پشکنینی کارتەکان
    document.querySelectorAll('.pdf-card').forEach(card => {
        const cYear = card.getAttribute('data-year');
        const cTerm = card.getAttribute('data-term');
        const cSubject = card.getAttribute('data-subject'); // ← زیادکراو

        // مەرجەکان
        const matchYear = (yearVal === '' || cYear === yearVal);
        const matchTerm = (termVal === '' || cTerm === termVal);
        const matchSubject = (subjectVal === '' || cSubject === subjectVal); // ← زیادکراو

        // ٣. نیشاندان یان شاردنەوە
        if (matchYear && matchTerm && matchSubject) {
            card.style.display = 'flex';
        } else {
            card.style.display = 'none';
        }
    });
}


// فانکشنی loadPDFs ساکارەوە - دوو لایسەنەرەکە بسڕەوە:
function loadPDFs() {
    const container = document.getElementById('pdf-cards');
    if (!container) return;
    container.innerHTML = '';
    
    if (typeof pdfFiles === 'undefined') return;

    pdfFiles.forEach(pdf => {
        const card = document.createElement('div');
        card.className = 'pdf-card';
        // دانانی داتا بۆ فلتەرکردن - دڵنیابە ئەمانە ڕاستن
        card.setAttribute('data-year', pdf.year || '');
        card.setAttribute('data-term', pdf.term || '');
        card.setAttribute('data-subject', pdf.subject || '');
        
        card.innerHTML = `
            <div class="pdf-card-icon"><i class="fas fa-file-pdf"></i></div>
            <div class="pdf-card-content">
                <div class="pdf-card-title">${pdf.title}</div>
                <div class="pdf-card-meta">
                    <span><i class="fas fa-calendar"></i> ${pdf.year}</span>
                    <span><i class="fas fa-layer-group"></i> ${pdf.term}</span>
                    <span><i class="fas fa-book"></i> ${pdf.subject || 'گشتی'}</span>
                </div>
            </div>
        `;
        card.addEventListener('click', () => openPDFViewer(pdf));
        container.appendChild(card);
    });
}


// ========== PDF Viewer (Iframe + Download Button) ==========
function openPDFViewer(pdf) {
    // بەکارهێنانی Google Docs Viewer بۆ ئەوەی لە هەموو مۆبایلێک بکرێتەوە
    const viewerUrl = `https://docs.google.com/viewer?url=${encodeURIComponent(window.location.origin + '/' + pdf.url)}&embedded=true`;
    
    // تێبینی: ئەگەر لەسەر کۆمپیوتەری خۆت (Localhost) کار دەکەیت، Google Docs Viewer کار ناکات
    // چونکە ناتوانێت دەستی بە فایلەکانی ناو کۆمپیوتەرەکەت بگات.
    // بەڵام کە خستتە سەر سێرڤەر (وەک Vercel)، ئەوە بە باشی کار دەکات.
    
    // چارەسەری کاتی بۆ Localhost (ئەگەر URLـەکە http://localhost بێت):
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const finalUrl = isLocalhost ? pdf.url : viewerUrl;

    const viewer = document.createElement('div');
    viewer.className = 'pdf-viewer';
    viewer.innerHTML = `
        <div class="pdf-viewer-header">
            <button class="pdf-close-btn" id="pdf-close-btn">
                <i class="fas fa-arrow-right"></i>
                <span style="font-family: UniSIRWAN Qabas">گەڕانەوە</span>
            </button>
            <h3 class="pdf-viewer-title">${pdf.title}</h3>
        </div>
        
        <div class="pdf-viewer-content">
            <iframe 
                src="${finalUrl}" 
                class="pdf-iframe"
                frameborder="0"
                style="width:100%; height:100%;"
                allow="autoplay"
            ></iframe>
        </div>

        <div class="pdf-viewer-footer" style="padding: 10px; background: white; text-align: center;">
            <a href="${pdf.url}" download="${pdf.title}" class="pdf-download-btn" target="_blank" style="display: inline-block; padding: 10px 20px; background: var(--primary); color: white; text-decoration: none; border-radius: 8px;">
                <i class="fas fa-download"></i>
                داگرتنی فایل
            </a>
        </div>
    `;
    
    document.body.appendChild(viewer);
    document.body.classList.add('pdf-viewing');

    // داخستن
    document.getElementById('pdf-close-btn').addEventListener('click', closePDFViewer);
}

// function openPDFViewer(pdf) {
//     const viewer = document.createElement('div');
//     viewer.className = 'pdf-viewer';
//     viewer.innerHTML = `
//         <div class="pdf-viewer-header">
//             <button class="pdf-close-btn" id="pdf-close-btn">
//                 <i class="fas fa-arrow-right"></i>
//                 <span style="font-family: UniSIRWAN Qabas">گەڕانەوە</span>
//             </button>
//             <h3 class="pdf-viewer-title">${pdf.title}</h3>
//         </div>
        
//         <div class="pdf-viewer-content">
//             <iframe 
//                 src="${pdf.url}" 
//                 class="pdf-iframe"
//                 frameborder="0"
//             ></iframe>
//         </div>

//         <div class="pdf-viewer-footer">
//             <a href="${pdf.url}" download="${pdf.title}" class="pdf-download-btn" target="_blank">
//                 <i class="fas fa-download"></i>
//                 داگرتنی فایل
//             </a>
//         </div>
//     `;
    
//     document.body.appendChild(viewer);
//     document.body.classList.add('pdf-viewing');

//     document.getElementById('pdf-close-btn').addEventListener('click', closePDFViewer);
// }

function closePDFViewer() {
    const viewer = document.querySelector('.pdf-viewer');
    if (viewer) {
        viewer.classList.add('closing');
        setTimeout(() => {
            viewer.remove();
            document.body.classList.remove('pdf-viewing');
        }, 300);
    }
}

function handleEscapeKey(e) {
    if (e.key === 'Escape') {
        closePDFViewer();
    }
}

// ئەم فەنکشنانە زیاد بکە بۆ کۆتایی فایلەکە بۆ ئەوەی هەڵەکان نەمێنن
function setupInstallPrompt() {
    // بەتاڵە، تەنها بۆ ئەوەی هەڵە نەدات
}

function checkInstallPrompt() {
    // بەتاڵە، تەنها بۆ ئەوەی هەڵە نەدات
}
