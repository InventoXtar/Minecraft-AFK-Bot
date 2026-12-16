
const mineflayer = require('@wp2508/mineflayer');
const config = require('./config.json');

let bot;
let currentState = 'idle';
let lastChatTime = Date.now();
let shuttingDown = false;

const RUN_TIME = 6 * 60 * 1000;

// ------------------ helpers ------------------

function rand(min, max) {
  return Math.floor(Math.random() * (max - min) + min);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ------------------ chat ------------------

const chatPools = {
  self: [
    'hmm',
    'ok',
    'wait',
    'brb',
    'one sec',
    'uhh',
    'alr',
    '...'
  ],

  social: [
    'hey',
    'hello',
    'hi',
    'yo',
    'hey there'
  ],

  thoughts: [
    'just chilling',
    'not sure what to do',
    "idk what I'm doing",
    'this place is quiet'
  ]
};

function otherPlayersOnline() {
  if (!bot) return false;

  return Object.keys(bot.players).some(
    name => name !== bot.username
  );
}

function randomChat() {
  if (!bot) return;

  const hasPlayers = otherPlayersOnline();

  let pool;

  if (!hasPlayers) {
    pool = Math.random() < 0.7
      ? chatPools.self
      : chatPools.thoughts;
  } else {
    pool = Math.random() < 0.6
      ? chatPools.social
      : chatPools.self;
  }

  const msg = pool[Math.floor(Math.random() * pool.length)];

  bot.chat(msg);
}

function maybeChat() {
  const hasPlayers = otherPlayersOnline();

  const min = hasPlayers ? 90000 : 180000;
  const max = hasPlayers ? 240000 : 420000;

  const now = Date.now();

  if (now - lastChatTime > rand(min, max)) {
    if (Math.random() < (hasPlayers ? 0.7 : 0.4)) {
      randomChat();
      lastChatTime = now;
    }
  }
}

// ------------------ look ------------------

function randomLook() {
  if (!bot?.entity) return;

  const yaw =
    bot.entity.yaw + (Math.random() - 0.5) * Math.PI;

  const pitch =
    (Math.random() - 0.5) * (Math.PI / 3);

  bot.look(yaw, pitch, true).catch(err => {
    console.log('Look error:', err.message);
  });
}

// ------------------ state ------------------

function chooseState() {
  const roll = Math.random();

  if (roll < 0.5) return 'active';
  if (roll < 0.8) return 'semi';

  return 'idle';
}

// ------------------ main behavior ------------------

function performAction() {
  if (!bot?.entity || shuttingDown) return;

  const delay = rand(800, 2500);

  if (Math.random() < 0.2) {
    currentState = chooseState();
  }

  if (Math.random() < 0.4) {
    randomLook();
  }

  maybeChat();

  // Subtle actions

  if (Math.random() < 0.08) {
    bot.setControlState('sneak', true);

    setTimeout(() => {
      if (bot && !shuttingDown) {
        bot.setControlState('sneak', false);
      }
    }, rand(1000, 4000));
  }

  if (Math.random() < 0.05) {
    bot.setControlState('jump', true);

    setTimeout(() => {
      if (bot && !shuttingDown) {
        bot.setControlState('jump', false);
      }
    }, 300);
  }

  // States

  if (currentState === 'idle') {
    bot.clearControlStates();

    return setTimeout(
      performAction,
      rand(3000, 8000)
    );
  }

  if (currentState === 'semi') {
    if (Math.random() < 0.5) {
      bot.setControlState('forward', true);

      setTimeout(() => {
        if (bot && !shuttingDown) {
          bot.setControlState('forward', false);
        }
      }, rand(200, 800));
    } else {
      bot.clearControlStates();
    }

    return setTimeout(performAction, delay);
  }

  // Active state

  const roll = Math.random();

  if (roll < 0.4) {
    bot.setControlState('forward', true);

    setTimeout(() => {
      if (bot && !shuttingDown) {
        bot.setControlState('forward', false);
      }
    }, rand(500, 2000));

  } else if (roll < 0.6) {
    bot.setControlState('back', true);

    setTimeout(() => {
      if (bot && !shuttingDown) {
        bot.setControlState('back', false);
      }
    }, rand(300, 1500));

  } else if (roll < 0.8) {
    bot.setControlState('left', true);

    setTimeout(() => {
      if (bot && !shuttingDown) {
        bot.setControlState('left', false);
      }
    }, rand(400, 1200));

  } else {
    bot.setControlState('right', true);

    setTimeout(() => {
      if (bot && !shuttingDown) {
        bot.setControlState('right', false);
      }
    }, rand(400, 1200));
  }

  setTimeout(performAction, delay);
}

// ------------------ shutdown ------------------

function shutdown() {
  if (shuttingDown) return;

  shuttingDown = true;

  console.log('🔁 Shutting down bot...');

  try {
    bot?.clearControlStates();
    bot?.quit();
  } catch (err) {
    console.log('Shutdown error:', err.message);
  }

  setTimeout(() => {
    process.exit(0);
  }, 2000);
}

// ------------------ bot ------------------

function startBot() {
  bot = mineflayer.createBot({
    host: config.serverHost,
    port: config.serverPort,
    username: config.botUsername,

    auth: 'offline',
    version: '26.1.2',

    viewDistance: config.botChunk
  });

  bot.on('spawn', async () => {
    console.log('✅ Bot spawned successfully!');

    currentState = chooseState();
    lastChatTime = Date.now();

    setTimeout(performAction, 2000);

    setTimeout(() => {
      console.log('⏱️ Six-minute cycle completed.');
      shutdown();
    }, RUN_TIME);
  });

  // Player joined

  bot.on('playerJoined', async player => {
    if (!player || player.username === bot.username) return;

    await sleep(rand(3000, 6000));

    if (!shuttingDown && Math.random() < 0.85) {
      bot.chat(`Hi ${player.username}, enjoy the gameee...`);
    }
  });

  // Disconnect

  bot.on('end', () => {
    console.log('⛔ Disconnected');
    process.exit(0);
  });

  // Errors

  bot.on('error', err => {
    console.log('⚠️ Error:', err);
  });

  bot.on('kicked', reason => {
    console.log('🚫 Kicked:', reason);
  });
}

// ------------------ start ------------------

startBot();
