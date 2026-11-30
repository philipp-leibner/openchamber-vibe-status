(()=>{var _="openchamber.sdk";var Ie="data-oc-scrolling",je=`
:root {
  /* Quiet at rest like the app's own thumbs; hover gives a clear grab target. */
  --oc-scrollbar-thumb: color-mix(in srgb, var(--oc-muted, currentColor) 18%, transparent);
  --oc-scrollbar-thumb-hover: color-mix(in srgb, var(--oc-muted, currentColor) 36%, transparent);
  scrollbar-gutter: stable;
}
* {
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}
:hover, [${Ie}] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
/* Chromium's standard scrollbar properties otherwise override its pseudo-elements. */
@supports selector(::-webkit-scrollbar) {
  *, :hover, [${Ie}] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [${Ie}]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [${Ie}] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
`;function jt(e){let r=e.documentElement;if(r.hasAttribute("data-oc-scrollbar-activity"))return;r.setAttribute("data-oc-scrollbar-activity","");let s=new WeakMap;e.addEventListener("scroll",T=>{let d=T.target===e?r:T.target;if(!(d instanceof Element))return;d.hasAttribute("data-oc-scrolling")||d.setAttribute("data-oc-scrolling","");let A=s.get(d);A!==void 0&&clearTimeout(A),s.set(d,setTimeout(()=>{s.delete(d),d.removeAttribute("data-oc-scrolling")},1e3))},{capture:!0,passive:!0})}var jo=`(${jt.toString()})(document);`;var zt=e=>{let r=[],s=0,T=0;return{push:d=>{for(r.push(d),T+=d.length;T-s>e&&r.length>1;){let A=r.shift();T-=A?.length??0,s=0}},pull:d=>{let A=0;for(;A<d.length&&r.length>0;){let L=r[0],M=Math.min(d.length-A,L.length-s);d.set(L.subarray(s,s+M),A),A+=M,s+=M,s>=L.length&&(r.shift(),T-=L.length,s=0)}d.fill(0,A)},clear:()=>{r.length=0,s=0,T=0},get size(){return T-s}}};var Qt=/^[a-z][a-z0-9-]{0,39}$/;var qt=e=>Object(e)===e&&!Array.isArray(e),ze=(e,r)=>Object.keys(e).every(s=>r.includes(s)),Jt=e=>String(e)===e&&e.length>=1&&e.length<=60,Yt=e=>String(e)===e&&e.length>=1&&e.length<=80,Zt=e=>{if(!Array.isArray(e)||e.length>4)return!1;let r=new Set;for(let s of e){if(!qt(s)||!Qt.test(s.id)||!Jt(s.label)||s.disabled!==void 0&&s.disabled!==!0&&s.disabled!==!1||r.has(s.id))return!1;if(r.add(s.id),s.kind==="button"){if(!ze(s,["kind","id","label","disabled"]))return!1;continue}if(s.kind!=="select"||!ze(s,["kind","id","label","value","options","disabled"])||!Yt(s.value)||!Array.isArray(s.options)||s.options.length<1||s.options.length>16)return!1;let T=new Set;for(let d of s.options){if(!qt(d)||!ze(d,["value","label"])||!Yt(d.value)||!Jt(d.label)||T.has(d.value))return!1;T.add(d.value)}if(!T.has(s.value))return!1}return!0};var qo=1024*1024;var eo=["{id}","{segment}","{segments+}"];var yr=new Set(eo);var to=["turn-finished","turn-failed","permission-asked","question-asked","turn-started","session-created","session-archived","session-deleted"];var Pr=new Set(to);var qe=e=>"bytes"in e?e.bytes.byteLength:e.content.length,oo=(e,r)=>{if(e.path!==r.path||e.readOnly!==r.readOnly)return!1;if(e.encoding==="text"||r.encoding==="text")return e.encoding==="text"&&r.encoding==="text"&&e.content===r.content;if(e.bytes.byteLength!==r.bytes.byteLength)return!1;for(let s=0;s<e.bytes.byteLength;s+=1)if(e.bytes[s]!==r.bytes[s])return!1;return!0};var ro=/^[A-Za-z0-9_-]{1,80}$/;var no=["left","right","top","bottom"];var so=(e,r=0,s={remaining:16e3})=>{if(--s.remaining<0||r>=32)return!1;if(e===null)return!0;let T=Array.isArray(e)?e:Object(e)===e?Object.values(e):[];for(let d of T)if(!so(d,r+1,s))return!1;return!0},Je=e=>{if(e===null||e===!0||e===!1)return!0;if(Array.isArray(e))return Object.keys(e).every(r=>/^(0|[1-9]\d*)$/.test(r)&&Number(r)<e.length)&&e.every(Je);if(Object(e)===e){let r=Object.getPrototypeOf(e);return(r===null||r===Object.prototype)&&Object.values(e).every(Je)}return String(e)===e||Number.isFinite(e)},Ye=e=>{try{return String(e.id)!==e.id||!ro.test(e.id)||!Number.isFinite(e.anchor.x)||Math.abs(e.anchor.x)>1e5||!Number.isFinite(e.anchor.y)||Math.abs(e.anchor.y)>1e5||!Number.isFinite(e.anchor.width)||!Number.isFinite(e.anchor.height)||e.anchor.width<=0||e.anchor.height<=0||e.anchor.width>1e5||e.anchor.height>1e5||!Number.isInteger(e.width)||e.width<160||e.width>640||!Number.isInteger(e.height)||e.height<48||e.height>480||e.side!==void 0&&!no.includes(e.side)||e.focus!==void 0&&e.focus!==!0&&e.focus!==!1||!so(e.data)||!Je(e.data)?!1:JSON.stringify(e.data).length<=16e3}catch{return!1}};var io=/^[0-9a-f]{7,64}$/i,ao=e=>io.test(e),Qe=255,co=(e,r,s)=>({openCommit:T=>ao(T)?e({channel:_,v:1,type:"open-commit",id:r(),payload:{sha:T}}):s("Commit id must be 7 to 64 hex characters."),openWalkthrough:({base:T})=>{let d=T.trim();return!d||d.length>Qe?s(`Base must contain 1 to ${Qe} characters.`):e({channel:_,v:1,type:"open-walkthrough",id:r(),payload:{base:d}})}});var et=2e3;var po=["file","directory","other","missing"],tt=e=>!!(e&&"sessionId"in e),ot=e=>!!(e&&"sent"in e&&!("sessionId"in e));var xe=500,ge=32e3,Eo=16e3,_o=128,uo=200,To=2e3,So=16e3,fo=80,Ao=200,Oo=16e3;var Ro=2e3;var rt=2e4,be=1024,ke=2e6;var Me=64e3,Ue=8e3,nt=4e3;var st=96e4,Yo=60*6e4;var ho=999,mo=1e4,Ee=500,Io=["HOST_UNAVAILABLE","HOST_TIMEOUT","HOST_REJECTED","DISCONNECTED","DISABLED","BAD_PATH","NO_INTEGRATION","NO_SERVICE","SERVICE_FAILED","REQUEST_FAILED","RESPONSE_TOO_LARGE","NO_SESSION","SESSION_BUSY","NOT_GRANTED","NO_DIRECTORY","NOT_FOUND","FILE_TOO_LARGE","DENIED","NO_MODEL","MODEL_FAILED","UNSUPPORTED"],xo=["stopped","starting","ready","failed"],Qo=new Set(Io),go=e=>Qo.has(e),bo=e=>e&&go(e)?e:"HOST_REJECTED",ee=e=>e===void 0?!1:e===null||e===!0||e===!1||String(e)===e?!0:Number(e)===e?Number.isFinite(e):Array.isArray(e)?e.every(ee):Object(e)===e?Object.values(e).every(ee):!1,ko=e=>ee(e)&&JSON.stringify(e).length<=Oo,lo=e=>e?.trim().slice(0,Ao)??"",te=e=>{let r=e.id.trim().slice(0,_o),s=e.title.trim().slice(0,uo),T=e.url.trim().slice(0,To),d=e.text?.trim().slice(0,So),A=e.author?.trim().slice(0,fo),L=e.kind==="pull"?"pull":"issue",M={providerId:e.providerId.trim(),id:r,title:s||r,url:T,kind:L};if(d&&(M.text=d),A&&(M.author=A),L==="pull"){let B=lo(e.branches?.head),K=lo(e.branches?.base);B&&K&&(M.branches={head:B,base:K})}return ko(e.data)&&(M.data=e.data),M},it=e=>{let r=te(e);return e.projectId&&(r.projectId=e.projectId),e.navigation&&(r.navigation=e.navigation),e.worktree&&(r.worktree=e.worktree),r},at=e=>{let r={text:e.text.trim().slice(0,Eo)};return e.send&&(r.send=!0),r},ct=e=>e===null||!Number.isFinite(e)?null:Math.min(ho,Math.max(0,Math.round(e))),dt=e=>Number.isFinite(e)?Math.min(mo,Math.max(0,Math.ceil(e))):0;var oe=e=>e.length>0&&e.length<=be&&!e.includes("\0")&&!e.includes("\\");var Ce=e=>!e.startsWith("/")||e.includes("\0")||e.includes("\\")||e.includes("://")||e.length>Ro?!1:!e.split("/").some(s=>s==="."||s===".."),Zo=new Set(xo),lt=e=>!!(e&&"status"in e&&Zo.has(String(e.status))&&!("body"in e)),ye=e=>!!(e&&"status"in e&&"body"in e&&Number.isInteger(e.status)),pt=e=>!!(e&&"content"in e&&String(e.content)===e.content),Et=e=>!!(e&&"written"in e&&e.written===!0),_t=e=>!!(e&&"entries"in e&&Array.isArray(e.entries)),er=new Set(po),ut=e=>!!(e&&"kind"in e&&"size"in e&&er.has(String(e.kind))&&Number.isFinite(e.size)),Tt=e=>!!(e&&"text"in e&&String(e.text)===e.text&&!("status"in e)),tr=new Set(["workspace","shells","ready","directory","session","connection","settings","session-lifecycle","item","resolve","action","service-event","status-control-event","popover-closed","file-open","file-snapshot","file-saved","generate-late","microphone-audio","microphone-ended"]),or=e=>Object(e)===e?e:null,Ze=e=>String(e)===e&&e.length>0,rr=e=>{if(!Ze(e.id))return null;if(e.ok===!0){let r={channel:_,v:1,type:"result",id:e.id,ok:!0};return Object(e.payload)===e.payload&&(r.payload=e.payload),r}return e.ok===!1&&Ze(e.error)?{channel:_,v:1,type:"result",id:e.id,ok:!1,error:e.error,code:bo(Ze(e.code)?e.code:void 0)}:null},St=e=>{let r=or(e);return!r||r.channel!==_||r.v!==1?null:r.type==="result"?rr(r):!tr.has(String(r.type))||Object(r.payload)!==r.payload?null:r};var Mo=e=>"key"in e&&"metaKey"in e&&"ctrlKey"in e,nr=e=>(e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==="s",c=class extends Error{code;constructor(r,s){super(s),this.name="HostRequestError",this.code=r}},Uo=()=>Promise.reject(new c("BAD_PATH",'Request path must start with "/" and stay on the declared origin.')),Ne=()=>Promise.reject(new c("BAD_PATH",`File path must be 1 to ${be} characters without NUL or backslash.`)),ve=e=>{if(e!==void 0){if(Object(e)!==e||Array.isArray(e)||e.scope!==void 0&&e.scope!=="instance"&&e.scope!=="device")throw new c("HOST_REJECTED",'Storage scope must be "instance" or "device".');return e.scope==="device"?"device":void 0}},E=e=>(e.value+=1,`oc-${e.value}`),ht=(e={})=>{let r=e.target??("window"in globalThis?window:null);if(!r)throw new c("HOST_UNAVAILABLE","No window. connectHost runs in a browser frame.");let s=e.acceptSource??(t=>t===r.parent),T=e.requestTimeoutMs??rt,d=new Set,A=new Set,L=new Set,M=new Set,B=new Set,K=new Set,se=new Set,ue=new Set,Te=new Set,Se=new Set,fe=new Set,q=new Set,$e=[],ie=null,ae=null,Ae=new Set,Oe=new Set,ce=null,de=null,Ve=!1,J=new Map,Y=new Map,Q=new Map,D=!1,p={value:0},l=null,X=null,le=!1,pe=!1,Pt=null,P=null,wt=t=>t?{sessionId:t.id,phase:t.busy?"started":"completed"}:null,C=t=>{r.parent.postMessage(t,"*")},Gt=()=>{D||r.parent===r||q.size===0||l?.features?.lateGenerateResults!==!0||C({channel:_,v:1,type:"generate-late-listen"})},O=(t,o)=>{for(let a of t)try{a(o)}catch(i){console.error(i)}},Dt=t=>{if(!(t instanceof MessageEvent)||!s(t.source))return;let o=St(t.data);if(!o)return;if(o.type==="workspace"){let i=Y.get(o.payload.subscriptionId);i&&O([i],o.payload.snapshot);return}if(o.type==="shells"){let i=Q.get(o.payload.subscriptionId);i&&O([i],o.payload.snapshot);return}if(o.type==="microphone-audio"){P?.queue.push(o.payload.samples);return}if(o.type==="microphone-ended"){let i=P;if(!i)return;P=null,i.release(),O(i.endedListeners,o.payload.reason);return}if(o.type==="ready"){l=o.payload,X=wt(o.payload.session),O(d,o.payload),O(A,o.payload.directory),O(L,o.payload.session),X&&O(M,X),O(B,o.payload.connection),O(K,o.payload.settings),O(se,o.payload.item),o.payload.block&&O(ue,o.payload.block),Gt();return}if(o.type==="service-event"){O(Te,o.payload);return}if(o.type==="generate-late"){q.size===0?$e.push(o.payload):O(q,o.payload);return}if(o.type==="directory"){l&&(l={...l,directory:o.payload.directory}),O(A,o.payload.directory);return}if(o.type==="session"){l&&(l={...l,session:o.payload.session}),o.payload.session?X?.sessionId!==o.payload.session.id&&(X=wt(o.payload.session)):X=null,O(L,o.payload.session);return}if(o.type==="session-lifecycle"){X=o.payload,O(M,o.payload);return}if(o.type==="connection"){l&&(l={...l,connection:o.payload.connection}),O(B,o.payload.connection);return}if(o.type==="settings"){l&&(l={...l,settings:o.payload.settings}),O(K,o.payload.settings);return}if(o.type==="item"){l&&(l={...l,item:o.payload.item}),O(se,o.payload.item);return}if(o.type==="status-control-event"){O(Se,o.payload);return}if(o.type==="popover-closed"){O(fe,o.payload);return}if(o.type==="action"){let i=f=>{D||C({channel:_,v:1,type:"action-result",id:o.id,payload:f})},S=ae;if(!S){i({ok:!1,error:"This extension does not handle background actions."});return}Promise.resolve().then(()=>S(o.payload)).then(()=>i({ok:!0}),f=>{let R=(f instanceof Error?f.message:String(f)).trim();i({ok:!1,error:(R||"Action failed.").slice(0,Ee)})});return}if(o.type==="file-open"){let i=o.payload;if(de&&oo(de,i))return;de=i,O(Ae,o.payload);return}if(o.type==="file-saved"){O(Oe,o.payload.version);return}if(o.type==="file-snapshot"){let i=R=>{D||C({channel:_,v:1,type:"file-snapshot-result",id:o.id,payload:R})},S=R=>i({error:(R.trim()||"Could not read the edited file.").slice(0,Ee)}),f=ce;if(!f){S("This extension does not edit files.");return}Promise.resolve().then(()=>f(o.payload.purpose)).then(R=>{if(qe(R)>2e7){S(`The file is over ${2e7} ${"bytes"in R?"bytes":"characters"}.`);return}if(R.version.length>256){S(`The snapshot version is over ${256} characters.`);return}i({snapshot:"bytes"in R?{bytes:R.bytes,version:R.version}:{content:R.content,version:R.version}})},R=>S(R instanceof Error?R.message:String(R)));return}if(o.type==="resolve"){let i=f=>{C({channel:_,v:1,type:"resolve-result",id:o.id,payload:f})},S=ie;if(!S){i({error:"This extension does not resolve commands."});return}Promise.resolve().then(()=>S(o.payload)).then(f=>i({item:f?te(f):null}),f=>{let R=(f instanceof Error?f.message:String(f)).trim();i({error:(R||"Command failed.").slice(0,Ee)})});return}let a=J.get(o.id);if(a){if(clearTimeout(a.timer),J.delete(o.id),o.ok){a.resolve(o.payload);return}a.reject(new c(o.code,o.error))}};r.addEventListener("message",Dt),C({channel:_,v:1,type:"hello"});let k=(t,o=T)=>D||r.parent===r?Promise.reject(new c("HOST_UNAVAILABLE","No host frame. This page is not in an iframe.")):new Promise((a,i)=>{let S=setTimeout(()=>{J.delete(t.id),i(new c("HOST_TIMEOUT","Host did not answer in time."))},o);J.set(t.id,{resolve:a,reject:i,timer:S}),C(t)}),b=t=>k(t).then(()=>{}),I={channel:_,v:1},Fe=t=>{!D&&r.parent!==r&&C(t)},Ht=()=>Fe({...I,type:"file-save"}),Be=()=>{!D&&r.parent!==r&&C({...I,type:"microphone-close",id:E(p)})},Ko=async()=>{if(P)throw new c("HOST_REJECTED","The microphone is already open in this frame.");if(l?.features?.microphone!==!0)throw new c("UNSUPPORTED","This OpenChamber cannot share the microphone with extensions.");let t=globalThis.AudioContext;if(typeof t!="function")throw new c("UNSUPPORTED","This frame has no Web Audio.");let o=new t;if(o.sampleRate<8e3||o.sampleRate>192e3)throw o.close().catch(()=>{}),new c("UNSUPPORTED",`Audio at ${o.sampleRate} Hz is not supported.`);let a=o.state==="suspended"?o.resume().catch(()=>{}):void 0,i=zt(Math.round(o.sampleRate/4)),S=o.createScriptProcessor(1024,1,1);S.onaudioprocess=G=>i.pull(G.outputBuffer.getChannelData(0));let f=o.createMediaStreamDestination();S.connect(f);let R=new Set,Z={queue:i,endedListeners:R,release:()=>{S.onaudioprocess=null,S.disconnect(),i.clear();for(let G of f.stream.getTracks())G.stop();o.close().catch(()=>{})}};P=Z;try{let G=await k({...I,type:"microphone-open",id:E(p),payload:{sampleRate:o.sampleRate}},12e4);if(!G||!("opened"in G)||G.opened!==!0)throw new c("HOST_REJECTED","Host did not open the microphone.");if(await a,P!==Z)throw new c("DISCONNECTED","The microphone closed while it was opening.")}catch(G){throw P===Z&&(P=null),Z.release(),Be(),G}return{stream:f.stream,close:()=>{P===Z&&(P=null,Z.release(),Be())},onEnded:G=>(R.add(G),()=>{R.delete(G)})}},Xt=t=>{!Mo(t)||!nr(t)||(t.preventDefault(),Ht())},$t=t=>{!Mo(t)||t.key!=="Escape"||l?.surface!=="popover"||!l.popover||(t.preventDefault(),Kt(l.popover.id,"escape").catch(()=>{}))},Re=()=>{let t=l?.surface==="popover"?l.popover:void 0;if(!t)return;let o=le||pe;Pt!==o&&(Pt=o,Wt(t.id,o).catch(()=>{}))},he=()=>{l?.surface!=="popover"||le||(le=!0,Re())},Vt=t=>{l?.surface!=="popover"||t.relatedTarget!==null||!le||(le=!1,Re())},Ft=()=>{l?.surface!=="popover"||pe||(pe=!0,Re())},Bt=()=>{l?.surface!=="popover"||!pe||(pe=!1,Re())},H=(t,o=1024)=>{if(!t.trim()||t.length>o)throw new c("HOST_REJECTED",`Identity must contain 1 to ${o} characters.`)},Ke=async t=>{t.kind!=="projects"&&H(t.projectId);let o=await k({...I,type:"workspace-read",id:E(p),payload:t});if(!o||!("kind"in o)||!("state"in o)||o.kind!==t.kind)throw new c("HOST_REJECTED","Host did not return workspace data.");return o},We=async(t,o)=>{t.kind!=="projects"&&H(t.projectId);let a=E(p);Y.set(a,o);try{await b({...I,type:"workspace-subscribe",id:E(p),payload:{subscriptionId:a,query:t}})}catch(i){throw Y.delete(a),D||C({...I,type:"workspace-unsubscribe",id:E(p),payload:{subscriptionId:a}}),i}return()=>{!Y.delete(a)||D||C({...I,type:"workspace-unsubscribe",id:E(p),payload:{subscriptionId:a}})}},Wo=async(t,o)=>{t.kind==="session"&&H(t.sessionId),t.kind==="project"&&H(t.projectId);let a=E(p);Q.set(a,o);try{await b({...I,type:"shells-subscribe",id:E(p),payload:{subscriptionId:a,scope:t}})}catch(i){throw Q.delete(a),D||C({...I,type:"shells-unsubscribe",id:E(p),payload:{subscriptionId:a}}),i}return()=>{!Q.delete(a)||D||C({...I,type:"shells-unsubscribe",id:E(p),payload:{subscriptionId:a}})}},me=async t=>{if("key"in t&&(t.key.length===0||t.key.length>128))throw new c("HOST_REJECTED","Storage key must contain 1 to 128 characters.");if(t.op==="set"&&!ee(t.value))throw new c("HOST_REJECTED","Storage values must be JSON.");if(t.op==="set"&&new TextEncoder().encode(JSON.stringify(t.value)).length>65536)throw new c("HOST_REJECTED","Storage value exceeds 64 KiB.");if(t.scope==="device"&&l?.features?.deviceStorage!==!0)throw new c("UNSUPPORTED","This host does not support device storage.");let o=await k({...I,type:"storage",id:E(p),payload:t});if(!o||!("storage"in o)||o.op!==t.op)throw new c("HOST_REJECTED","Host did not return storage data.");return o},Kt=(t,o)=>l?.features?.popovers!==!0&&!(l?.surface==="popover"&&l.popover?.id===t)?Promise.reject(new c("UNSUPPORTED","This host does not support popovers.")):b({...I,type:"popover-close",id:E(p),payload:o?{id:t,reason:o}:{id:t}}),Wt=(t,o)=>l?.features?.popovers!==!0&&!(l?.surface==="popover"&&l.popover?.id===t)?Promise.reject(new c("UNSUPPORTED","This host does not support popovers.")):b({...I,type:"popover-anchor",id:E(p),payload:{id:t,active:o}});return r.addEventListener("keydown",$t,!0),r.addEventListener("pointerover",he),r.addEventListener("pointermove",he),r.addEventListener("pointerout",Vt),r.addEventListener("focus",Ft),r.addEventListener("blur",Bt),{onAction:t=>(ae=t,()=>{ae===t&&(ae=null)}),listProjects:async()=>{let t=await Ke({kind:"projects"});if(t.kind!=="projects")throw new c("HOST_REJECTED","Expected projects.");return t},listWorktrees:async t=>{let o=await Ke({kind:"worktrees",projectId:t});if(o.kind!=="worktrees")throw new c("HOST_REJECTED","Expected worktrees.");return o},listSessions:async t=>{let o=await Ke({kind:"sessions",projectId:t});if(o.kind!=="sessions")throw new c("HOST_REJECTED","Expected sessions.");return o},onProjects:t=>We({kind:"projects"},o=>{o.kind==="projects"&&t(o)}),onWorktrees:(t,o)=>We({kind:"worktrees",projectId:t},a=>{a.kind==="worktrees"&&o(a)}),onSessions:(t,o)=>We({kind:"sessions",projectId:t},a=>{a.kind==="sessions"&&o(a)}),onRunningShells:(t,o)=>Wo(t,o),readShellOutput:async(t,o)=>{H(t,128);let a=o?.cursor;if(a!==void 0&&(!Number.isInteger(a)||a<0))throw new c("HOST_REJECTED","Shell output cursor must be a non-negative integer.");let i=o?.tailBytes;if(i!==void 0&&(!Number.isInteger(i)||i<1||i>65536))throw new c("HOST_REJECTED",`Shell output tailBytes must be an integer between 1 and ${65536}.`);let f=await k({...I,type:"shell-output",id:E(p),payload:{shellId:t,cursor:a,tailBytes:i}});if(!f||typeof f.output!="string"||!Number.isFinite(f.cursor))throw new c("HOST_REJECTED","Host did not return shell output.");return f},stopShell:async t=>{if(H(t,128),(await k({...I,type:"shell-stop",id:E(p),payload:{shellId:t}}))?.stopped!==!0)throw new c("HOST_REJECTED","Host did not stop the shell.");return{stopped:!0}},openSession:async t=>{H(t),await b({...I,type:"open-session",id:E(p),payload:{sessionId:t}})},storage:{get:async(t,o)=>{let a=ve(o),i={op:"get",key:t};a&&(i.scope=a);let S=await me(i);return S.op==="get"&&S.found?S.value:void 0},set:async(t,o,a)=>{let i=ve(a),S={op:"set",key:t,value:o};i&&(S.scope=i),await me(S)},delete:async(t,o)=>{let a=ve(o),i={op:"delete",key:t};a&&(i.scope=a),await me(i)},keys:async t=>{let o=ve(t),a={op:"keys"};o&&(a.scope=o);let i=await me(a);if(i.op!=="keys")throw new c("HOST_REJECTED","Expected storage keys.");return i.keys}},onReady:t=>(d.add(t),l&&t(l),()=>{d.delete(t)}),onDirectory:t=>(A.add(t),l&&t(l.directory),()=>{A.delete(t)}),onSession:t=>(L.add(t),l&&t(l.session),()=>{L.delete(t)}),onSessionLifecycle:t=>(M.add(t),X&&t(X),()=>{M.delete(t)}),onConnection:t=>(B.add(t),l&&t(l.connection),()=>{B.delete(t)}),onSettings:t=>(K.add(t),l&&t(l.settings),()=>{K.delete(t)}),onItem:t=>(se.add(t),l&&t(l.item),()=>{se.delete(t)}),onBlock:t=>(ue.add(t),l?.block&&t(l.block),()=>{ue.delete(t)}),onServiceEvent:t=>(Te.add(t),()=>{Te.delete(t)}),onStatusControl:t=>(Se.add(t),()=>{Se.delete(t)}),onPopoverClosed:t=>(fe.add(t),()=>{fe.delete(t)}),setStatusControls:t=>l?.features?.statusControls!==!0?Promise.reject(new c("UNSUPPORTED","This host does not support status controls.")):Zt(t)?b({...I,type:"status-controls",id:E(p),payload:{controls:t}}):Promise.reject(new c("HOST_REJECTED","Status controls must have unique bounded ids and valid selected options.")),openPopover:t=>l?.features?.popovers!==!0?Promise.reject(new c("UNSUPPORTED","This host does not support popovers.")):Ye(t)?b({...I,type:"popover-open",id:E(p),payload:t}):Promise.reject(new c("HOST_REJECTED","Popover requests need bounded geometry and JSON data.")),closePopover:Kt,setPopoverAnchorActive:Wt,onResolve:t=>(ie=t,()=>{ie===t&&(ie=null)}),toast:t=>{let o=t.message.trim();return!o||o.length>xe?Promise.reject(new c("HOST_REJECTED",`Toast message must contain 1 to ${xe} characters.`)):t.copy&&t.copy!==!0&&(!t.copy.text.length||t.copy.text.length>ge)?Promise.reject(new c("HOST_REJECTED",`Toast copy text must contain 1 to ${ge} characters.`)):b({channel:_,v:1,type:"toast",id:E(p),payload:{...t,message:o}})},openUrl:t=>b({channel:_,v:1,type:"open-url",id:E(p),payload:{url:t}}),...co(b,()=>E(p),t=>Promise.reject(new c("HOST_REJECTED",t))),answerBlock:t=>b({channel:_,v:1,type:"block-answer",id:E(p),payload:{text:t.trim().slice(0,et)}}),openSurface:t=>b({channel:_,v:1,type:"open-surface",id:E(p),payload:{surfaceId:t}}),writeClipboard:t=>b({channel:_,v:1,type:"clipboard-write",id:E(p),payload:{text:t}}),compose:t=>b({channel:_,v:1,type:"compose",id:E(p),payload:t}),attach:t=>b({channel:_,v:1,type:"attach",id:E(p),payload:te(t)}),startSession:async t=>{t.projectId!==void 0&&H(t.projectId);let o=t.worktree;o&&o!==!0&&(o.kind==="existing"?H(o.directory):(o.name!==void 0&&H(o.name,200),o.baseBranch!==void 0&&H(o.baseBranch,200)));let a=await k({channel:_,v:1,type:"start-session",id:E(p),payload:it(t)},e.requestTimeoutMs??18e4);if(!tt(a))throw new c("HOST_REJECTED","Host did not return a session.");return a},prompt:t=>k({channel:_,v:1,type:"prompt",id:E(p),payload:at(t)}).then(o=>{if(!ot(o))throw new c("HOST_REJECTED","Host did not return a prompt result.");return o}),sessionLink:t=>b({channel:_,v:1,type:"session-link",id:E(p),payload:te(t)}),close:()=>b({channel:_,v:1,type:"close",id:E(p)}),oauthStart:()=>b({channel:_,v:1,type:"oauth-start",id:E(p)}),oauthDisconnect:()=>b({channel:_,v:1,type:"oauth-disconnect",id:E(p)}),request:t=>(Ce(t.path)?k({channel:_,v:1,type:"request",id:E(p),payload:t}):Uo()).then(o=>{if(!ye(o))throw new c("HOST_REJECTED","Host request result was empty.");return o}),serviceRequest:t=>(Ce(t.path)?k({channel:_,v:1,type:"service-request",id:E(p),payload:t}):Uo()).then(o=>{if(!ye(o))throw new c("HOST_REJECTED","Host service request result was empty.");return o}),serviceStatus:()=>k({channel:_,v:1,type:"service-status",id:E(p)}).then(t=>{if(!lt(t))throw new c("HOST_REJECTED","Host did not return service status.");return t}),readFile:t=>(oe(t)?k({channel:_,v:1,type:"file-read",id:E(p),payload:{path:t}}):Ne()).then(o=>{if(!pt(o))throw new c("HOST_REJECTED","Host did not return file content.");return o}),writeFile:(t,o)=>oe(t)?o.length>ke?Promise.reject(new c("FILE_TOO_LARGE",`Content is over ${ke} characters.`)):k({channel:_,v:1,type:"file-write",id:E(p),payload:{path:t,content:o}}).then(a=>{if(!Et(a))throw new c("HOST_REJECTED","Host did not confirm the write.");return a}):Ne(),listDir:t=>(oe(t)?k({channel:_,v:1,type:"file-list",id:E(p),payload:{path:t}}):Ne()).then(o=>{if(!_t(o))throw new c("HOST_REJECTED","Host did not return directory entries.");return o}),stat:t=>(oe(t)?k({channel:_,v:1,type:"file-stat",id:E(p),payload:{path:t}}):Ne()).then(o=>{if(!ut(o))throw new c("HOST_REJECTED","Host did not return file status.");return o}),generate:t=>{let o=t.prompt.trim(),a=t.system?.trim();if(o.length===0||o.length>Me)return Promise.reject(new c("HOST_REJECTED",`Prompt must be 1 to ${Me} characters.`));if(a!==void 0&&(a.length===0||a.length>Ue))return Promise.reject(new c("HOST_REJECTED",`System prompt must be 1 to ${Ue} characters.`));let i=t.maxOutputTokens===void 0?void 0:Math.min(nt,Math.max(1,Math.floor(t.maxOutputTokens)));if(i!==void 0&&!Number.isFinite(i))return Promise.reject(new c("HOST_REJECTED","maxOutputTokens must be a number."));let S={prompt:o};return a!==void 0&&(S.system=a),i!==void 0&&(S.maxOutputTokens=i),k({channel:_,v:1,type:"generate",id:E(p),payload:S},e.requestTimeoutMs??st).then(f=>{if(!Tt(f))throw new c("HOST_REJECTED","Host did not return generated text.");return f})},onLateGenerateResult:t=>{q.add(t);for(let o of $e.splice(0))O([t],o);return Gt(),()=>{q.delete(t)}},openMicrophone:Ko,setBadge:t=>b({channel:_,v:1,type:"badge",id:E(p),payload:{count:ct(t)}}),setHeight:t=>b({channel:_,v:1,type:"resize",id:E(p),payload:{height:dt(t)}}),onFileOpen:t=>(Ae.add(t),Ve||(Ve=!0,r.addEventListener("keydown",Xt,!0)),de&&t(de),()=>{Ae.delete(t)}),onFileSnapshot:t=>(ce=t,()=>{ce===t&&(ce=null)}),onFileSaved:t=>(Oe.add(t),()=>{Oe.delete(t)}),reportFileChange:t=>Fe({...I,type:"file-change",payload:{dirty:t.dirty,edited:t.edited}}),requestFileSave:Ht,reportFileUnsupported:()=>Fe({...I,type:"file-unsupported"}),dispose:()=>{for(let t of Y.keys())C({...I,type:"workspace-unsubscribe",id:E(p),payload:{subscriptionId:t}});Y.clear();for(let t of Q.keys())C({...I,type:"shells-unsubscribe",id:E(p),payload:{subscriptionId:t}});Q.clear(),P&&(Be(),P.release(),P=null),D=!0,ie=null,ae=null,ce=null,Ae.clear(),Oe.clear(),Ve&&r.removeEventListener("keydown",Xt,!0),r.removeEventListener("message",Dt),r.removeEventListener("keydown",$t,!0),r.removeEventListener("pointerover",he),r.removeEventListener("pointermove",he),r.removeEventListener("pointerout",Vt),r.removeEventListener("focus",Ft),r.removeEventListener("blur",Bt);for(let t of J.values())clearTimeout(t.timer),t.reject(new c("HOST_UNAVAILABLE","Host client was disposed."));J.clear(),d.clear(),A.clear(),L.clear(),M.clear(),B.clear(),K.clear(),se.clear(),ue.clear(),Te.clear(),Se.clear(),fe.clear(),q.clear(),$e.length=0}}};var Po=["browser.open","browser.snapshot","browser.click","browser.type","browser.select","browser.scroll","browser.back","browser.forward","browser.inspect","browser.capture","browser.resize","browser.close"];var tn=new Set(Po);var sr=10*6e4;var ir=10*6e4;var ar=10*6e4;var cr=10*6e4;var wo=["none","agent","user"];var rn=new Set(wo);var dr=[["--oc-bg","background"],["--oc-elevated","elevated"],["--oc-fg","foreground"],["--oc-muted","muted"],["--oc-subtle","subtle"],["--oc-border","border"],["--oc-hover","hover"],["--oc-selection","selection"],["--oc-focus","focus"],["--oc-primary","primary"],["--oc-muted-surface","mutedSurface"],["--oc-elevated-fg","elevatedForeground"],["--oc-active","active"],["--oc-selection-fg","selectionForeground"],["--oc-primary-fg","primaryForeground"],["--oc-primary-text","primaryText"],["--oc-success-text","successText"],["--oc-warning-text","warningText"],["--oc-error-text","errorText"],["--oc-info-text","infoText"],["--oc-success","success"],["--oc-warning","warning"],["--oc-error","error"],["--oc-info","info"],["--oc-font","font"],["--oc-mono","mono"],["--oc-radius","radius"],["--surface-background","background"],["--surface-elevated","elevated"],["--surface-foreground","foreground"],["--surface-muted-foreground","muted"],["--surface-subtle","subtle"],["--interactive-border","border"],["--interactive-hover","hover"],["--interactive-selection","selection"],["--interactive-focus-ring","focus"],["--primary","primary"],["--surface-muted","mutedSurface"],["--surface-elevated-foreground","elevatedForeground"],["--interactive-active","active"],["--interactive-selection-foreground","selectionForeground"],["--primary-foreground","primaryForeground"],["--primary-text","primaryText"],["--success-text","successText"],["--warning-text","warningText"],["--error-text","errorText"],["--info-text","infoText"],["--status-success","success"],["--status-warning","warning"],["--status-error","error"],["--status-info","info"],["--font-sans","font"],["--font-mono","mono"],["--radius","radius"]],lr=[["--oc-syntax-keyword","--syntax-keyword","syntaxKeyword"],["--oc-syntax-string","--syntax-string","syntaxString"],["--oc-syntax-number","--syntax-number","syntaxNumber"],["--oc-syntax-function","--syntax-function","syntaxFunction"],["--oc-syntax-type","--syntax-type","syntaxType"],["--oc-syntax-comment","--syntax-comment","syntaxComment"],["--oc-syntax-variable","--syntax-variable","syntaxVariable"],["--oc-syntax-operator","--syntax-operator","syntaxOperator"]],Go=(e,r)=>{r.style.colorScheme=e.mode;for(let[s,T]of dr)r.style.setProperty(s,e.tokens[T]);for(let[s,T,d]of lr){let A=e.tokens[d]??"";r.style.setProperty(s,A),r.style.setProperty(T,A)}r.style.setProperty("font-family",e.tokens.font),r.style.setProperty("font-size",e.tokens.fontSize??"0.875rem"),r.style.setProperty("line-height","1.45"),r.style.setProperty("color",e.tokens.foreground)},mt=(e,r)=>{Go(e.theme,r),r.dataset&&(r.dataset.ocSurface=e.surface,r.dataset.ocTheme=e.theme.mode)};var pr={"surface-background":"bg","surface-elevated":"elevated","surface-elevated-foreground":"elevated-fg","surface-foreground":"fg","surface-muted-foreground":"muted","surface-muted":"muted-surface","surface-subtle":"subtle","interactive-border":"border","interactive-hover":"hover","interactive-active":"active","interactive-selection":"selection","interactive-selection-foreground":"selection-fg","interactive-focus-ring":"focus",primary:"primary","primary-foreground":"primary-fg","primary-text":"primary-text","success-text":"success-text","warning-text":"warning-text","error-text":"error-text","info-text":"info-text","status-success":"success","status-warning":"warning","status-error":"error","status-info":"info","font-sans":"font","font-mono":"mono",radius:"radius"},h=(e,r)=>`var(--${e}, var(--oc-${pr[e]}, ${r}))`,V=h("surface-background","transparent"),Pe=h("surface-elevated","transparent"),re=h("surface-elevated-foreground","inherit"),w=h("surface-foreground","inherit"),x=h("surface-muted-foreground","gray"),Er=h("surface-muted","transparent"),j=h("interactive-border","currentColor"),y=h("interactive-hover","transparent"),z=h("interactive-active","transparent"),It=h("interactive-selection","transparent"),xt=h("interactive-selection-foreground","inherit"),$=h("primary","currentColor"),gt=h("primary-text","inherit"),bt=h("error-text","inherit"),_r=h("font-sans","inherit"),kt=h("font-mono","monospace"),$o=h("radius","9px"),Mt=`calc(${$o} - 2px)`,Do=`calc(${$o} - 4px)`,g=(e,r,s="transparent")=>`color-mix(in srgb, ${e} ${r}%, ${s})`,Ho=`background-image: linear-gradient(${y}, ${y});`,Ut=(e,r="0.5px")=>`box-shadow: inset 0 0 0 ${r} ${e}, var(--oc-sdk-field-lift);`,Ct="border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift);",Xo="box-shadow: var(--oc-sdk-lit);",yt=`inset 0 0.5px 0 0 ${g(w,8)}, 0 1px 2px 0 rgb(0 0 0 / 0.4)`,ur=`
:root {
  --oc-sdk-edge: ${g(w,16)};
  --oc-sdk-field-bg: ${Pe};
  --oc-sdk-raised-bg: ${V};
  --oc-sdk-field-lift: inset 0 1px 2px 0 rgb(0 0 0 / 0.04);
  --oc-sdk-raised-lift: 0 1px 1.5px 0 rgb(0 0 0 / 0.08);
  --oc-sdk-lit: inset 0 1px 0 0 rgb(255 255 255 / 0.2), 0 1px 1.5px 0 rgb(0 0 0 / 0.1);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.14);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 1px 2px -0.5px rgb(0 0 0 / 0.06), 0 4px 8px -2px rgb(0 0 0 / 0.08), 0 12px 20px -4px rgb(0 0 0 / 0.06);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${g(w,14)};
  --oc-sdk-field-bg: ${g(V,50,Pe)};
  --oc-sdk-raised-bg: ${Pe};
  --oc-sdk-field-lift: ${yt};
  --oc-sdk-raised-lift: ${yt};
  --oc-sdk-lit: ${yt};
  --oc-sdk-float-edge: rgb(0 0 0 / 0.55);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.04), inset 0 0 0 0.5px rgb(255 255 255 / 0.08), 0 8px 16px 0 rgb(0 0 0 / 0.25), 0 4px 8px 0 rgb(0 0 0 / 0.25);
}`,Le=e=>{let r=h(`status-${e}`,"currentColor");return`
.oc-sdk[data-tone="${e}"], .oc-sdk [data-tone="${e}"] { --oc-sdk-tone: ${r}; --oc-sdk-tone-text: ${h(`${e}-text`,"inherit")}; }`},n=e=>`calc(${e}rem / 14)`,Tr=`
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { display: inline-flex; align-items: center; justify-content: center; gap: ${n(8)}; height: ${n(32)}; padding: 0 ${n(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${n(6)}; height: ${n(28)}; padding: 0 ${n(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${n(4)}; height: ${n(24)}; padding: 0 ${n(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn > .oc-sdk-spinner-ring { width: ${n(14)}; height: ${n(14)}; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${n(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${n(32)}; padding: 0 ${n(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${n(8)} ${n(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-left: ${n(34)}; padding-right: ${n(34)}; }
.oc-sdk-search-icon { position: absolute; left: ${n(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; right: ${n(6)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${n(24)}; height: ${n(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${n(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${n(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${n(28)}; padding: 0 ${n(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: left; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; gap: ${n(2)}; min-width: ${n(160)}; max-width: calc(100vw - ${n(16)}); max-height: min(${n(320)}, calc(100vh - ${n(16)})); overflow: auto; padding: ${n(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${n(2)} ${n(2)} ${n(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${n(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${n(8)}; width: 100%; padding: ${n(6)} ${n(8)}; font-size: 0.8125rem; text-align: left; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${n(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${n(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${n(8)}; width: 100%; text-align: left; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${n(14)}; height: ${n(14)}; margin-top: ${n(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${n(36)}; height: ${n(20)}; --oc-sdk-thumb-travel: ${n(16)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${n(2)}; left: ${n(2)}; width: ${n(16)}; height: ${n(16)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { display: inline-flex; gap: ${n(2)}; padding: ${n(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${n(6)}; height: ${n(28)}; padding: 0 ${n(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${n(1)} ${n(6)}; font-size: ${n(11)}; font-weight: 500; line-height: ${n(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${n(8)}; width: 100%; padding: ${n(6)} ${n(8)}; text-align: left; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${n(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${n(16)} ${n(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${n(4)}; padding: ${n(40)} ${n(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${n(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${n(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${n(16)}; height: ${n(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${n(12)}; height: ${n(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${n(12)}; padding: ${n(8)} ${n(12)}; border: 1px solid transparent; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${n(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${n(8)}; width: 100%; margin: ${n(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { margin: ${n(4)} 0; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${n(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${n(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${n(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${n(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${n(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${n(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${n(36)}; height: ${n(36)}; right: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${n(44)}; }
  .oc-sdk-check { min-height: ${n(36)}; padding: ${n(8)} 0; }
}
`,Vo=`${ur}
.oc-sdk { color: ${w}; font-family: ${_r}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { ${Ho} }
.oc-sdk-mono { font-family: ${kt}; }
.oc-sdk-muted { color: ${x}; }
${Le("success")}${Le("warning")}${Le("error")}${Le("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${$}; --oc-sdk-tone-text: ${gt}; }

.oc-sdk-btn { border-radius: ${Mt}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${Do}; }
.oc-sdk-btn[data-variant="default"] { color: ${gt}; background: ${g($,10,V)}; border-color: ${g($,12)}; ${Xo} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${g($,16,V)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${g($,22,V)}; box-shadow: none; }
.oc-sdk-btn[data-variant="secondary"] { background: ${Er}; color: var(--oc-fg); }
.oc-sdk-btn[data-variant="secondary"]:hover { background-image: linear-gradient(${y}, ${y}); }
.oc-sdk-btn[data-variant="secondary"]:active { background-image: linear-gradient(${z}, ${z}); }
.oc-sdk-btn[data-variant="outline"] { background: var(--oc-sdk-raised-bg); color: ${re}; ${Ct} }
.oc-sdk-btn[data-variant="outline"]:hover { background-image: linear-gradient(${y}, ${y}); }
.oc-sdk-btn[data-variant="outline"]:active { background-image: linear-gradient(${z}, ${z}); box-shadow: none; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; }
.oc-sdk-btn[data-variant="ghost"]:hover { background: ${y}; }
.oc-sdk-btn[data-variant="ghost"]:active { background: ${z}; }
.oc-sdk-btn[data-variant="destructive"] { --oc-sdk-tone: ${h("status-error","red")}; color: ${bt}; background: ${g("var(--oc-sdk-tone)",7,V)}; border-color: ${g("var(--oc-sdk-tone)",12)}; ${Xo} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: ${g("var(--oc-sdk-tone)",9,V)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: ${g("var(--oc-sdk-tone)",11,V)}; box-shadow: none; }

.oc-sdk-field-note { color: ${x}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${bt}; }
.oc-sdk-input { border-radius: ${Mt}; background: var(--oc-sdk-field-bg); color: ${re}; ${Ut("var(--oc-sdk-edge)")} transition: background 150ms ease-out; }
.oc-sdk-input::placeholder { color: ${x}; }
.oc-sdk-input:hover:not(:focus) { background-image: linear-gradient(${y}, ${y}); }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${Ut(g(w,26),"1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${Ut(h("status-error","red"),"1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${kt}; }

.oc-sdk-search-icon { color: ${x}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${$}; }
.oc-sdk-search-clear { border-radius: ${Do}; color: ${x}; }
.oc-sdk-search-clear:hover { background: ${y}; color: ${w}; }

.oc-sdk-trigger { border-radius: ${Mt}; background: var(--oc-sdk-raised-bg); color: ${re}; ${Ct} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background-image: linear-gradient(${y}, ${y}); }
.oc-sdk-trigger[aria-expanded="true"] { background-image: linear-gradient(${z}, ${z}); }
.oc-sdk-trigger-value[data-empty="true"] { color: ${x}; }
.oc-sdk-trigger-chevron { color: ${x}; }
/* The app's floating level: the glass edge (a hairline ring and a lit top line, dark outside and light inside in dark themes) over soft shadows. The outer ring is the border, over the page like the app's. */
.oc-sdk-popup { --surface-foreground: ${re}; border-color: var(--oc-sdk-float-edge); border-radius: 12px; background: ${Pe}; background-clip: padding-box; color: ${re}; box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: 8px; }
.oc-sdk-option[data-active="true"] { background: ${y}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${It}; color: ${xt}; }
.oc-sdk-option-check { color: ${w}; }
.oc-sdk-option[data-destructive="true"] { color: ${bt}; }
.oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${g(h("status-error","red"),10)}; }
.oc-sdk-option-hint { color: ${x}; }
.oc-sdk-popup-empty { color: ${x}; }

/* Checked stays neutral: the mark carries the state, and the primary colour stays with primary actions. */
.oc-sdk-check-box { border-color: ${j}; border-radius: 4px; color: ${w}; transition: border-color 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { border-color: ${g(w,60,j)}; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${j}; transition: background 150ms ease-out; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${V}; transition: transform 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${$}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
.oc-sdk-check:focus-visible { box-shadow: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { ${Ho} }
.oc-sdk-check-desc { color: ${x}; }

.oc-sdk-tabs { border-radius: 10px; }
.oc-sdk-tabs[data-track="true"] { background: ${g(w,4)}; box-shadow: inset 0 1px 2px 0 rgb(0 0 0 / 0.16); }
.oc-sdk-tab { border-radius: 8px; color: ${x}; transition: color 150ms ease-out, background 150ms ease-out; }
.oc-sdk-tab:hover { color: ${w}; }
.oc-sdk-tab[aria-selected="true"] { color: ${xt}; background: ${It}; border-color: ${j}; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${re}; background: var(--oc-sdk-raised-bg); ${Ct} }
.oc-sdk-tab-count { color: ${x}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${g(w,6)}; color: ${x}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${g("var(--oc-sdk-tone)",15)}; }

.oc-sdk-row { border-radius: 6px; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${y}; }
.oc-sdk-row[aria-selected="true"] { background: ${It}; color: ${xt}; }
.oc-sdk-row-lead { font-family: ${kt}; color: ${x}; }
.oc-sdk-row-sub { color: ${x}; }
.oc-sdk-row-meta { color: ${x}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${x}; }

.oc-sdk-empty-body { color: ${x}; }

.oc-sdk-spinner { color: ${x}; }
.oc-sdk-spinner-ring { border-color: ${j}; border-top-color: ${$}; border-radius: 9999px; }

/* Set apart by its tint alone, like the app's banners. */
.oc-sdk-banner { border-color: transparent; border-radius: 8px; background: ${g("var(--oc-sdk-tone)",10)}; }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-body { color: ${x}; }

.oc-sdk-separator { color: ${x}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${g(j,40)}; }

.oc-sdk-progress-label { color: ${x}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${g(w,6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${$}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${h("status-success","currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${h("success-text","inherit")}; }

.oc-sdk-text a { color: ${gt}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: 8px; border: 1px solid ${g(j,60)}; }
`,U=`
${je}
${Tr}
${Vo}`;var vt=ht(),m={plan:document.getElementById("plan"),fill:document.getElementById("fill"),leftLabel:document.getElementById("left-label"),leftValue:document.getElementById("left-value"),reset:document.getElementById("reset"),payg:document.getElementById("payg"),model:document.getElementById("model"),modelHint:document.getElementById("model-hint"),apply:document.getElementById("apply"),refresh:document.getElementById("refresh"),error:document.getElementById("error")};function Xe(e){m.refresh.disabled=e,m.apply.disabled=e}var W=0;function Lt(e){m.error.hidden=!e,e&&(m.error.textContent=e)}function Rr(e){return e?e>=1024*1024?`${Math.round(e/(1024*1024))}M ctx`:`${Math.round(e/1024)}K ctx`:""}function Fo(e){if(m.plan.textContent=e.plan??"",e.usagePercent!==void 0){let d=e.usagePercent;if(m.fill.style.width=`${Math.min(100,Math.max(0,d))}%`,m.fill.classList.toggle("warn",d>=70&&d<100),m.fill.classList.toggle("over",d>=100),e.initialBudget!==void 0){let A=e.initialBudget*(100-d)/100;m.leftLabel.textContent="allowance left",m.leftValue.textContent=A>=0?`${A.toFixed(1)} of ${e.initialBudget}`:`${e.initialBudget} (spent)`}else m.leftLabel.textContent="allowance used",m.leftValue.textContent=`${d.toFixed(1)}%`}else m.fill.style.width="0%",m.leftLabel.textContent="allowance",m.leftValue.textContent="not reported";m.reset.textContent=e.resetAt?new Date(e.resetAt).toLocaleString(void 0,{dateStyle:"medium",timeStyle:"short"}):"\u2014";let r=e.budgetPaygEnabled??e.paygEnabled;m.payg.textContent=r===void 0?"\u2014":r?"on":"off";let s=m.model;s.textContent="";let T=new Option(e.pinned?"Account default (unpinned)":"Account default (current)","");s.add(T);for(let d of e.models){let A=new Option([d.name,Rr(d.context)].filter(Boolean).join(" \xB7 "),d.alias);s.add(A)}s.value=e.pinned?e.active:"",m.modelHint.textContent=e.layer?`Writes the ${e.layer} layer of your Vibe config.`:"Writes your Vibe config (same as picking a model in Vibe itself).",m.apply.hidden=s.value===(e.pinned?e.active:""),s.onchange=()=>{m.apply.hidden=s.value===(e.pinned?e.active:"")},Lt(e.error)}async function Bo(){let e=++W;Xe(!0);try{let{status:r,body:s}=await vt.serviceRequest({method:"GET",path:"/state"});if(r!==200)throw new Error(`service answered ${r}`);if(e!==W)return;Fo(JSON.parse(s))}catch(r){if(e!==W)return;Lt(r instanceof c?r.message:String(r))}finally{e===W&&Xe(!1)}}m.refresh.onclick=()=>void Bo();m.apply.onclick=async()=>{let e=++W,r=m.model.value;Xe(!0);try{let{status:s,body:T}=await vt.serviceRequest({method:"POST",path:"/model",body:JSON.stringify({alias:r})}),d=JSON.parse(T);if(!d.ok)throw new Error(d.error?.message??"writing the model failed");if(e!==W)return;Fo(d.state)}catch(s){if(e!==W)return;Lt(s instanceof c?s.message:String(s))}finally{e===W&&Xe(!1)}};vt.onReady(e=>{mt(e,document.documentElement),Bo()});})();
