const STORAGE_KEY = "empty-spaces-contact-chat";
const IDENTITY_KEY = "empty-spaces-contact-chat-identity";

const MAX_MESSAGES = 50;
const MAX_MESSAGE_LENGTH = 280;

const INITIAL_MESSAGES = [
  {
    name: "ORI",
    author: "ori",
    text: "Hey. I'm away from the console for a little while, but the channel is open.",
    minutesAgo: 8,
  },
  {
    name: "ORI",
    author: "ori",
    text: "If you need to reach me about a project or collaboration, the email link in Open Channel is the best way to get in touch.",
    minutesAgo: 7,
  },
  {
    name: "ORI",
    author: "ori",
    text: "One small note: messages here are saved in your browser. They don't send notifications to me, so please use email if you need a reply.",
    minutesAgo: 6,
  },
];

function createVisitorIdentity() {
  try {
    const existing = localStorage.getItem(IDENTITY_KEY);

    if (existing && /^VISITOR_\d{2}$/.test(existing)) {
      return existing;
    }

    const number = Math.floor(Math.random() * 90) + 10;
    const identity = `VISITOR_${number}`;

    localStorage.setItem(IDENTITY_KEY, identity);

    return identity;
  } catch (error) {
    return `VISITOR_${Math.floor(Math.random() * 90) + 10}`;
  }
}

function createInitialMessages() {
  const now = Date.now();

  return INITIAL_MESSAGES.map((message) => ({
    name: message.name,
    author: message.author,
    text: message.text,
    timestamp: now - message.minutesAgo * 60 * 1000,
  }));
}

export function initContactChat() {
  const form = document.querySelector("#stream-chat-form");
  const messagesElement = document.querySelector("#stream-chat-messages");
  const messageInput = document.querySelector("#stream-chat-message");
  const counter = document.querySelector("#stream-chat-count");

  if (!form || !messagesElement || !messageInput) {
    return;
  }

  // Prevent accidental duplicate initialization.
  if (form.dataset.chatInitialized === "true") {
    return;
  }

  form.dataset.chatInitialized = "true";

  const visitorIdentity = createVisitorIdentity();

  let storageAvailable = true;
  let messages = loadMessages();

  function loadMessages() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);

      if (!stored) {
        const initialMessages = createInitialMessages();

        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(initialMessages));
        } catch (error) {
          storageAvailable = false;
        }

        return initialMessages;
      }

      const parsed = JSON.parse(stored);

      if (!Array.isArray(parsed)) {
        return createInitialMessages();
      }

      const validMessages = parsed
        .filter(
          (message) =>
            typeof message?.name === "string" &&
            typeof message?.text === "string" &&
            typeof message?.timestamp === "number",
        )
        .slice(-MAX_MESSAGES);

      // Restore the introductory messages if the stored history is empty.
      if (validMessages.length === 0) {
        return createInitialMessages();
      }

      return validMessages;
    } catch (error) {
      storageAvailable = false;

      console.warn("Unable to restore local chat history:", error);

      return createInitialMessages();
    }
  }

  function saveMessages() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));

      storageAvailable = true;
      return true;
    } catch (error) {
      storageAvailable = false;

      console.warn("Unable to save local chat history:", error);

      return false;
    }
  }

  function createMessageElement(message) {
    const item = document.createElement("li");
    item.className = "stream-chat-message";

    const metadata = document.createElement("div");
    metadata.className = "stream-chat-message-meta";

    const name = document.createElement("span");
    name.className = "stream-chat-message-name";
    name.textContent = message.name;

    if (message.author === "ori") {
      name.dataset.author = "ori";
    }

    const time = document.createElement("time");
    const date = new Date(message.timestamp);

    if (!Number.isNaN(date.getTime())) {
      time.dateTime = date.toISOString();
      time.textContent = date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    }

    const text = document.createElement("p");
    text.className = "stream-chat-message-text";
    text.textContent = message.text;

    metadata.append(name, time);
    item.append(metadata, text);

    return item;
  }

  function renderMessages() {
    messagesElement.replaceChildren();

    if (messages.length === 0) {
      const empty = document.createElement("li");
      empty.className = "stream-chat-empty";
      empty.textContent = "No transmissions recorded.";

      messagesElement.append(empty);
      return;
    }

    messages.forEach((message) => {
      messagesElement.append(createMessageElement(message));
    });

    messagesElement.scrollTop = messagesElement.scrollHeight;
  }

  function updateCounter() {
    if (!counter) return;

    counter.textContent = `${messageInput.value.length} / ${MAX_MESSAGE_LENGTH}`;
  }

  messageInput.maxLength = MAX_MESSAGE_LENGTH;

  messageInput.addEventListener("input", updateCounter);

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const text = messageInput.value.trim();

    // Ignore empty submissions without displaying an error.
    if (!text) return;

    const message = {
      name: visitorIdentity,
      author: "visitor",
      text: text.slice(0, MAX_MESSAGE_LENGTH),
      timestamp: Date.now(),
    };

    messages.push(message);

    if (messages.length > MAX_MESSAGES) {
      messages = messages.slice(-MAX_MESSAGES);
    }

    saveMessages();
    renderMessages();

    messageInput.value = "";
    updateCounter();
    messageInput.focus();
  });

  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;

    messages = loadMessages();
    renderMessages();
  });

  renderMessages();
  updateCounter();

  if (!storageAvailable) {
    console.warn(
      "Local chat storage is unavailable. Messages will only remain for this session.",
    );
  }
}
