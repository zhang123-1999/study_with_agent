export async function loadServerSettings() {
  const response = await fetch('/api/settings');

  if (!response.ok) {
    throw new Error('无法读取服务器设置');
  }

  return response.json();
}

export async function saveServerSettings(settings) {
  const response = await fetch('/api/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ settings }),
  });

  if (!response.ok) {
    throw new Error('无法保存服务器设置');
  }

  return response.json();
}

export async function requestTeachingResponse(question, settings) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, settings }),
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload?.error || '聊天请求失败');
  }

  return payload;
}
