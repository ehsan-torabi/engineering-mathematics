import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OPENAI_COMPATIBLE_PRESETS,
  buildOpenAIChatCompletionsUrl,
  getAIConfigStatus,
  isLoopbackBaseUrl,
} from './ai-settings.ts';

test('isLoopbackBaseUrl detects local model-server hosts on any port', () => {
  assert.equal(isLoopbackBaseUrl('http://localhost:11434/v1'), true);
  assert.equal(isLoopbackBaseUrl('http://127.0.0.1:1234/v1'), true);
  assert.equal(isLoopbackBaseUrl('http://[::1]:11434/v1'), true);
  assert.equal(isLoopbackBaseUrl('http://0.0.0.0:8080/v1'), true);
  assert.equal(isLoopbackBaseUrl('http://mybox.localhost:11434/v1'), true);
  assert.equal(isLoopbackBaseUrl('http://localhost:11434/chat/completions'), true);
});

test('isLoopbackBaseUrl rejects cloud and LAN endpoints', () => {
  assert.equal(isLoopbackBaseUrl('https://api.openai.com/v1'), false);
  assert.equal(
    isLoopbackBaseUrl('https://generativelanguage.googleapis.com/v1beta/openai'),
    false
  );
  assert.equal(isLoopbackBaseUrl('https://openrouter.ai/api/v1'), false);
  // LAN IPs are not loopback: from an HTTPS page the browser blocks them
  // (mixed content), so they must not take the direct-transport path.
  assert.equal(isLoopbackBaseUrl('http://192.168.1.10:11434/v1'), false);
  assert.equal(isLoopbackBaseUrl(''), false);
  assert.equal(isLoopbackBaseUrl('not a url'), false);
});

test('local presets (Ollama / LM Studio / 9Router) resolve to loopback base URLs', () => {
  for (const presetId of ['ollama', 'lmstudio', 'router9'] as const) {
    const preset = OPENAI_COMPATIBLE_PRESETS.find((p) => p.id === presetId);
    assert.ok(preset, `${presetId} preset expected`);
    assert.equal(isLoopbackBaseUrl(preset.baseUrl), true);
  }
});

test('buildOpenAIChatCompletionsUrl appends /chat/completions once', () => {
  assert.equal(
    buildOpenAIChatCompletionsUrl('http://localhost:11434/v1'),
    'http://localhost:11434/v1/chat/completions'
  );
  assert.equal(
    buildOpenAIChatCompletionsUrl('http://localhost:11434'),
    'http://localhost:11434/v1/chat/completions'
  );
  assert.equal(
    buildOpenAIChatCompletionsUrl('http://127.0.0.1:1234/v1/chat/completions'),
    'http://127.0.0.1:1234/v1/chat/completions'
  );
});

test('getAIConfigStatus blocks OpenAI when only GEMINI_API_KEY is configured on server', () => {
  const status = getAIConfigStatus(
    { customBaseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini', apiKey: '' },
    { checked: true, geminiReady: true, openAICompatibleKeyConfigured: false }
  );
  assert.equal(status.configured, false);
  assert.equal(status.reason, 'missing_api_key');
});

test('getAIConfigStatus allows Gemini endpoint when GEMINI_API_KEY is configured on server', () => {
  const status = getAIConfigStatus(
    {
      customBaseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
      model: 'gemini-3.8-flash',
      apiKey: '',
    },
    { checked: true, geminiReady: true, openAICompatibleKeyConfigured: false }
  );
  assert.equal(status.configured, true);
  assert.equal(status.usesServerKey, true);
});

test('getAIConfigStatus allows local server without API key and rejects missing model', () => {
  const localReady = getAIConfigStatus(
    { customBaseUrl: 'http://localhost:11434/v1', model: 'qwen2.5-math:7b', apiKey: '' },
    { checked: true, geminiReady: false, openAICompatibleKeyConfigured: false }
  );
  assert.equal(localReady.configured, true);
  assert.equal(localReady.isLocal, true);

  const missingModel = getAIConfigStatus(
    { customBaseUrl: 'https://api.openai.com/v1', model: '  ', apiKey: 'sk-test' },
    { checked: true, geminiReady: false, openAICompatibleKeyConfigured: false }
  );
  assert.equal(missingModel.configured, false);
  assert.equal(missingModel.reason, 'missing_model');
});

test('getAIConfigStatus reports checking while server status is pending with no client key', () => {
  const checking = getAIConfigStatus(
    { customBaseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini', apiKey: '' },
    { checked: false, geminiReady: false, openAICompatibleKeyConfigured: false }
  );
  assert.equal(checking.configured, false);
  assert.equal(checking.reason, 'checking');
});
