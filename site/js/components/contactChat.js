import { supabase } from "../services/supabase.js";

const MAX_MESSAGES = 50;
const MAX_MESSAGE_LENGTH = 280;

const MESSAGE_COLUMNS =
  "id, sender_id, sender_type, sender_name, content, is_pinned, created_at";

export async function initContactChat({ authenticated = false } = {}) {
  const form = document.querySelector("#stream-chat-form");
  const messagesElement = document.querySelector("#stream-chat-messages");
  const messageInput = document.querySelector("#stream-chat-message");
  const counter = document.querySelector("#stream-chat-count");

  if (!form || !messagesElement || !messageInput) return;

  // Prevent accidental duplicate initialization.
  if (form.dataset.chatInitialized === "true") return;
  form.dataset.chatInitialized = "true";

  const submitButton = form.querySelector('button[type="submit"]');

  let messages = [];
  let channel = null;
  let sending = false;
  let historyLoaded = false;

  const footer = form.querySelector(".stream-chat-footer");

  const statusElement = document.createElement("span");
  statusElement.id = "stream-chat-status";
  statusElement.className = "stream-chat-status";
  statusElement.setAttribute("role", "status");
  statusElement.setAttribute("aria-live", "polite");

  footer?.append(statusElement);

  function setStatus(message, state = "") {
    statusElement.textContent = message;
    statusElement.dataset.state = state;
  }

  const headerMeta = document.querySelector(".stream-chat-header-meta");

  const pinsButton = document.createElement("button");
  pinsButton.type = "button";
  pinsButton.id = "stream-chat-pins-toggle";
  pinsButton.className = "stream-chat-pins-toggle";
  pinsButton.textContent = "⌖";
  pinsButton.setAttribute("aria-label", "View pinned messages");
  pinsButton.setAttribute("aria-expanded", "false");
  pinsButton.setAttribute("aria-controls", "stream-chat-pins");
  pinsButton.title = "Pinned messages";

  const pinsPanel = document.createElement("div");
  pinsPanel.id = "stream-chat-pins";
  pinsPanel.className = "stream-chat-pins-panel";
  pinsPanel.hidden = true;
  pinsPanel.setAttribute("aria-label", "Pinned messages");

  headerMeta?.append(pinsButton, pinsPanel);

  function setChatEnabled(enabled) {
    messageInput.disabled = !enabled;

    if (submitButton) {
      submitButton.disabled = !enabled;
    }

    messageInput.placeholder = enabled
      ? "Write something..."
      : "Chat temporarily unavailable.";
  }

  function isValidMessage(message) {
    return (
      typeof message?.id === "string" &&
      typeof message?.sender_name === "string" &&
      typeof message?.sender_type === "string" &&
      typeof message?.content === "string" &&
      typeof message?.created_at === "string"
    );
  }

  function sortMessages(list) {
    return [...list].sort((a, b) => {
      const timeDifference =
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime();

      if (timeDifference !== 0) return timeDifference;

      return a.id.localeCompare(b.id);
    });
  }

  function retainRecentMessages(list) {
    const sorted = sortMessages(list);

    // Keep the most recent 50 messages, plus any older pinned
    // messages so they remain available in the visible history.
    const recent = sorted.slice(-MAX_MESSAGES);
    const pinned = sorted.filter((message) => message.is_pinned);

    const combined = new Map();

    [...recent, ...pinned].forEach((message) => {
      combined.set(message.id, message);
    });

    historyLoaded = true;

    return sortMessages([...combined.values()]);
  }

  function upsertMessage(message) {
    if (!isValidMessage(message)) return;

    const existingIndex = messages.findIndex((item) => item.id === message.id);

    if (existingIndex >= 0) {
      messages[existingIndex] = message;
    } else {
      messages.push(message);
    }

    messages = retainRecentMessages(messages);

    renderMessages();
    renderPinnedMessages();
  }

  function removeMessage(id) {
    messages = messages.filter((message) => message.id !== id);

    renderMessages();
    renderPinnedMessages();
  }

  function createMessageElement(message) {
    const item = document.createElement("li");
    item.className = "stream-chat-message";
    item.id = `stream-chat-message-${message.id}`;
    item.dataset.messageId = message.id;

    const metadata = document.createElement("div");
    metadata.className = "stream-chat-message-meta";

    const name = document.createElement("span");
    name.className = "stream-chat-message-name";
    name.textContent = message.sender_name;

    if (
      message.sender_type === "system" &&
      message.sender_name.toUpperCase() === "ORI"
    ) {
      name.dataset.author = "ori";
    } else {
      name.dataset.author = message.sender_type;
    }

    const time = document.createElement("time");
    const date = new Date(message.created_at);

    if (!Number.isNaN(date.getTime())) {
      time.dateTime = message.created_at;
      time.textContent = date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    }

    const text = document.createElement("p");
    text.className = "stream-chat-message-text";
    text.textContent = message.content;

    metadata.append(name, time);
    item.append(metadata, text);

    if (message.is_pinned) {
      item.dataset.pinned = "true";
    }

    return item;
  }

  function renderMessages({ scrollToBottom = false } = {}) {
    const wasNearBottom =
      messagesElement.scrollHeight -
        messagesElement.scrollTop -
        messagesElement.clientHeight <
      100;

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

    if (scrollToBottom || wasNearBottom) {
      messagesElement.scrollTop = messagesElement.scrollHeight;
    }
  }

  function updateCounter() {
    if (!counter) return;

    counter.textContent = `${messageInput.value.length} / ${MAX_MESSAGE_LENGTH}`;
  }

  function renderPinnedMessages() {
    const pinned = sortMessages(
      messages.filter((message) => message.is_pinned),
    );

    pinsButton.disabled = pinned.length === 0;
    pinsButton.setAttribute(
      "aria-label",
      `View ${pinned.length} pinned messages`,
    );

    pinsPanel.replaceChildren();

    if (pinned.length === 0) {
      const empty = document.createElement("p");
      empty.className = "stream-chat-pins-empty";
      empty.textContent = "No pinned messages.";
      pinsPanel.append(empty);
      return;
    }

    pinned.forEach((message) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "stream-chat-pin-item";
      button.dataset.messageId = message.id;

      const name = document.createElement("span");
      name.className = "stream-chat-pin-name";
      name.textContent = message.sender_name;

      const preview = document.createElement("span");
      preview.className = "stream-chat-pin-preview";
      preview.textContent = message.content;

      button.append(name, preview);
      pinsPanel.append(button);
    });
  }

  function closePinsPanel() {
    pinsPanel.hidden = true;
    pinsButton.setAttribute("aria-expanded", "false");
  }

  pinsButton.addEventListener("click", () => {
    const isOpening = pinsPanel.hidden;

    pinsPanel.hidden = !isOpening;
    pinsButton.setAttribute("aria-expanded", String(isOpening));
  });

  pinsPanel.addEventListener("click", (event) => {
    const button = event.target.closest("[data-message-id]");

    if (!button) return;

    const messageId = button.dataset.messageId;
    const target = document.getElementById(`stream-chat-message-${messageId}`);

    if (target) {
      target.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }

    closePinsPanel();
  });

  document.addEventListener("click", (event) => {
    if (
      !pinsPanel.contains(event.target) &&
      !pinsButton.contains(event.target)
    ) {
      closePinsPanel();
    }
  });

  if (!authenticated) {
    setChatEnabled(false);
    setStatus("Unable to establish a visitor session.", "error");
    renderMessages();
    renderPinnedMessages();
    updateCounter();
    return;
  }

  setChatEnabled(false);
  setStatus("Connecting to shared channel...", "loading");

  channel = supabase
    .channel("public-chat-messages")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "chat_messages",
      },
      (payload) => {
        if (payload.eventType === "DELETE") {
          removeMessage(payload.old.id);
          return;
        }

        if (payload.new) {
          upsertMessage(payload.new);
        }
      },
    )
    .subscribe((status) => {
      if (status === "SUBSCRIBED" && historyLoaded) {
        setStatus("Connected to shared channel.", "success");
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        console.error("Chat Realtime connection issue:", status);
        setStatus("Live updates temporarily unavailable.", "error");
      } else if (status === "CLOSED") {
        setStatus("Live connection closed.", "error");
      }
    });

  try {
    // Fetch recent history and all pinned messages separately.
    // Older pinned messages are retained alongside the latest 50.
    const [historyResult, pinnedResult] = await Promise.all([
      supabase
        .from("chat_messages")
        .select(MESSAGE_COLUMNS)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(MAX_MESSAGES),

      supabase
        .from("chat_messages")
        .select(MESSAGE_COLUMNS)
        .eq("is_pinned", true)
        .order("created_at", { ascending: true }),
    ]);

    if (historyResult.error) throw historyResult.error;
    if (pinnedResult.error) throw pinnedResult.error;

    const combined = new Map();

    // Merge messages received through Realtime while history loads.
    [...(historyResult.data ?? []), ...(pinnedResult.data ?? [])].forEach(
      (message) => {
        if (isValidMessage(message)) {
          combined.set(message.id, message);
        }
      },
    );

    messages.forEach((message) => {
      combined.set(message.id, message);
    });

    messages = retainRecentMessages([...combined.values()]);

    renderMessages({ scrollToBottom: true });
    renderPinnedMessages();

    setChatEnabled(true);
    setStatus("Connected to shared channel.", "success");
  } catch (error) {
    console.error("Unable to load shared chat history:", error);

    setChatEnabled(false);
    setStatus("Unable to load chat history.", "error");

    renderMessages();
    renderPinnedMessages();
    updateCounter();
    return;
  }

  messageInput.maxLength = MAX_MESSAGE_LENGTH;
  messageInput.addEventListener("input", updateCounter);

  async function getFunctionErrorMessage(error) {
    try {
      const response = error?.context;

      if (response && typeof response.json === "function") {
        const body = await response.json();

        if (typeof body?.error === "string") {
          return body.error;
        }
      }
    } catch {
      // Fall through to the generic error message.
    }

    return error?.message || "Unable to send your message.";
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (sending) return;

    const content = messageInput.value.trim();

    if (!content) return;

    if (content.length > MAX_MESSAGE_LENGTH) {
      setStatus("Message exceeds the character limit.", "error");
      return;
    }

    sending = true;

    if (submitButton) {
      submitButton.disabled = true;
    }

    messageInput.disabled = true;
    setStatus("Transmitting...", "loading");

    try {
      const { data, error } = await supabase.functions.invoke(
        "send-chat-message",
        {
          body: { content },
        },
      );

      if (error) {
        throw new Error(await getFunctionErrorMessage(error));
      }

      if (!data?.success || !isValidMessage(data.message)) {
        throw new Error("The server returned an invalid message.");
      }

      // Add immediately. The Realtime event may also arrive,
      // but upsertMessage prevents duplicate messages.
      upsertMessage(data.message);

      messageInput.value = "";
      updateCounter();

      setStatus("Message transmitted.", "success");
    } catch (error) {
      console.error("Unable to send chat message:", error);

      setStatus(error.message || "Unable to send your message.", "error");
    } finally {
      sending = false;
      messageInput.disabled = false;

      if (submitButton) {
        submitButton.disabled = false;
      }

      messageInput.focus();
    }
  });

  updateCounter();
}
