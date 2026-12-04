import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const command = args.shift() || 'help';
const cwd = process.cwd();
const dataDir = path.join(cwd, '.jett-link');
const conversationsDir = path.join(dataDir, 'conversations');
fs.mkdirSync(conversationsDir, { recursive: true });

function getArg(name, fallback = null) {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
}
function hasArg(name) { return args.includes(name); }
function sleep(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }
function iso() { return new Date().toISOString(); }
function id(prefix='comm') {
  return prefix + '-' + new Date().toISOString().replace(/[-:.TZ]/g,'').slice(0,14) + '-' + crypto.randomBytes(3).toString('hex');
}
function resolveClaude() {
  if (process.env.CLAUDE_BIN) return process.env.CLAUDE_BIN;
  const candidates = process.platform === 'win32'
    ? [
        process.env.APPDATA && path.join(process.env.APPDATA,'npm','node_modules','@anthropic-ai','claude-code','bin','claude.exe'),
        process.env.APPDATA && path.join(process.env.APPDATA,'npm','claude.cmd'),
        'claude.cmd', 'claude'
      ]
    : ['claude'];
  for (const c of candidates.filter(Boolean)) {
    if (path.isAbsolute(c) && fs.existsSync(c)) return c;
    if (!path.isAbsolute(c)) return c;
  }
  throw new Error('Claude Code CLI not found. Set CLAUDE_BIN.');
}
function quoteCmd(s) { return '"' + String(s).replace(/"/g, '""') + '"'; }
function runClaude(cliArgs, input='') {
  const cli = resolveClaude();
  let r;
  if (process.platform === 'win32' && cli.toLowerCase().endsWith('.cmd')) {
    const cmdline = ['call', quoteCmd(cli), ...cliArgs.map(quoteCmd)].join(' ');
    r = spawnSync('cmd.exe', ['/d','/s','/c', cmdline], { input, encoding:'utf8', cwd, maxBuffer: 20*1024*1024 });
  } else {
    r = spawnSync(cli, cliArgs, { input, encoding:'utf8', cwd, maxBuffer: 20*1024*1024 });
  }
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error((r.stderr || r.stdout || 'Claude failed').trim());
  return { stdout:(r.stdout||'').trim(), stderr:(r.stderr||'').trim() };
}
function statePath(cid) { return path.join(conversationsDir, cid + '.json'); }
function transcriptPath(cid) { return path.join(conversationsDir, cid + '.jsonl'); }
function loadState(cid) { return JSON.parse(fs.readFileSync(statePath(cid),'utf8')); }
function saveState(s) { fs.writeFileSync(statePath(s.conversationId), JSON.stringify(s,null,2)); }
function append(cid, msg) { fs.appendFileSync(transcriptPath(cid), JSON.stringify(msg) + os.EOL); }
function messageFromArgs() {
  const f = getArg('--message-file');
  if (f) return fs.readFileSync(path.resolve(f),'utf8');
  const m = getArg('--message');
  if (m) return m;
  throw new Error('Provide --message or --message-file.');
}
function parseClaudeJson(raw) {
  const parsed = JSON.parse(raw);
  if (!parsed.session_id || typeof parsed.result !== 'string') throw new Error('Unexpected Claude JSON output.');
  return parsed;
}
function humanTranscript(cid) {
  const lines = fs.readFileSync(transcriptPath(cid),'utf8').trim().split(/\r?\n/).filter(Boolean);
  for (const line of lines) {
    const m = JSON.parse(line);
    console.log('\n['+m.seq+'] '+m.from+' -> '+m.to+' ('+m.type+')\n'+m.body);
  }
}
if (command === 'doctor') {
  const cli = resolveClaude();
  const r = runClaude(['auth','status']);
  console.log(JSON.stringify({ claudeBin:cli, auth:JSON.parse(r.stdout) }, null, 2));
} else if (command === 'start') {
  const body = messageFromArgs();
  const cid = getArg('--conversation', id());
  if (fs.existsSync(statePath(cid)) || fs.existsSync(transcriptPath(cid))) throw new Error('Conversation already exists. Choose a new --conversation id.');
  const model = getArg('--model','sonnet');
  const delayMs = Number(getArg('--delay-ms','3000'));
  const from = getArg('--from','chatgpt-architect');
  const to = getArg('--to','claude-reviewer');
  const outboundId=crypto.randomUUID();
  append(cid,{seq:1,message_id:outboundId,conversation_id:cid,in_reply_to:null,from,to,type:'MESSAGE',timestamp:iso(),next_speaker:to,body});
  sleep(delayMs);
  const out = parseClaudeJson(runClaude(['-p','--output-format','json','--model',model], body).stdout);
  const inboundId=crypto.randomUUID();
  append(cid,{seq:2,message_id:inboundId,conversation_id:cid,in_reply_to:outboundId,from:to,to:from,type:'RESPONSE',timestamp:iso(),next_speaker:from,body:out.result});
  const state={conversationId:cid,sessionId:out.session_id,model,from,to,nextSeq:3,lastMessageId:inboundId,closed:false,createdAt:iso(),updatedAt:iso()};
  saveState(state);
  console.log(JSON.stringify({conversation_id:cid,session_id:out.session_id,response:out.result},null,2));
} else if (command === 'send') {
  const cid = getArg('--conversation');
  if (!cid) throw new Error('Provide --conversation.');
  const s = loadState(cid);
  if (s.closed && !hasArg('--force')) throw new Error('Conversation is closed.');
  const body = messageFromArgs();
  const delayMs = Number(getArg('--delay-ms','3000'));
  const outboundId=crypto.randomUUID();
  append(cid,{seq:s.nextSeq,message_id:outboundId,conversation_id:cid,in_reply_to:s.lastMessageId||null,from:s.from,to:s.to,type:'MESSAGE',timestamp:iso(),next_speaker:s.to,body});
  sleep(delayMs);
  const out = parseClaudeJson(runClaude(['--resume',s.sessionId,'-p','--output-format','json','--model',s.model], body).stdout);
  const inboundId=crypto.randomUUID();
  append(cid,{seq:s.nextSeq+1,message_id:inboundId,conversation_id:cid,in_reply_to:outboundId,from:s.to,to:s.from,type:'RESPONSE',timestamp:iso(),next_speaker:s.from,body:out.result});
  s.nextSeq += 2; s.lastMessageId=inboundId; s.updatedAt=iso(); saveState(s);
  console.log(JSON.stringify({conversation_id:cid,session_id:s.sessionId,response:out.result},null,2));
} else if (command === 'show') {
  const cid=getArg('--conversation'); if(!cid) throw new Error('Provide --conversation.'); humanTranscript(cid);
} else if (command === 'status') {
  const cid=getArg('--conversation'); if(!cid) throw new Error('Provide --conversation.'); console.log(JSON.stringify(loadState(cid),null,2));
} else if (command === 'close') {
  const cid=getArg('--conversation'); if(!cid) throw new Error('Provide --conversation.');
  const s=loadState(cid); s.closed=true; s.updatedAt=iso(); saveState(s); console.log('CLOSED '+cid);
} else {
  console.log('Jett Agent Link PoC\nCommands: doctor | start | send | show | status | close\nUse --message or --message-file. start/send default to a 3000ms delay.');
}
