/** Bundled, read-only directory. No discovery requests or tool execution. */
export const PLUGIN_DIRECTORY_REVIEWED = '2026-11-30';
const entries = [
  {id:'webllm', name:'WebLLM', group:'local', status:'Built in · device dependent', detail:'Runs supported models on this device after download. Use Check this device to see browser support.', url:'https://webllm.mlc.ai/docs/'},
  {id:'cloudflare', name:'Cloudflare Workers AI', group:'hosted', status:'Supported · setup required', detail:'MAX-ALPHA uses its existing hosted connection. The provider catalog does not change your configured model.', url:'https://developers.cloudflare.com/workers-ai/models/'},
  {id:'gemini', name:'Google Gemini', group:'hosted', status:'Supported · support service only', detail:'Available through the existing Gemini support route if it is configured. The latest Gemini models are not automatically enabled.', url:'https://aistudio.google.com/docs/models'},
  {id:'chatgpt', name:'ChatGPT connected apps', group:'external', status:'Works in ChatGPT · not connected here', detail:'Browse official apps for services such as Google Drive and Slack. Connections and permissions in ChatGPT do not carry over to MAX-ALPHA.', url:'https://help.openai.com/en/articles/11487775-connected-apps-in-chatgpt'},
  {id:'mcp', name:'MCP Registry', group:'external', status:'Reference only · no server connection', detail:'Find published MCP servers. Being listed is not a security endorsement. This directory cannot install or run them.', url:'https://registry.modelcontextprotocol.io/'}
];
export const AI_PLUGIN_DIRECTORY = Object.freeze(entries.map(entry => Object.freeze(entry)));
export const AI_PLUGIN_GROUPS = Object.freeze([
  ['all', 'All tools'], ['local', 'On this device'], ['hosted', 'Hosted AI'], ['external', 'External references']
].map(group => Object.freeze(group)));

export function selectAIPlugins(group) {
  if (group === 'all') return AI_PLUGIN_DIRECTORY;
  return AI_PLUGIN_DIRECTORY.filter(entry => entry.group === group);
}

export function renderAIPluginDirectory(doc = document) {
  const node = (tag, text = '', className = '') => {
    const item = doc.createElement(tag);
    item.textContent = text;
    if (className) item.className = className;
    return item;
  };
  const root = node('section', '', 'ext-section');
  root.append(node('h4', 'AI tools and plug-ins'),
    node('p', 'Browse tools in MAX-ALPHA and official external references. Nothing is installed, connected or sent to a provider from this directory.', 'muted'),
    node('p', 'Catalog reviewed ' + PLUGIN_DIRECTORY_REVIEWED + '.', 'muted'));
  const label = node('label', '', 'ext-field');
  const filter = node('select');
  for (const [id, title] of AI_PLUGIN_GROUPS) {
    const option = node('option', title);
    option.value = id;
    filter.append(option);
  }
  filter.value = 'all';
  label.append(node('span', 'Show AI tools'), filter);
  const rows = node('div', '', 'ext-cards');
  rows.setAttribute('aria-live', 'polite');
  const render = () => {
    rows.replaceChildren();
    for (const entry of selectAIPlugins(filter.value)) {
      const card = node('div', '', 'ext-card');
      const link = node('a', 'Official reference: ' + entry.name);
      link.href = entry.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      card.append(node('strong', entry.name), node('span', entry.status), node('p', entry.detail, 'muted'), link);
      rows.append(card);
    }
  };
  filter.addEventListener('change', render);
  root.append(label, rows);
  render();
  return root;
}
