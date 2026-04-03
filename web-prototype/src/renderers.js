import { renderFlowSvg, renderHierarchySvg, renderRelationSvg } from './svg-diagrams.js';

const TAG_CLASS_MAP = {
  核心结论: 'semantic-tag semantic-tag--core',
  关键机制: 'semantic-tag semantic-tag--mechanism',
  关键区别: 'semantic-tag semantic-tag--difference',
  易错点: 'semantic-tag semantic-tag--warning',
  记忆钩子: 'semantic-tag semantic-tag--memory',
};

export function renderConversationList(container, conversations, activeConversationId) {
  container.innerHTML = '';

  conversations.forEach((conversation) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className =
      'conversation-item' +
      (conversation.id === activeConversationId ? ' conversation-item--active' : '');
    button.dataset.conversationId = conversation.id;
    button.innerHTML = `
      <span class="conversation-item__title">${escapeHtml(conversation.title)}</span>
      <span class="conversation-item__meta">${formatTimestamp(conversation.updatedAt)}</span>
    `;
    container.append(button);
  });
}

export function renderMessages(container, messages) {
  container.innerHTML = '';

  messages.forEach((message) => {
    if (message.role === 'user') {
      container.append(renderUserMessage(message));
      return;
    }

    if (message.role === 'pending') {
      container.append(renderPendingMessage());
      return;
    }

    container.append(renderAssistantMessage(message));
  });

  container.scrollTop = container.scrollHeight;
}

function renderUserMessage(message) {
  const wrapper = document.createElement('article');
  wrapper.className = 'chat-message chat-message--user';
  wrapper.innerHTML = `<div class="bubble bubble--user">${escapeHtml(message.content)}</div>`;
  return wrapper;
}

function renderPendingMessage() {
  const wrapper = document.createElement('article');
  wrapper.className = 'chat-message chat-message--assistant';
  wrapper.innerHTML = `
    <div class="assistant-card assistant-card--pending">
      <div class="assistant-card__eyebrow">正在组织讲解</div>
      <div class="pending-dots"><span></span><span></span><span></span></div>
    </div>
  `;
  return wrapper;
}

function renderAssistantMessage(message) {
  const response = message.response;
  const wrapper = document.createElement('article');
  wrapper.className = 'chat-message chat-message--assistant';

  wrapper.innerHTML = `
    <div class="assistant-card">
      <div class="assistant-card__header">
        <div>
          <div class="assistant-card__eyebrow">教学式回答</div>
          <h3 class="assistant-card__title">${escapeHtml(response.title)}</h3>
        </div>
        <div class="assistant-card__meta">
          <span class="source-pill source-pill--${escapeHtml(message.source || 'mock')}">${escapeHtml(
    labelSource(message.source || 'mock')
  )}</span>
          <span class="source-pill source-pill--ghost">${escapeHtml(response.diagram.type)}</span>
        </div>
      </div>
      ${message.note ? `<p class="assistant-card__note">${escapeHtml(message.note)}</p>` : ''}
      <div class="assistant-card__body">
        ${renderTextSection('总体描述', response.overview.content, 'overview')}
        ${renderDiagramSection(response.diagram)}
        ${renderTextSection('结合图的解释', response.explanation.content, 'explanation')}
        ${renderTextSection('内容总结', response.summary.content, 'summary')}
      </div>
    </div>
  `;

  return wrapper;
}

function renderTextSection(label, text, modifier) {
  return `
    <section class="assistant-section assistant-section--${modifier}">
      <div class="assistant-section__label">${escapeHtml(label)}</div>
      <div class="assistant-section__content rich-text">${formatRichText(text)}</div>
    </section>
  `;
}

function renderDiagramSection(diagram) {
  return `
    <section class="assistant-section assistant-section--diagram">
      <div class="assistant-section__label">图解</div>
      <div class="diagram-card">
        <div class="diagram-card__header">
          <h4>${escapeHtml(diagram.title)}</h4>
          <p>${escapeHtml(diagram.caption || '')}</p>
        </div>
        ${renderDiagram(diagram)}
      </div>
    </section>
  `;
}

function renderDiagram(diagram) {
  switch (diagram.type) {
    case 'timeline':
      return renderTimeline(diagram);
    case 'hierarchy':
      return renderHierarchy(diagram);
    case 'relation':
      return renderRelation(diagram);
    case 'comparison':
      return renderComparison(diagram);
    default:
      return renderFlow(diagram);
  }
}

function renderFlow(diagram) {
  return `<div class="diagram-svg-shell">${renderFlowSvg(diagram)}</div>`;
}

function renderTimeline(diagram) {
  return `
    <div class="diagram-timeline">
      ${diagram.events
        .map(
          (event) => `
            <div class="timeline-item">
              <div class="timeline-item__marker">${escapeHtml(event.marker)}</div>
              <div class="timeline-item__content">
                <h5>${escapeHtml(event.title)}</h5>
                <p>${escapeHtml(event.detail)}</p>
              </div>
            </div>
          `
        )
        .join('')}
    </div>
  `;
}

function renderHierarchy(diagram) {
  return `<div class="diagram-svg-shell">${renderHierarchySvg(diagram)}</div>`;
}

function renderRelation(diagram) {
  return `<div class="diagram-svg-shell">${renderRelationSvg(diagram)}</div>`;
}

function renderComparison(diagram) {
  return `
    <div class="diagram-comparison">
      <table>
        <thead>
          <tr>
            <th scope="col">比较维度</th>
            ${diagram.columns.map((column) => `<th scope="col">${escapeHtml(column)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${diagram.rows
            .map(
              (row) => `
                <tr>
                  <th scope="row">${escapeHtml(row.label)}</th>
                  ${row.values.map((value) => `<td>${escapeHtml(value)}</td>`).join('')}
                </tr>
              `
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

function formatRichText(text) {
  const escaped = escapeHtml(text);
  const withStrong = escaped.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  const withTags = withStrong.replace(/【([^】]+)】/g, (_, tag) => {
    const className = TAG_CLASS_MAP[tag] || 'semantic-tag';
    return `<span class="${className}">${escapeHtml(tag)}</span>`;
  });

  return withTags
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${paragraph.replace(/\n/g, '<br>')}</p>`)
    .join('');
}

function labelSource(source) {
  if (source === 'remote') return '远程模型';
  if (source === 'fallback') return '回退到 Mock';
  return '本地 Mock';
}

function formatTimestamp(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
