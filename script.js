
const E = ['✊', '✋', '✌️'];
const N = ['Rock', 'Paper', 'Scissors'];

const scores = { w: 0, t: 0, l: 0 };

const $ = id => document.getElementById(id);
const buttons = document.querySelectorAll('.choice');

let playerName = localStorage.getItem('rpsPlayerName') || '';
let isPlaying = false;
let roundTimer = null;

// Initialize player
function initializePlayer() {
    $('playerName').value = playerName;
    updatePlayerDisplay();

    buttons.forEach(button => {
        button.disabled = !playerName;
    });

    if (playerName) {
        loadHistory();
    }
}

function updatePlayerDisplay() {
    $('currentPlayer').textContent =
        playerName ? `Playing as ${playerName}` : 'Not playing';
}

// Save or change player name
$('saveName').addEventListener('click', () => {
    const name = $('playerName').value.trim();

    if (!name) {
        alert('Please enter your name!');
        return;
    }

    if (isPlaying) return;

    playerName = name;
    localStorage.setItem('rpsPlayerName', playerName);

    updatePlayerDisplay();

    // Reset scoreboard when changing players
    scores.w = 0;
    scores.t = 0;
    scores.l = 0;

    ['w', 't', 'l'].forEach(id => {
        $(id).textContent = 0;
    });

    buttons.forEach(button => {
        button.disabled = false;
    });

    $('result').textContent = 'Ready to play?';
    $('result').className = 'result';
    $('details').textContent = 'Choose your move below.';

    $('you-emoji').textContent = '❔';
    $('cpu-emoji').textContent = '❔';

    loadHistory();
});

// Save game to Supabase
async function saveGame(playerChoice, computerChoice, result) {

    const { error } = await supabaseClient
        .from('game_history')
        .insert([{
            player_name: playerName,
            player_choice: N[playerChoice],
            computer_choice: N[computerChoice],
            result: result
        }]);

    if (error) {
        console.error('Could not save game:', error.message);
    } else {
        console.log('Game saved successfully!');
        loadHistory();
    }
}

// Load personal game history by name
async function loadHistory() {

    if (!playerName) return;

    $('historyMessage').textContent = 'Loading history...';

    const { data, error } = await supabaseClient
        .from('game_history')
        .select('*')
        .eq('player_name', playerName)
        .order('played_at', { ascending: false })
        .limit(20);

    if (error) {
        $('historyMessage').textContent = 'Could not load history.';
        console.error(error.message);
        return;
    }

    const list = $('historyList');
    list.innerHTML = '';

    if (data.length === 0) {
        $('historyMessage').textContent = 'No games played yet. Start playing!';
        return;
    }

    $('historyMessage').textContent =
        `Showing your latest ${data.length} games.`;

    data.forEach(game => {
        const item = document.createElement('div');
        item.className = 'history-item';

        const left = document.createElement('div');

        const moves = document.createElement('strong');
        moves.textContent =
            `${game.player_choice} ${E[N.indexOf(game.player_choice)]} vs ${game.computer_choice} ${E[N.indexOf(game.computer_choice)]}`;

        const date = document.createElement('small');
        date.textContent = new Date(game.played_at).toLocaleString();

        left.append(moves, date);

        const result = document.createElement('span');
        result.className = 'history-result ' +
            (game.result === 'Win' ? 'win' :
             game.result === 'Loss' ? 'lose' : 'tie');

        result.textContent = game.result;

        item.append(left, result);
        list.appendChild(item);
    });
}

// Play a round
function play(playerChoice) {

    if (!playerName) {
        alert('Please enter your player name first!');
        return;
    }

    if (isPlaying) return;

    isPlaying = true;
    buttons.forEach(button => button.disabled = true);

    $('you-emoji').textContent = '✊';
    $('cpu-emoji').textContent = '✊';

    $('you').classList.add('shake');
    $('cpu').classList.add('shake');

    $('result').className = 'result';
    $('result').textContent = 'Choosing...';
    $('details').textContent = 'The computer is making its move.';

    roundTimer = setTimeout(async () => {

        $('you').classList.remove('shake');
        $('cpu').classList.remove('shake');

        const computerChoice = Math.floor(Math.random() * 3);

        $('you-emoji').textContent = E[playerChoice];
        $('cpu-emoji').textContent = E[computerChoice];

        let message;
        let result;
        let resultClass;

        if (playerChoice === computerChoice) {
            scores.t++;
            message = "It's a Draw!";
            result = 'Draw';
            resultClass = 'tie';

        } else if ((playerChoice - computerChoice + 3) % 3 === 1) {
            scores.w++;
            message = 'You Win!';
            result = 'Win';
            resultClass = 'win';

        } else {
            scores.l++;
            message = 'Computer Wins!';
            result = 'Loss';
            resultClass = 'lose';
        }

        $('result').textContent = message;
        $('result').className = 'result ' + resultClass;

        $('details').textContent =
            `${N[playerChoice]} vs ${N[computerChoice]}`;

        $('w').textContent = scores.w;
        $('t').textContent = scores.t;
        $('l').textContent = scores.l;

        // Save this round in Supabase
        await saveGame(playerChoice, computerChoice, result);

        isPlaying = false;
        roundTimer = null;

        buttons.forEach(button => button.disabled = false);

    }, 1000);
}

// Game buttons
buttons.forEach(button => {
    button.addEventListener('click', () => {
        play(Number(button.dataset.c));
    });
});

// Keyboard shortcuts
document.addEventListener('keydown', event => {

    if (isPlaying || event.repeat) return;

    if (['INPUT', 'TEXTAREA'].includes(
        document.activeElement.tagName
    )) return;

    const shortcuts = { r: 0, p: 1, s: 2 };
    const key = event.key.toLowerCase();

    if (shortcuts[key] !== undefined) {
        play(shortcuts[key]);
    }
});

// Reset scoreboard
$('reset').addEventListener('click', () => {

    if (isPlaying) return;

    scores.w = 0;
    scores.t = 0;
    scores.l = 0;

    ['w', 't', 'l'].forEach(id => {
        $(id).textContent = 0;
    });

    $('you-emoji').textContent = '❔';
    $('cpu-emoji').textContent = '❔';

    $('result').textContent = 'Ready to play?';
    $('result').className = 'result';

    $('details').textContent = 'Choose your move below.';

});

// Refresh history
$('refreshHistory').addEventListener('click', loadHistory);

// Start
initializePlayer();
