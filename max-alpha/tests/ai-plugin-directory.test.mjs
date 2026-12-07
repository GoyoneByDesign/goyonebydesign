import assert from 'node:assert/strict';
import test from 'node:test';
import {AI_PLUGIN_DIRECTORY, AI_PLUGIN_GROUPS, renderAIPluginDirectory, selectAIPlugins} from '../ai-plugin-directory.js';

const doc = {createElement(tag) { return {
  tag, children:[], attrs:{}, events:{},
  setAttribute(key,value) { this.attrs[key]=value; },
  addEventListener(key,handler) { this.events[key]=handler; },
  append(...children) { this.children.push(...children); },
  replaceChildren(...children) { this.children=children; },
}; }};

test('categorizes support and keeps provider references pinned to HTTPS', () => {
  assert.deepEqual(AI_PLUGIN_GROUPS.map(([id])=>id), ['all','local','hosted','external']);
  const expected = [
    'webllm.mlc.ai','developers.cloudflare.com','aistudio.google.com','help.openai.com','registry.modelcontextprotocol.io'
  ];
  assert.deepEqual(AI_PLUGIN_DIRECTORY.map(x=>new URL(x.url).hostname),expected);
  for(const entry of AI_PLUGIN_DIRECTORY) {
    assert.equal(new URL(entry.url).protocol,'https:');
    assert.ok(Object.isFrozen(entry));
  }
  assert.equal(new Set(AI_PLUGIN_DIRECTORY.map(x=>x.id)).size,AI_PLUGIN_DIRECTORY.length);
  assert.deepEqual(selectAIPlugins('invalid'),[]);
  assert.deepEqual(selectAIPlugins('hosted').map(x=>x.id),['cloudflare','gemini']);
});

test('renders the full directory then filters without showing external tools as connected', () => {
  const root=renderAIPluginDirectory(doc);
  const [title, notice, reviewed, label, cards]=root.children;
  assert.equal(title.textContent,'AI tools and plug-ins');
  assert.match(notice.textContent,/Nothing is installed/);
  assert.match(reviewed.textContent,/2026-11-30/);
  assert.equal(cards.attrs['aria-live'],'polite');
  assert.equal(cards.children.length,5);
  const select=label.children[1];
  select.value='external';
  select.events.change();
  assert.equal(cards.children.length,2);
  assert.match(cards.children[0].children[1].textContent,/not connected here/);
  assert.match(cards.children[1].children[1].textContent,/no server connection/);
  for(const card of cards.children) {
    const link = card.children[3];
    assert.equal(link.target,'_blank');
    assert.equal(link.rel,'noopener noreferrer');
  }
  select.value='all';
  select.events.change();
  assert.equal(cards.children.length,5);
});

test('ordinary rendering and filter changes never use fetch', (t) => {
  const fetch=t.mock.method(globalThis,'fetch',()=>{throw Error('network forbidden');});
  const root=renderAIPluginDirectory(doc);
  const select=root.children[3].children[1];
  select.value='local';
  select.events.change();
  assert.equal(root.children[4].children.length,1);
  assert.equal(fetch.mock.callCount(),0);
});
