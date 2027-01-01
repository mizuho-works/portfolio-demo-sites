'use strict';
const $ = id => document.getElementById(id);
const KEY = 'investment-prompt-helper-v1';
const PROGRESS_KEY = 'investment-prompt-progress-v1';
let mode = 'voice';
let current = 0, values = {}, copied = [], remember = false;
let settings = {size:28,theme:'light'};
try {const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.remember===true){values=s.values&&typeof s.values==='object'?s.values:{};current=Number.isInteger(s.current)&&s.current>=0&&s.current<14?s.current:0;copied=Array.isArray(s.copied)?s.copied:[];settings={...settings,...s.settings};remember=true;}} catch {}
try {const p=JSON.parse(localStorage.getItem(PROGRESS_KEY));if(p){if(Number.isInteger(p.current)&&p.current>=0&&p.current<14)current=p.current;if(Array.isArray(p.copied))copied=[...new Set(p.copied.filter(i=>Number.isInteger(i)&&i>=0&&i<14))];if(['voice','text'].includes(p.mode))mode=p.mode;}} catch {}
const policyFields = [
 ['capital','運用予定の資金','万円','例：500'],['years','投資する期間','年','例：5'],
 ['purpose','運用の目的','','', 'purpose'],['return','目標の年率リターン','％','例：5'],
 ['monthly','毎月の追加投資額','万円','例：3'],['loss','許容できる損失','','例：50万円、または10％','text'],
 ['holdings','いま保有している銘柄','','例：なし、または会社名','text']
];
const moneyFields = [ ['funds','運用資金','米ドル','例：10000'],['limit','この銘柄に使える上限','米ドル','例：1000'],['risk','1回の損失の上限','米ドル','例：100'],['buy','購入を検討する価格（1株）','米ドル','例：100'],['stop','損切りを検討する価格（1株）','米ドル','例：90'] ];
function save(){try{localStorage.setItem(PROGRESS_KEY,JSON.stringify({current,copied,mode}));if(remember)localStorage.setItem(KEY,JSON.stringify({remember,current,values,copied,settings}));else localStorage.removeItem(KEY);}catch{$('storage-status').textContent='端末への保存が使えません。今の手順と入力は、この画面を開いている間だけ保持します。';}}
function applySettings(){if(![28,34,40].includes(settings.size))settings.size=28;if(!['light','dark','yellow'].includes(settings.theme))settings.theme='light';document.documentElement.style.fontSize=settings.size+'px';document.body.dataset.theme=settings.theme;document.querySelectorAll('[data-size]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.size)===settings.size)));document.querySelectorAll('[data-theme]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.theme===settings.theme)));}
function field([key,label,unit,placeholder,type='number']){const box=document.createElement('div');box.className='field';const lab=document.createElement('label');lab.htmlFor=key;lab.textContent=label;box.append(lab);let input;if(type==='purpose'){input=document.createElement('select');for(const [val,text] of [['','未定・AIに相談'],['資産成長','資産を増やす'],['増配','配当が増えることを重視'],['配当収入','配当収入を得る'],['その他','その他（AIとの会話で相談）']]){const o=document.createElement('option');o.value=val;o.textContent=text;input.append(o);}}else{input=document.createElement('input');input.type='text';if(type==='number'){input.inputMode='decimal';input.dataset.numeric='true';}input.placeholder=placeholder;input.autocomplete='off';}input.id=key;input.name=key;input.value=typeof values[key]==='string'?values[key]:'';input.addEventListener('input',()=>{values[key]=input.value;$('status').textContent='';$('manual').hidden=true;copied=copied.filter(i=>i!==current);updateMenu();updatePreview();save();});const row=document.createElement('div');row.className='unit-input';row.append(input);if(unit){const u=document.createElement('span');u.className='unit';u.id=key+'-unit';u.textContent=unit;input.setAttribute('aria-describedby',u.id);row.append(u);}box.append(row);return box;}
function value(key,unit=''){return values[key]?.trim()?values[key].trim()+unit:'未定・AIに相談';}
function build(index=current){let t=PROMPTS[index].body;const company=value('company');t=t.replaceAll('【企業名・ティッカー】',company).replace('企業名・ティッカー：【入力】','企業名・ティッカー：'+company);
 if(index===1){const replacements=[['【○○万円】','capital','万円'],['【○年】','years','年'],['【資産成長／増配／配当収入／その他】','purpose',''],['【○%】','return','%'],['【○万円】','monthly','万円'],['【○万円または○%】','loss',''],['【あれば入力】','holdings','']];for(const [p,k,u] of replacements)t=t.replace(p,value(k,u));}
 if(index===9)t=t.replace('【例：今後12か月】',value('period'));
 if(index===11){for(const [k] of moneyFields)t=t.replace('【○ドル】',value(k,'米ドル'));t+='\n端数株の使用：'+(values.fraction||'未定。私に確認してください。');}
 return t;
}
function stepLabel(index=current){return index===0?'共通設定':`手順 ${index} / 13`;}
function copyLabel(index=current){return index===0?'共通設定':`手順${index}`;}
function buildCopy(index=current){return `【${stepLabel(index)}：${PROMPTS[index].title}】\n回答の冒頭に、この手順番号と見出しを付けてください。\n\n`+build(index);}
function updatePreview(){$('preview-text').textContent=buildCopy();}
function updateProgress(){
 const done=copied.includes(current);
 $('current-position').textContent='いまここ：'+stepLabel();
 $('current-name').textContent=PROMPTS[current].title;
 $('step-number').textContent=stepLabel()+(done?' ・ コピー済み':' ・ まだコピーしていません');
 $('menu-label').textContent=`全体の進み具合（${copied.length} / 14 コピー済み）`;
 $('progress-count').textContent=`共通設定＋13手順のうち、${copied.length}個をコピー済み`;
 $('copy-progress').value=copied.length;
 $('copy').textContent=copyLabel()+(done?'をもう一度コピー':'をコピー');
 $('next').textContent=current===0?'手順1へ →':`手順${current+1}へ →`;
 $('prev').textContent=current===1?'← 共通設定へ':`← 手順${current-1}へ`;
 if(current===0)$('prev').textContent='← 前へ';
}

function updateMenu(){$('steps').replaceChildren();PROMPTS.forEach((s,i)=>{const b=document.createElement('button');b.type='button';b.textContent=(i===current?'▶ いまここ　':'')+(i===0?'共通設定':i+'．')+ ' '+s.title+(copied.includes(i)?'（コピー済み）':'（未コピー）');if(i===current)b.setAttribute('aria-current','step');b.onclick=()=>{current=i;$('step-menu').open=false;render(true);};$('steps').append(b);});updateProgress();}
function render(focus=false){const step=PROMPTS[current];$('step-number').textContent=current===0?'はじめに / 全14項目':`手順 ${current} / 13`;$('step-title').textContent=step.title;$('description').textContent=step.note;$('latest').hidden=!step.latest;$('fields').replaceChildren();if(current===1)policyFields.forEach(f=>$('fields').append(field(f)));if(current>=4)$('fields').append(field(['company','調べる会社名・ティッカー','','例：アップル、またはAAPL','text']));if(current===9)$('fields').append(field(['period','分析する期間','','例：今後12か月','text']));if(current===11){moneyFields.forEach(f=>$('fields').append(field(f)));const f=field(['fraction','端数株（1株未満）の購入','','','purpose']);const sel=f.querySelector('select');sel.replaceChildren();for(const [val,text]of[['','未定・AIに相談'],['使用しない','使用しない（整数の株数）'],['使用する','使用する（1株未満も購入）']]){const o=new Option(text,val);sel.add(o);}sel.value=values.fraction||'';$('fields').append(f);}
 $('error').hidden=true;$('status').textContent='';$('manual').hidden=true;$('preview').open=false;$('question').open=false;$('question').hidden=!step.question;$('question-text').textContent=step.question;$('prev').disabled=current===0;$('next').hidden=current===13;$('completion').hidden=current!==13;$('copy').textContent='プロンプトをコピー';updatePreview();updateMenu();save();if(focus){$('current-progress').focus();$('current-progress').scrollIntoView({block:'start'});}}
function normalizedNumber(s){return s.replace(/[０-９．，]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0)).replaceAll(',','').trim();}
function validate(){for(const input of $('fields').querySelectorAll('[data-numeric]')){input.removeAttribute('aria-invalid');const s=normalizedNumber(input.value);if(s!==''&&(!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)||!Number.isFinite(Number(s))||Number(s)<0)){input.setAttribute('aria-invalid','true');$('error').textContent='金額・年数・割合は、0以上の数字で入力してください。分からない場合は空欄にできます。';$('error').hidden=false;input.focus();return false;}if(s!==''){values[input.id]=s;input.value=s;}}
 if(current===11){const n=k=>Number(values[k]);const has=k=>Boolean(values[k]?.trim());if(has('buy')&&has('stop')&&n('stop')>=n('buy'))return moneyError('損切り価格は、購入価格より低くしてください。','stop');if(has('buy')&&n('buy')===0)return moneyError('購入価格は0より大きい数字で入力してください。','buy');if(has('funds')&&has('limit')&&n('limit')>n('funds'))return moneyError('この銘柄の上限は、運用資金以下にしてください。','limit');}
 $('error').hidden=true;updatePreview();save();return true;}
function moneyError(text,id){$('error').textContent=text;$('error').hidden=false;$(id).setAttribute('aria-invalid','true');$(id).focus();return false;}
async function copyText(text,main=false,stepIndex=current){
 try{
  if(!navigator.clipboard?.writeText)throw new Error('clipboard unavailable');
  await navigator.clipboard.writeText(text);
  if(main){if(!copied.includes(stepIndex))copied.push(stepIndex);updateMenu();save();}
  if(current===stepIndex){$('manual').hidden=true;$('status').textContent=(main?copyLabel(stepIndex)+'をコピーしました。':'追加の質問をコピーしました。')+'AIの同じチャットに貼り付けて送信してください。回答を読んだら次の手順へ進みます。';}
 }catch{
  if(current!==stepIndex)return;
  $('manual').hidden=false;$('manual-text').value=text;$('status').textContent='自動コピーできませんでした。下の「文章をすべて選ぶ」を使ってください。';
 }
}
$('form').onsubmit=e=>{e.preventDefault();if(validate())copyText(buildCopy(),true);};$('copy-question').onclick=()=>copyText(PROMPTS[current].question);$('select-text').onclick=()=>{$('manual-text').focus();$('manual-text').select();$('manual-text').setSelectionRange(0,$('manual-text').value.length);};$('prev').onclick=()=>{if(current>0){current--;render(true);}};$('next').onclick=()=>{if(current<13){current++;render(true);}};$('sizes').onclick=e=>{if(e.target.dataset.size){settings.size=Number(e.target.dataset.size);applySettings();save();}};$('themes').onclick=e=>{if(e.target.dataset.theme){settings.theme=e.target.dataset.theme;applySettings();save();}};$('remember').checked=remember;$('remember').onchange=e=>{remember=e.target.checked;save();$('storage-status').textContent=remember?'入力もこの端末に保存します。':'端末に保存した入力を削除しました。手順とコピー履歴の保存は続けます。';};$('clear').onclick=()=>{if(!confirm('入力内容とコピー履歴をすべて消します。よろしいですか？'))return;values={};copied=[];current=0;remember=false;$('remember').checked=false;save();render(true);$('storage-status').textContent='入力内容とコピー履歴を消しました。';};applySettings();render();

function buildVoice(){
 const rules=`これから、私が米国株を自分で分析できるよう、音声会話で案内してください。
私は画面の細かな文字が読みづらいため、画面を見なくても理解できる話し方を希望します。
【音声で進めるルール】
・このメッセージを受け取った直後は、長い分析や全文の読み上げを始めず「準備できました。同じチャットでLiveを開き、さっきの手順で始めて、と話してください」と短く返してください。通常チャットで始めてと言われた場合も同じ手順で進めてください。
・開始後は、下記の共通設定と手順1〜13に沿って、1段階ずつ進めてください。全手順を一度に実行しないでください。
・最初に今日の希望を1つだけ質問してください。「最初から投資方針を考えますか。それとも、調べたい会社がありますか」。会社が決まっている場合は、必要な投資方針を簡単に確認してから企業分析へ進めて構いません。
・入力欄が未定の項目は、既に話した情報を使い、足りない情報だけを1問ずつ声で質問してください。私が答えるまで次の質問をしないでください。分からない・未定と言われた数字は推測で埋めないでください。
・会社名・ティッカー・金額は、聞き間違いを防ぐため復唱して確認してください。円・万円・米ドルを混同しないでください。円から米ドルへの換算が必要な場合は、為替レートと基準日を確認してください。
・説明はまず結論を2〜3文で伝え、重要な数字は一度に3つまで。専門用語は言い換え、ゆっくり区切ってください。長い表やURLを読み上げず、確認用の出典・期間・確認日はチャットに文字で残してください。
・「次へ」は今の手順を短くまとめて次へ、「もっと簡単に」は身近な例で説明、「もう一度」は直前の説明を繰り返す、「今日はここまで」は現在地・確認済みの入力・次にすることを再開用のメモとしてチャットに残す、という意味です。メモが保存・表示できない場合は、できたと主張せず要点を口頭で確認してください。
・各手順の終わりに、分かったこと・懸念点・次に調べることを短く話し、次へ進むか確認してください。
・最新の株価・決算・市場予想を実際に取得・検証できないときは、必ず未確認と説明してください。音声モードで検索や資料確認ができない場合は、通常チャットでの調査や公式資料の確認を提案し、数値を作らないでください。
・元の手順の計算・出典・リスク確認の条件を省略しないでください。売買判断は私が行います。
【共通設定】
`;
 return rules+PROMPTS[0].body+'\n\n'+PROMPTS.slice(1).map((p,i)=>'【手順'+(i+1)+'：'+p.title+'】\n'+build(i+1)).join('\n\n');
}
$('voice-preview-text').textContent=buildVoice();
$('copy-voice').onclick=async()=>{const text=buildVoice();$('voice-preview-text').textContent=text;try{if(!navigator.clipboard?.writeText)throw new Error();await navigator.clipboard.writeText(text);$('voice-manual').hidden=true;$('voice-status').textContent='コピーしました。Geminiアプリに貼り付けて送信し、同じチャットでLiveを開いてください。';}catch{$('voice-manual').hidden=false;$('voice-manual-text').value=text;$('voice-status').textContent='自動コピーできませんでした。下の「音声相談の文章をすべて選ぶ」を使ってください。';}};
$('select-voice').onclick=()=>{$('voice-manual-text').focus();$('voice-manual-text').select();$('voice-manual-text').setSelectionRange(0,$('voice-manual-text').value.length);};
$('modes').onclick=e=>{const nextMode=e.target.dataset.mode;if(!['voice','text'].includes(nextMode))return;mode=nextMode;applyMode();save();};

function applyMode(){
 $('voice-panel').hidden=mode!=='voice';$('text-workflow').hidden=mode!=='text';
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 if(mode==='voice')$('voice-preview-text').textContent=buildVoice();
}
applyMode();
