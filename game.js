(() => {
'use strict';

const $ = id => document.getElementById(id);
const screens = ['welcome-screen', 'menu-screen', 'settings-screen', 'game-screen'];
const SAVE_KEY = '2048-saved-game';

let board;
let score = 0;
let best = +(localStorage.getItem('2048-best') || 0);
let history = null;
let won = false;
let auto = null;
let autoStartedAt = 0;
let depth = +(localStorage.getItem('2048-depth') || 3);

let playerName = localStorage.getItem('2048-player-name') || '';
let introSeen = localStorage.getItem('2048-intro-seen') === 'yes';

let difficulty = 'medium';
let difficultyReturn = 'menu';
let settingsReturn = 'menu';
let rulesReturnScreen = null;
let gameOver = false;

let smartRemainingMs = 20000;
let hintsRemaining = 2;
let lastDisplayedSeconds = -1;

const dirs = ['left', 'right', 'up', 'down'];

const LIMITS = {
    easy:   { time: 30000, hints: 3 },
    medium: { time: 20000, hints: 2 },
    hard:   { time: 10000, hints: 1 }
};

/* SAVE AND LOAD */

function savedGame() {
    try {
        return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    } catch {
        return null;
    }
}

function hasSavedGame() {
    const s = savedGame();
    return !!(s && Array.isArray(s.board) && s.board.length === 4);
}

function saveGame() {
    if (!board) return;

    const data = {
        board,
        score,
        history,
        won,
        difficulty,
        gameOver,
        smartRemainingMs,
        hintsRemaining
    };

    localStorage.setItem(SAVE_KEY, JSON.stringify(data));

    $('continue-game').classList.remove('hidden');
}

function clearSavedGame() {
    localStorage.removeItem(SAVE_KEY);
    $('continue-game').classList.add('hidden');
}

/* SCREEN NAVIGATION */

function showScreen(id) {
    screens.forEach(s => {
        $(s).classList.toggle('hidden', s !== id);
    });

    $('header-menu').classList.toggle(
        'hidden',
        id === 'welcome-screen' || id === 'menu-screen'
    );

    $('header-player').textContent =
        playerName ? 'Player: ' + playerName : '';

    if (id === 'menu-screen') {
        $('menu-greeting').textContent =
            playerName ? 'Welcome, ' + playerName + '!' : 'Welcome, Player!';

        $('menu-best').textContent = best;
        $('continue-game').classList.toggle('hidden', !hasSavedGame());
    }
}

function openWelcome() {
    stopAuto();

    $('welcome-name').textContent =
        playerName ? ', ' + playerName : '';

    $('welcome-screen').classList.remove('hidden');

    screens.filter(s => s !== 'welcome-screen').forEach(s => {
        $(s).classList.add('hidden');
    });

    $('header-menu').classList.add('hidden');
}

function openMenu() {
    stopAuto();

    $('pause-modal').classList.add('hidden');
    $('difficulty-modal').classList.add('hidden');
    $('rules-modal').classList.add('hidden');

    saveGame();
    showScreen('menu-screen');
}

function openSettings(returnTo) {
    stopAuto();

    settingsReturn = returnTo || 'menu';

    $('player-name').value = playerName;
    $('theme').value = localStorage.getItem('2048-theme') || 'system';
    $('depth').value = depth;
    $('depth-label').textContent = depth;

    showScreen('settings-screen');
}

function backFromSettings() {
    if (settingsReturn === 'pause') {
        $('settings-screen').classList.add('hidden');
        $('game-screen').classList.remove('hidden');
        $('pause-modal').classList.remove('hidden');
    } else if (settingsReturn === 'game') {
        showScreen('game-screen');
    } else {
        openMenu();
    }
}

function openDifficulty(from) {
    stopAuto();

    difficultyReturn = from || 'menu';
    $('difficulty-modal').classList.remove('hidden');
}

function closeDifficulty() {
    $('difficulty-modal').classList.add('hidden');

    if (difficultyReturn === 'pause') {
        $('pause-modal').classList.remove('hidden');
    }
}

function openPause() {
    if (!board) return;

    stopAuto();
    saveGame();

    $('pause-modal').classList.remove('hidden');
}

function resumeGame() {
    $('pause-modal').classList.add('hidden');
    $('difficulty-modal').classList.add('hidden');

    showScreen('game-screen');

    $('status').textContent = 'Game resumed.';
    render();
}

/* RULES */

function openRules() {
    rulesReturnScreen = screens.find(id =>
        !$(id).classList.contains('hidden')
    ) || 'menu-screen';

    $('rules-modal').classList.remove('hidden');
}

function closeRules() {
    $('rules-modal').classList.add('hidden');

    if (rulesReturnScreen) {
        showScreen(rulesReturnScreen);
    }

    rulesReturnScreen = null;
}

/* NAVIGATION BUTTONS */

$('welcome-continue').onclick = () => {
    localStorage.setItem('2048-intro-seen', 'yes');
    introSeen = true;

    openMenu();
};

$('new-game').onclick = () => openDifficulty('menu');
$('continue-game').onclick = continueGame;
$('open-settings').onclick = () => openSettings('menu');

$('replay-intro').onclick = openWelcome;
$('settings-replay-intro').onclick = openWelcome;

$('settings-back').onclick = backFromSettings;

$('header-menu').onclick = openMenu;

$('brand-home').onclick = e => {
    e.preventDefault();
    openMenu();
};

$('side-menu').onclick = openMenu;
$('side-settings').onclick = () => openSettings('game');
$('pause-game').onclick = openPause;

$('pause-continue').onclick = resumeGame;

$('pause-new').onclick = () => {
    $('pause-modal').classList.add('hidden');
    openDifficulty('pause');
};

$('pause-menu').onclick = openMenu;

$('pause-settings').onclick = () => {
    $('pause-modal').classList.add('hidden');
    openSettings('pause');
};

$('difficulty-close').onclick = closeDifficulty;
$('difficulty-back').onclick = closeDifficulty;

document.querySelectorAll('[data-difficulty]').forEach(btn => {
    btn.onclick = () => startGame(btn.dataset.difficulty);
});

/* RULES BUTTONS */

$('settings-howto').onclick = openRules;
$('game-howto').onclick = openRules;
$('rules-close').onclick = closeRules;
$('rules-done').onclick = closeRules;

/* PLAYER PROFILE */

$('save-name').onclick = () => {
    playerName = $('player-name').value.trim().slice(0, 24);

    localStorage.setItem('2048-player-name', playerName);

    $('name-feedback').textContent = 'Name saved.';

    $('header-player').textContent =
        playerName ? 'Player: ' + playerName : '';

    if (board) saveGame();
};

/* APPEARANCE */

const themeSelect = $('theme');
const themeDescription = $('theme-description');

function setTheme(theme) {
    const systemDark = window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;

    const dark = theme === 'dark' ||
        (theme === 'system' && systemDark);

    document.body.classList.toggle('dark', dark);

    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';

    localStorage.setItem('2048-theme', theme);

    if (themeDescription) {
        if (theme === 'light') {
            themeDescription.textContent =
                'Light mode is currently active.';
        } else if (theme === 'dark') {
            themeDescription.textContent =
                'Dark mode is currently active.';
        } else {
            themeDescription.textContent =
                "System default follows your device's appearance setting.";
        }
    }
}

themeSelect.onchange = e => {
    setTheme(e.target.value);
};

const savedTheme = localStorage.getItem('2048-theme') || 'system';

themeSelect.value = savedTheme;
setTheme(savedTheme);

/* FOLLOW DEVICE APPEARANCE WHEN SYSTEM DEFAULT IS SELECTED */

if (window.matchMedia) {
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

    const handleSystemThemeChange = () => {
        const selectedTheme =
            localStorage.getItem('2048-theme') || 'system';

        if (selectedTheme === 'system') {
            setTheme('system');
        }
    };

    if (systemTheme.addEventListener) {
        systemTheme.addEventListener('change', handleSystemThemeChange);
    } else if (systemTheme.addListener) {
        systemTheme.addListener(handleSystemThemeChange);
    }
}

/* SMART PLAY SEARCH DEPTH */

$('depth').oninput = e => {
    depth = +e.target.value;

    $('depth-label').textContent = depth;

    localStorage.setItem('2048-depth', depth);
};

/* DIFFICULTY LIMITS */

function resetLimits(level) {
    const limits = LIMITS[level] || LIMITS.medium;

    smartRemainingMs = limits.time;
    hintsRemaining = limits.hints;

    lastDisplayedSeconds = -1;

    updateSmartButtons();
}

function getRemainingSeconds() {
    return Math.ceil(smartRemainingMs / 1000);
}

function updateSmartButtons() {
    const seconds = getRemainingSeconds();

    $('autoplay').textContent = auto
        ? 'Ⅱ Smart Play: ' + seconds + 's'
        : '▶ Smart Play: ' + seconds + 's left';

    $('hint').textContent =
        '✦ Smart hint (' + hintsRemaining + ' left)';

    $('hint').disabled = hintsRemaining <= 0;

    $('autoplay').disabled =
        !auto && smartRemainingMs <= 0;
}

function updateSmartClock() {
    if (!auto) return;

    const elapsed = Date.now() - autoStartedAt;

    smartRemainingMs = Math.max(
        0,
        smartRemainingMs - elapsed
    );

    autoStartedAt = Date.now();

    const seconds = getRemainingSeconds();

    updateSmartButtons();

    if (seconds !== lastDisplayedSeconds) {
        lastDisplayedSeconds = seconds;
        saveGame();
    }

    if (smartRemainingMs <= 0) {
        stopAuto();

        $('status').textContent =
            'Your Smart Play time has finished for this game.';

        $('hint-panel').textContent =
            'Smart Play time used up! You can continue playing manually.';

        saveGame();
    }
}

/* BOARD FUNCTIONS */

const clone = b => b.map(r => r.slice());

const empty = () =>
    Array.from({ length: 4 }, () => Array(4).fill(0));

function addTile(b) {
    const spots = [];

    for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
            if (!b[r][c]) spots.push([r, c]);
        }
    }

    if (!spots.length) return;

    const [r, c] = spots[Math.floor(Math.random() * spots.length)];

    let chance4;

    if (difficulty === 'easy') {
        chance4 = 0.18;
    } else if (difficulty === 'hard') {
        chance4 = 0.05;
    } else {
        chance4 = 0.10;
    }

    b[r][c] = Math.random() < chance4 ? 4 : 2;
}

function render() {
    const el = $('board');

    el.innerHTML = '';

    board.flat().forEach(v => {
        const d = document.createElement('div');

        d.className = 'cell';
        d.dataset.v = v || '';
        d.textContent = v || '';
        d.setAttribute('role', 'gridcell');

        el.append(d);
    });

    $('score').textContent = score;
    $('best').textContent = best;
    $('undo').disabled = !history;

    $('game-eyebrow').textContent =
        'DIFFICULTY: ' + difficulty.toUpperCase();

    updateSmartButtons();
}

/* START A NEW GAME */

function startGame(level) {
    difficulty = level || 'medium';

    stopAuto();

    board = empty();
    score = 0;
    history = null;
    won = false;
    gameOver = false;

    resetLimits(difficulty);

    addTile(board);
    addTile(board);

    $('overlay').classList.add('hidden');
    $('difficulty-modal').classList.add('hidden');
    $('pause-modal').classList.add('hidden');

    $('status').textContent = 'Your move. Good luck!';

    $('hint-panel').textContent =
        'Smart Hint analyses your board and suggests a move.';

    $('game-greeting').textContent =
        playerName
            ? 'Good luck, ' + playerName + '!'
            : 'Make your next move count.';

    showScreen('game-screen');

    render();
    saveGame();
}

/* CONTINUE A SAVED GAME */

function continueGame() {
    const s = savedGame();

    if (!s) {
        openDifficulty('menu');
        return;
    }

    stopAuto();

    board = s.board;
    score = s.score || 0;
    history = s.history || null;
    won = !!s.won;
    difficulty = s.difficulty || 'medium';
    gameOver = !!s.gameOver;

    const limits = LIMITS[difficulty] || LIMITS.medium;

    smartRemainingMs =
        typeof s.smartRemainingMs === 'number'
            ? s.smartRemainingMs
            : limits.time;

    hintsRemaining =
        typeof s.hintsRemaining === 'number'
            ? s.hintsRemaining
            : limits.hints;

    $('overlay').classList.toggle('hidden', !gameOver);

    if (gameOver) {
        $('overlay-title').textContent = 'Game over';
        $('overlay-message').textContent =
            'No more moves. Try another game!';
    }

    showScreen('game-screen');

    render();

    $('status').textContent =
        'Your saved game has been continued.';

    saveGame();
}

/* MOVEMENT AND MERGING */

function collapse(line) {
    const a = line.filter(Boolean);

    let gain = 0;
    const out = [];

    for (let i = 0; i < a.length; i++) {
        if (a[i] === a[i + 1]) {
            out.push(a[i] * 2);
            gain += a[i] * 2;
            i++;
        } else {
            out.push(a[i]);
        }
    }

    while (out.length < 4) out.push(0);

    return { line: out, gain };
}

function move(b, dir) {
    const out = clone(b);
    let gain = 0;

    for (let i = 0; i < 4; i++) {
        const line = [];

        for (let j = 0; j < 4; j++) {
            line.push(
                dir === 'left' ? b[i][j] :
                dir === 'right' ? b[i][3 - j] :
                dir === 'up' ? b[j][i] :
                b[3 - j][i]
            );
        }

        const x = collapse(line);

        gain += x.gain;

        for (let j = 0; j < 4; j++) {
            if (dir === 'left') out[i][j] = x.line[j];
            if (dir === 'right') out[i][3 - j] = x.line[j];
            if (dir === 'up') out[j][i] = x.line[j];
            if (dir === 'down') out[3 - j][i] = x.line[j];
        }
    }

    return {
        board: out,
        gain,
        changed: out.some((r, i) =>
            r.some((v, j) => v !== b[i][j])
        )
    };
}

function possible(b) {
    return dirs.filter(d => move(b, d).changed);
}

function finishCheck() {
    if (board.flat().includes(2048) && !won) {
        won = true;

        $('status').textContent =
            '2048 reached! You can keep playing.';
    }

    if (!possible(board).length) {
        gameOver = true;

        $('overlay-title').textContent = 'Game over';
        $('overlay-message').textContent =
            'No more moves. Try another game!';

        $('overlay').classList.remove('hidden');

        stopAuto();
    }

    saveGame();
}

function play(d) {
    if (gameOver) return false;

    if (!$('pause-modal').classList.contains('hidden')) {
        return false;
    }

    const m = move(board, d);

    if (!m.changed) return false;

    history = {
        board: clone(board),
        score
    };

    board = m.board;
    score += m.gain;

    addTile(board);

    if (score > best) {
        best = score;
        localStorage.setItem('2048-best', best);
    }

    render();
    finishCheck();

    return true;
}

/* UNDO */

function undo() {
    if (!history) return;

    board = history.board;
    score = history.score;

    history = null;
    gameOver = false;

    $('overlay').classList.add('hidden');
    $('status').textContent = 'Last move undone.';

    render();
    saveGame();
}

/* SMART PLAY ALGORITHM */

function heuristic(b) {
    const vals = b.flat();

    const emptyN = vals.filter(v => !v).length;
    const max = Math.max(...vals);

    let smooth = 0;
    let mono = 0;

    for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
            if (b[r][c]) {
                const x = Math.log2(b[r][c]);

                if (c < 3 && b[r][c + 1]) {
                    smooth -= Math.abs(
                        x - Math.log2(b[r][c + 1])
                    );
                }

                if (r < 3 && b[r + 1][c]) {
                    smooth -= Math.abs(
                        x - Math.log2(b[r + 1][c])
                    );
                }
            }
        }
    }

    for (let r = 0; r < 4; r++) {
        const row = b[r].filter(Boolean).map(Math.log2);

        for (let i = 1; i < row.length; i++) {
            mono -= Math.abs(row[i] - row[i - 1]);
        }
    }

    return emptyN * 270 +
        smooth * 12 +
        mono * 7 +
        Math.log2(max) * 18;
}

function expectimax(b, dep, player = true) {
    if (dep <= 0) return heuristic(b);

    if (player) {
        let bestV = -Infinity;

        for (const d of dirs) {
            const m = move(b, d);

            if (m.changed) {
                bestV = Math.max(
                    bestV,
                    expectimax(m.board, dep - 1, false) + m.gain * 0.15
                );
            }
        }

        return bestV === -Infinity ? heuristic(b) : bestV;
    }

    const spots = [];

    for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
            if (!b[r][c]) spots.push([r, c]);
        }
    }

    if (!spots.length) return heuristic(b);

    const sample = spots.length > 7
        ? spots.filter((_, i) =>
            i % Math.ceil(spots.length / 7) === 0
          ).slice(0, 7)
        : spots;

    let total = 0;

    for (const [r, c] of sample) {
        const b2 = clone(b);
        b2[r][c] = 2;

        const b4 = clone(b);
        b4[r][c] = 4;

        total +=
            0.9 * expectimax(b2, dep - 1, true) +
            0.1 * expectimax(b4, dep - 1, true);
    }

    return total / sample.length;
}

function bestMove() {
    let chosen = null;
    let bestV = -Infinity;

    for (const d of dirs) {
        const m = move(board, d);

        if (m.changed) {
            const v =
                expectimax(m.board, depth, false) +
                m.gain * 0.15;

            if (v > bestV) {
                bestV = v;
                chosen = d;
            }
        }
    }

    return chosen;
}

/* LIMITED SMART HINTS */

function hint() {
    if (hintsRemaining <= 0) {
        $('hint-panel').textContent =
            'You have used all your Smart Hints for this game.';

        return;
    }

    if (gameOver) {
        $('hint-panel').textContent =
            'This game is over. Start a new game to get more hints.';

        return;
    }

    const d = bestMove();

    if (!d) {
        $('hint-panel').textContent =
            'No valid moves remain.';

        return;
    }

    hintsRemaining--;

    $('hint-panel').textContent =
        'Smart Hint: Try moving ' + d.toUpperCase() +
        '. You have ' + hintsRemaining +
        ' hint' + (hintsRemaining === 1 ? '' : 's') +
        ' remaining.';

    updateSmartButtons();
    saveGame();
}

/* LIMITED SMART PLAY TIME */

function stopAuto() {
    if (auto) {
        const elapsed = Date.now() - autoStartedAt;

        smartRemainingMs = Math.max(
            0,
            smartRemainingMs - elapsed
        );

        clearInterval(auto);
    }

    auto = null;
    autoStartedAt = 0;

    updateSmartButtons();

    if (board) saveGame();
}

function toggleAuto() {
    if (auto) {
        stopAuto();

        $('status').textContent =
            'Smart Play switched off. Your remaining time is saved.';

        return;
    }

    if (gameOver) return;

    if (smartRemainingMs <= 0) {
        $('hint-panel').textContent =
            'Your Smart Play time has been used up for this game.';

        updateSmartButtons();
        return;
    }

    autoStartedAt = Date.now();
    lastDisplayedSeconds = -1;

    auto = setInterval(() => {
        updateSmartClock();

        if (!auto) return;

        if (gameOver) {
            stopAuto();
            return;
        }

        const d = bestMove();

        if (!d) {
            stopAuto();
            return;
        }

        play(d);

        $('algorithm-status').textContent =
            'Smart Play chose ' + d.toUpperCase() + '.';
    }, 650);

    updateSmartButtons();

    $('status').textContent =
        'Smart Play is active. Time is limited for this game.';
}

/* GAME BUTTONS */

$('restart').onclick = () => openDifficulty('game');

$('overlay-action').onclick = () => openDifficulty('game');

$('undo').onclick = undo;
$('hint').onclick = hint;
$('autoplay').onclick = toggleAuto;

/* KEYBOARD CONTROLS */

document.addEventListener('keydown', e => {
    if (!$('rules-modal').classList.contains('hidden')) return;
    if (!$('difficulty-modal').classList.contains('hidden')) return;
    if (!$('pause-modal').classList.contains('hidden')) return;

    if ($('game-screen').classList.contains('hidden')) return;

    const d = ({
        ArrowLeft: 'left',
        a: 'left',
        ArrowRight: 'right',
        d: 'right',
        ArrowUp: 'up',
        w: 'up',
        ArrowDown: 'down',
        s: 'down'
    })[e.key];

    if (d) {
        e.preventDefault();
        play(d);
    } else if (e.key === 'Escape') {
        openPause();
    }
});

/* MOBILE SWIPE CONTROLS */

let sx = 0;
let sy = 0;

const boardEl = $('board');

boardEl.addEventListener('touchstart', e => {
    sx = e.changedTouches[0].clientX;
    sy = e.changedTouches[0].clientY;
}, { passive: true });

boardEl.addEventListener('touchend', e => {
    if (!$('rules-modal').classList.contains('hidden')) return;
    if (!$('pause-modal').classList.contains('hidden')) return;
    if (!$('difficulty-modal').classList.contains('hidden')) return;

    const dx = e.changedTouches[0].clientX - sx;
    const dy = e.changedTouches[0].clientY - sy;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < 25) return;

    play(
        Math.abs(dx) > Math.abs(dy)
            ? (dx > 0 ? 'right' : 'left')
            : (dy > 0 ? 'down' : 'up')
    );
}, { passive: true });

/* INITIAL SCREEN */

$('menu-best').textContent = best;

if (introSeen) {
    openMenu();
} else {
    openWelcome();
}

})();