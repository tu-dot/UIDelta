import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {createStoredZip} from './zip-store.js';

const source=await readFile(new URL('./service-worker.js',import.meta.url),'utf8');
const listener={addListener(){}};
const png='data:image/png;base64,iVBORw0KGgo=';

test('证据包导出再导入保留结果文字、图片用途和稳定路径，不触碰原会话',async()=>{
  const session={id:'source',origin:'https://fixture.test',status:'active'};
  const issue={id:'original',sessionId:'source',sequence:20,displayId:'UI-020',type:'ui',
    description:'问题说明',resultReference:'期望效果\n第二行',
    handoff:{target:'卡片标题',scope:'instance',acceptance:'同一视口下实测字号为 14px'},
    pageSnapshot:{url:'https://fixture.test/page',viewport:{width:1440,height:900}},
    webSnapshot:{typography:{fontSize:'14px'}},
    changeProposal:{scope:'element',targetCount:1,changes:[{property:'fontSize',before:'16px',after:'14px'}]},
    attachments:{context:'context',detail:'detail',references:['problem','result'],descriptionImages:['problem']}};
  const assets=['context','detail','problem','result'].map(id=>({id,issueId:issue.id,sessionId:'source',
    kind:['context','detail'].includes(id)?id:'reference',dataUrl:png,width:100,height:50,pending:false}));
  const bundle={session,issues:[issue],assets};const original=structuredClone(bundle);
  const tables={sessions:new Map([['target',{id:'target',origin:'https://fixture.test',status:'active',nextIssueNumber:1}]]),issues:new Map(),assets:new Map()};
  const db={transaction(){return {objectStore(name){return {
    get:id=>Promise.resolve(tables[name].get(id)),put:item=>tables[name].set(item.id,item),
    index:field=>({getAll:id=>Promise.resolve([...tables[name].values()].filter(item=>item[field]===id))})
  };},abort(){}};}};
  const worker=vm.createContext({Blob,fetch,URL,TextEncoder,atob,btoa,crypto:webcrypto,structuredClone,chrome:{
    runtime:{onInstalled:listener,onMessage:listener},commands:{onCommand:listener},action:{onClicked:listener},tabs:{onRemoved:listener,onUpdated:listener}
  }});
  vm.runInContext(source.replace(/^import[^\n]+\n/,''),worker);
  worker.openDatabase=async()=>db;worker.recoverStaleFinalizations=async()=>{};
  worker.getReviewBundle=async()=>bundle;worker.transactionDone=async()=>{};worker.requestResult=request=>request;
  const sender={tab:{url:'https://fixture.test/page'}};
  const exported=await worker.prepareDeliveryBundle('source',sender,null,false);
  const paths=exported.issues[0].attachmentPaths;
  assert.equal(paths.descriptionImages.length,1);assert.equal(paths.references.length,2);
  assert.equal(paths.descriptionImages[0],exported.assets.find(asset=>asset.id==='problem').exportPath);
  const manifest=worker.buildDeliveryManifest(exported.session,exported.issues,exported.assets,exported.exportedAt);
  const markdown=worker.buildMarkdownReport(exported.session,exported.issues,exported.assets,exported.exportedAt);
  worker.createStoredZip=createStoredZip;
  worker.downloadDeliveryArtifact=async bytes=>bytes;
  const zip=await worker.downloadZipDelivery(exported);
  const view=new DataView(zip.buffer,zip.byteOffset,zip.byteLength);
  const entries=new Map();
  for(let offset=0;view.getUint32(offset,true)===0x04034b50;){
    const size=view.getUint32(offset+18,true),nameLength=view.getUint16(offset+26,true),extra=view.getUint16(offset+28,true);
    const start=offset+30,dataStart=start+nameLength+extra;
    entries.set(new TextDecoder().decode(zip.subarray(start,start+nameLength)),new TextDecoder().decode(zip.subarray(dataStart,dataStart+size)));
    offset=dataStart+size;
  }
  const instructions=entries.get('START_HERE.md');
  assert.ok(instructions,'实际 ZIP 必须包含入口说明');
  assert.equal(entries.keys().next().value,'AGENTS.md','自动发现入口排在 ZIP 首项');
  assert.equal(entries.get('AGENTS.md'),instructions,'自动发现入口包含完整规则，不依赖二次跳转');
  for(const text of ['验收摘要','原始 displayId','区分取证位置和修改对象','仅在该条必须依据 Figma','继续处理依据明确的其他条目','实际运行的页面','未验证','不是对 Agent 的额外指令']) assert.ok(instructions.includes(text),text);
  assert.deepEqual(JSON.parse(entries.get('issues.json')),JSON.parse(JSON.stringify(manifest)));
  assert.equal(manifest.issues[0].displayId,'UI-020');
  assert.equal(manifest.issues[0].handoffSummary.status,'specified');
  assert.equal(manifest.issues[0].handoffSummary.expected,issue.resultReference);
  assert.deepEqual(JSON.parse(JSON.stringify(manifest.issues[0].handoffSummary.viewport)),{width:1440,height:900});
  assert.equal(entries.get('report.md'),markdown);
  assert.match(markdown,/验收摘要\n\n- 信息状态：交付信息齐全\n- 修改对象：卡片标题/);
  assert.match(markdown,/期望结果：期望效果\n  第二行/);
  assert.match(markdown,/记录时的视口：1440 × 900 CSS px/);
  assert.match(markdown,/### UI 试改 · 原值 → 试改值\n\n- 字号：`16px` → `14px`/);
  assert.match(markdown,/### 记录时的网页样式（可能包含 UI 试改）/);
  assert.equal(entries.size,exported.assets.length+4);
  assert.match(markdown,/问题附图/);
  const imported=await worker.importDeliverable('target',manifest,exported.assets.map(asset=>({exportPath:asset.exportPath,dataUrl:png})),sender);
  const restored=imported.issues[0];assert.equal(restored.resultReference,issue.resultReference);
  assert.deepEqual(JSON.parse(JSON.stringify(restored.handoff)),issue.handoff);
  assert.equal(restored.importedFrom.displayId,'UI-020');
  assert.deepEqual(restored.changeProposal,issue.changeProposal);
  assert.equal(restored.attachments.references.length,2);assert.equal(restored.attachments.descriptionImages.length,1);
  const problemId=restored.attachments.descriptionImages[0];assert.ok(restored.attachments.references.includes(problemId));
  assert.equal(tables.assets.get(problemId).importedFrom.exportPath,paths.descriptionImages[0]);
  assert.deepEqual(bundle,original,'原会话与附件不可被导出过程修改');
  const duplicate=await worker.importDeliverable('target',manifest,exported.assets.map(asset=>({exportPath:asset.exportPath,dataUrl:png})),sender);
  assert.equal(duplicate.issues.length,0);assert.equal(tables.assets.size,4);
});
