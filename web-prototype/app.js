import {
  loadServerSettings,
  requestTeachingResponse,
  saveServerSettings,
} from './src/api-client.js';
import { buildWelcomeTeachingResponse } from './src/mock-agent.js';
import { renderConversationList, renderMessages } from './src/renderers.js';

const STORAGE_KEY = 'learning-agent-prototype:v1';

const defaultSettings = {
  mode: 'mock',
  providerLabel: 'OpenAI-compatible',
  providerType: 'openai-compatible',
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-4.1-mini',
  apiKey: '',
};

const state = {
  settings: { ...defaultSettings },
  activeConversationId: '',
  conversations: [],
};

const elements = {
  conversationList: document.querySelector('#conversationList'),
  newConversationButton: document.querySelector('#newConversationButton'),
  conversationTitle: document.querySelector('#conversationTitle'),
  modeBadge: document.querySelector('#modeBadge'),
  chatMessages: document.querySelector('#chatMessages'),
  composerForm: document.querySelector('#composerForm'),
  questionInput: document.querySelector('#questionInput'),
  sendButton: document.querySelector('#sendButton'),
  settingsForm: document.querySelector('#settingsForm'),
  statusLine: document.querySelector('#statusLine'),
  quickChips: document.querySelectorAll('.quick-chip'),
};

await boot();

async function boot() {
  hydrateLocalConversationState();

  try {
    const payload = await loadServerSettings();
    state.settings = { ...defaultSettings, ...payload.settings };
  } catch {
    state.settings = { ...defaultSettings };
  }

  hydrateSettingsForm();
  attachEvents();
  render();
}

function attachEvents() {
  elements.newConversationButton.addEventListener('click', () => {
    const conversation = createConversation('新会话');
    state.conversations.unshift(conversation);
    state.activeConversationId = conversation.id;
    persistConversationState();
    render();
  });

  elements.conversationList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-conversation-id]');
    if (!button) return;
    state.activeConversationId = button.dataset.conversationId;
    persistConversationState();
    render();
  });

  elements.settingsForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(elements.settingsForm);
    const nextSettings = {
      mode: String(formData.get('mode') || 'mock'),
      providerLabel: String(formData.get('providerLabel') || defaultSettings.providerLabel).trim(),
      providerType: defaultSettings.providerType,
      baseUrl: String(formData.get('baseUrl') || defaultSettings.baseUrl).trim(),
      model: String(formData.get('model') || defaultSettings.model).trim(),
      apiKey: String(formData.get('apiKey') || '').trim(),
    };

    try {
      const payload = await saveServerSettings(nextSettings);
      state.settings = { ...defaultSettings, ...payload.settings };
      hydrateSettingsForm();
      renderStatusLine();
      renderModeBadge();
    } catch (error) {
      elements.statusLine.textContent = `设置保存失败：${error.message}`;
    }
  });

  elements.composerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const question = elements.questionInput.value.trim();
    if (!question) return;
    await sendQuestion(question);
  });

  elements.quickChips.forEach((chip) => {
    chip.addEventListener('click', async () => {
      const prompt = chip.dataset.prompt;
      elements.questionInput.value = prompt;
      await sendQuestion(prompt);
    });
  });
}

async function sendQuestion(question) {
  const conversation = getActiveConversation();
  const hasUserMessages = conversation.messages.some((message) => message.role === 'user');
  conversation.title = hasUserMessages ? conversation.title : shortenTitle(question);
  conversation.updatedAt = Date.now();
  conversation.messages.push({
    id: crypto.randomUUID(),
    role: 'user',
    content: question,
    createdAt: Date.now(),
  });
  conversation.messages.push({
    id: crypto.randomUUID(),
    role: 'pending',
    createdAt: Date.now(),
  });

  elements.questionInput.value = '';
  setSendingState(true);
  persistConversationState();
  render();

  try {
    const payload = await requestTeachingResponse(question, state.settings);
    conversation.messages = conversation.messages.filter((message) => message.role !== 'pending');
    conversation.messages.push({
      id: crypto.randomUUID(),
      role: 'assistant',
      ...payload,
      createdAt: Date.now(),
    });
    conversation.updatedAt = Date.now();
    persistConversationState();
    render();
  } catch (error) {
    conversation.messages = conversation.messages.filter((message) => message.role !== 'pending');
    conversation.messages.push({
      id: crypto.randomUUID(),
      role: 'assistant',
      source: 'fallback',
      note: `接口调用失败：${error.message}`,
      response: buildWelcomeTeachingResponse(),
      createdAt: Date.now(),
    });
    persistConversationState();
    render();
  } finally {
    setSendingState(false);
  }
}

function render() {
  const activeConversation = getActiveConversation();
  renderConversationList(elements.conversationList, state.conversations, state.activeConversationId);
  renderMessages(elements.chatMessages, activeConversation.messages);
  elements.conversationTitle.textContent = activeConversation.title;
  renderModeBadge();
  renderStatusLine();
}

function renderModeBadge() {
  elements.modeBadge.textContent =
    state.settings.mode === 'remote'
      ? `${state.settings.providerLabel || 'Remote'} / ${state.settings.model || 'model'}`
      : 'Mock / 服务端教学编排';
}

function renderStatusLine() {
  elements.statusLine.textContent =
    state.settings.mode === 'remote'
      ? '当前由后端代理远程模型调用，前端不再直接请求提供商。'
      : '当前使用服务端 Mock 编排，适合先验证回答骨架和图解呈现。';
}

function hydrateSettingsForm() {
  for (const [key, value] of Object.entries(state.settings)) {
    const field = elements.settingsForm.elements.namedItem(key);
    if (field) field.value = value;
  }
}

function setSendingState(isSending) {
  elements.sendButton.disabled = isSending;
  elements.questionInput.disabled = isSending;
  elements.quickChips.forEach((chip) => {
    chip.disabled = isSending;
  });
}

function hydrateLocalConversationState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.conversations?.length) {
        state.conversations = parsed.conversations;
        state.activeConversationId = parsed.activeConversationId;
        return;
      }
    }
  } catch {
    // ignore broken local state
  }

  const initialConversation = createConversation('欢迎使用');
  const initialResponse = buildWelcomeTeachingResponse();
  initialConversation.messages.push({
    id: crypto.randomUUID(),
    role: 'assistant',
    source: 'mock',
    response: initialResponse,
    createdAt: Date.now(),
  });

  state.conversations = [initialConversation];
  state.activeConversationId = initialConversation.id;
}

function persistConversationState() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      activeConversationId: state.activeConversationId,
      conversations: state.conversations,
    })
  );
}

function getActiveConversation() {
  return (
    state.conversations.find((conversation) => conversation.id === state.activeConversationId) ||
    state.conversations[0]
  );
}

function createConversation(title) {
  return {
    id: crypto.randomUUID(),
    title,
    updatedAt: Date.now(),
    messages: [],
  };
}

function shortenTitle(question) {
  return question.replace(/[？?！!。]/g, '').slice(0, 18) || '新会话';
}
