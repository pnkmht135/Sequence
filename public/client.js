// client.js — runs in each browser, talks to the server
const socket = io();

// Grab the DOM elements we'll update
const usernamePrompt = document.getElementById('username-prompt');
const usernameForm = document.getElementById('username-form');
const usernameInput = document.getElementById('username-input');
const chatContainer = document.getElementById('chat-container');
const userListEl = document.getElementById('users');
const userCountEl = document.getElementById('user-count');
const messagesEl = document.getElementById('messages');
const messageForm = document.getElementById('message-form');
const messageInput = document.getElementById('message-input');

// When you submit a username
usernameForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = usernameInput.value.trim();
  if (name) {
    socket.emit('set username', name);
    usernamePrompt.hidden = true;
    chatContainer.hidden = false;
  }
});

// When you send a message
messageForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = messageInput.value.trim();
  if (text) {
    socket.emit('chat message', text);
    messageInput.value = '';
  }
});

// When a message arrives
socket.on('chat message', (msg) => {
  const li = document.createElement('li');
  if (msg.isSystem) {
    li.className = 'system';
    li.textContent = msg.text;
  } else {
    li.innerHTML =
      `<span class="name">${escape(msg.name)}</span>` +
      `<span class="text">${escape(msg.text)}</span>`;
  }
  messagesEl.appendChild(li);
  messagesEl.scrollTop = messagesEl.scrollHeight;
});

// When the user list updates
socket.on('user list', (names) => {
  userListEl.innerHTML = '';
  names.forEach((name) => {
    const li = document.createElement('li');
    li.textContent = name;
    userListEl.appendChild(li);
  });
  userCountEl.textContent = names.length;
});

// Prevents people with names like <script>alert(1)</script> from breaking things
function escape(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}