/* Standalone, offline design prototype. No network, google.script.run, storage, or production imports. */
'use strict';
(() => {
  const $=id=>document.getElementById(id),F=window.DEMO_FIXTURES;
  const records=F.records.map(row=>({...row}));
  const state={revenue:'2027-06',schedule:'2027-06',cases:'',revenueMode:'normal',scheduleMode:'normal',showAll:false,editor:null};
  const colors={'OurPhoto':'#2563eb','直接依頼':'#7963cf','ココナラ':'#159679','法人案件':'#cb8b2b','ふぉとる':'#5995a6','まっちる':'#c1779e','要確認':'#7d8797'};
  const fmt=new Intl.NumberFormat('ja-JP');
  const yen=n=>n===null||n===undefined?'—':`¥${fmt.format(n)}`;
  const h=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  const icon=name=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.classList.add('icon');s.setAttribute('aria-hidden','true');const u=document.createElementNS(s.namespaceURI,'use');u.setAttribute('href','#i-'+name);s.append(u);return s;};
  const svg=(tag,attrs={})=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));return n;};
  const textSVG=(parent,text,x,y,cls,anchor='start')=>{const n=svg('text',{x,y,class:cls,'text-anchor':anchor});n.textContent=text;parent.append(n);return n;};
  function monthShift(month,delta){const [y,m]=month.split('-').map(Number);const d=new Date(Date.UTC(y,m-1+delta,1));return d.toISOString().slice(0,7);}
  function validMonth(month){return /^2027-(0[1-9]|1[0-2])$/.test(month);}
  function moneyState(row){
    if([row.sales,row.fee,row.net].every(v=>v===null))return 'missing';
    return [row.sales,row.fee,row.net].every(v=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=999999999)&&row.fee<=row.sales&&row.net===row.sales-row.fee?'complete':'invalid';
  }
  function aggregate(month,mode='normal'){
    let list=records.filter(r=>r.month===month);
    if(mode==='empty')list=[];
    const eligible=list.filter(r=>!r.excluded&&!r.parent);
    const rows=mode==='unknown'?eligible.map(r=>({...r,sales:null,fee:null,net:null})):eligible;
    const complete=rows.filter(r=>moneyState(r)==='complete'),missing=rows.filter(r=>moneyState(r)==='missing').length,invalid=rows.length-complete.length-missing;
    const amount=key=>rows.length&&!complete.length?null:complete.reduce((sum,r)=>sum+r[key],0);
    const byMedia=[...new Set(rows.map(r=>r.media))].map(media=>{
      const group=rows.filter(r=>r.media===media),valid=group.filter(r=>moneyState(r)==='complete');
      return {media,count:group.length,complete:valid.length,pending:group.length-valid.length,sales:valid.length?valid.reduce((s,r)=>s+r.sales,0):null};
    }).sort((a,b)=>(b.sales??-1)-(a.sales??-1));
    return {sales:amount('sales'),fee:amount('fee'),net:amount('net'),eligible:rows.length,complete:complete.length,missing,invalid,pending:missing+invalid,excluded:list.filter(r=>r.excluded).length,merged:list.filter(r=>r.parent).length,byMedia};
  }
  let toastTimer;
  function toast(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3500);}
  function statusPanel(kind,title,message,retry){const box=h('div',undefined,'state-panel '+kind);box.append(icon(kind==='error'?'info':'calendar'),h('h3',title),h('p',message));if(retry){const b=h('button','サンプルを再表示','button secondary');b.type='button';b.onclick=retry;box.append(b);}return box;}
  function chartHeading(title,note,tag){const head=h('div',undefined,'panel-heading'),left=h('div');left.append(h('h3',title),h('p',note));head.append(left,h('span',tag,'period-tag'));return head;}
  function renderOverview(){
    const target=$('overview-content');target.replaceChildren();target.setAttribute('aria-busy',String(state.revenueMode==='loading'));
    $('revenue-prev').disabled=state.revenue==='2027-01';$('revenue-next').disabled=state.revenue==='2027-12';
    if(state.revenueMode==='error'){
      target.append(statusPanel('error','収益データを取得できませんでした','現在の金額は表示していません。案件一覧・スケジュールは引き続き確認できます。',()=>{$('revenue-state').value=state.revenueMode='normal';renderOverview();}));
      $('revenue-status').textContent='架空のエラー表示です。実際のAPI通信はありません。';return;
    }
    if(state.revenueMode==='loading'){
      const grid=h('div',undefined,'kpi-grid');for(let i=0;i<6;i++){const card=h('div',undefined,'kpi');card.setAttribute('aria-hidden','true');card.append(h('span',undefined,'skeleton skeleton-label'),h('span',undefined,'skeleton skeleton-value'),h('span',undefined,'skeleton skeleton-line'));grid.append(card);}target.append(grid,h('div',undefined,'loading-chart'));$('revenue-status').textContent='収益を読み込み中です（状態プレビュー）。';return;
    }
    const a=aggregate(state.revenue,state.revenueMode),prev=aggregate(monthShift(state.revenue,-1));
    const canCompare=a.eligible>0&&prev.eligible>0&&!a.pending&&!prev.pending&&typeof prev.sales==='number'&&prev.sales>0;
    const mom=canCompare?(a.sales/prev.sales-1)*100:null;
    const grid=h('div',undefined,'kpi-grid');
    const cards=[
      {label:'月間売上',value:yen(a.sales),foot:'撮影月ベース・入力済み分',icon:'trend',featured:true,key:'sales'},
      {label:'手取り',value:yen(a.net),foot:'売上 − 手数料',icon:'wallet',key:'net'},
      {label:'手数料',value:yen(a.fee),foot:'案件ごとの保存済み金額',icon:'receipt',key:'fee'},
      {label:'撮影件数',value:fmt.format(a.eligible),unit:'件',foot:`金額入力済み ${a.complete}件 / 未確定 ${a.pending}件`,icon:'camera',key:'count'},
      {label:'平均撮影単価',value:a.complete?yen(Math.floor(a.sales/a.complete)):'—',foot:a.complete?`金額入力済み ${a.complete}件あたり・円未満切捨て`:'金額を集計できる案件がありません',icon:'grid',key:'average'},
      {label:'前月比（売上）',value:mom===null?'—':`${mom>=0?'+':''}${mom.toFixed(1)}%`,foot:mom!==null?'両月の金額がすべて入力済み':a.pending?'当月に未確定あり・比較保留':prev.pending?'前月に未確定あり・比較保留':'前月0円・データなし等で比較対象外',icon:'trend',key:'mom'}
    ];
    cards.forEach((c,i)=>{const n=h('article',undefined,'kpi'+(c.featured?' featured':'')+(i>2?' compact':''));n.dataset.kpi=c.key;const head=h('div',undefined,'kpi-head');head.append(h('span',c.label),icon(c.icon));const value=h('p',c.value,'kpi-value');if(c.unit)value.append(h('span',c.unit,'unit'));n.append(head,value,h('p',c.foot,'kpi-foot'));grid.append(n);});target.append(grid);
    const note=h('div',undefined,'kpi-note');note.append(icon(a.pending?'info':'check'),h('p',a.pending?`未確定 ${a.pending}件（未入力 ${a.missing}・金額要確認 ${a.invalid}）は金額に含めていません。上の金額は入力済み分の小計です。`:`集計対象 ${a.eligible}件。金額は入力済みの保存値です。`));target.append(note);
    const graphs=h('div',undefined,'graph-grid');graphs.append(renderTrend(a),renderDonut(a));target.append(graphs);
    $('revenue-status').textContent=`架空データ · ${state.revenue} · 集計除外 ${a.excluded}件 / 統合元 ${a.merged}件は集計対象外`;
  }
  function renderTrend(selected){
    const panel=h('article',undefined,'panel chart-panel');panel.append(chartHeading('売上の推移','各月の入力済み金額・予定を含む','直近6か月'));
    const data=Array.from({length:6},(_,i)=>{const month=monthShift(state.revenue,i-5);return {month,a:i===5?selected:aggregate(month)};});
    const max=Math.max(100000,...data.map(r=>r.a.sales??0)),scale=Math.ceil(max/100000)*100000;
    const box=h('div',undefined,'chart-box'),s=svg('svg',{viewBox:'0 0 570 238',class:'trend-svg',role:'img','aria-label':'架空の月別売上推移。単位は万円。詳細は下のデータ表で確認できます。'});
    const title=svg('title');title.textContent='売上推移（入力済み分・予定を含む）';s.append(title);
    for(let i=0;i<5;i++){const y=26+i*42;s.append(svg('line',{x1:43,x2:561,y1:y,y2:y,class:'chart-grid'}));textSVG(s,String((scale*(4-i)/4)/10000),32,y+4,'chart-label','end');}
    textSVG(s,'万円',6,13,'chart-label');
    data.forEach((r,i)=>{const x=62+i*82,value=r.a.sales,barHeight=value===null?0:(value/scale)*168;const label=`${r.month} ${value===null?'未確定':yen(value)}${r.a.pending?'（入力済み分の小計）':''}`;
      if(value===null)textSVG(s,'—',x+23,187,'chart-label','middle');
      else{const rect=svg('rect',{x,y:194-barHeight,width:46,height:Math.max(value?3:0,barHeight),rx:6,fill:i===5?'#2563eb':'#d7e5fc'});const t=svg('title');t.textContent=label;rect.append(t);s.append(rect);if(value>0)textSVG(s,(value/10000).toFixed(1),x+23,184-barHeight,'chart-value','middle');}
      textSVG(s,`${Number(r.month.slice(5))}月`,x+23,220,'chart-label','middle');
    });box.append(s);panel.append(box);
    const legend=h('div',undefined,'chart-legend');for(const [text,cls] of [['選択月','dot-blue'],['過去の月','dot-light']]){const n=h('span');n.append(h('span',undefined,'legend-dot '+cls),h('span',text));legend.append(n);}panel.append(legend);
    const details=h('details',undefined,'chart-disclosure');details.append(h('summary','数値を表で確認'));const table=h('table',undefined,'accessible-table'),head=h('thead'),tr=h('tr');['撮影月','入力済み売上','未確定'].forEach(t=>{const n=h('th',t);n.scope='col';tr.append(n);});head.append(tr);table.append(head);const body=h('tbody');data.forEach(r=>{const tr=h('tr');[r.month,yen(r.a.sales),`${r.a.pending}件`].forEach(t=>tr.append(h('td',t)));body.append(tr);});table.append(body);details.append(table);panel.append(details);return panel;
  }
  function renderDonut(a){
    const panel=h('article',undefined,'panel chart-panel');panel.append(chartHeading('媒体別の売上構成','入力済み分に対する割合','選択月'));
    if(a.sales===null||a.sales===0){panel.append(h('div',a.sales===null?'金額が未確定のため構成比は表示しません。':'構成比を表示する売上がありません。','chart-empty'));return panel;}
    const wrap=h('div',undefined,'donut-wrap'),figure=h('div',undefined,'donut-figure'),s=svg('svg',{viewBox:'0 0 180 180',role:'img','aria-label':'架空の媒体別売上構成。金額と割合は隣の凡例に表示。'});s.append(svg('circle',{cx:90,cy:90,r:70,fill:'none',stroke:'#f0f3f8','stroke-width':17}));
    let offset=0;const circumference=2*Math.PI*70;
    a.byMedia.filter(r=>r.sales>0).forEach(row=>{const arc=row.sales/a.sales*circumference;const circle=svg('circle',{cx:90,cy:90,r:70,fill:'none',stroke:colors[row.media]||'#7d8797','stroke-width':17,'stroke-dasharray':`${Math.max(0,arc-3)} ${circumference-Math.max(0,arc-3)}`,'stroke-dashoffset':-offset,transform:'rotate(-90 90 90)'});const t=svg('title');t.textContent=`${row.media} ${yen(row.sales)}（${(row.sales/a.sales*100).toFixed(1)}%）`;circle.append(t);s.append(circle);offset+=arc;});
    const center=h('div',undefined,'donut-center');center.append(h('small','入力済み売上'),h('strong',yen(a.sales)));figure.append(s,center);const legend=h('div',undefined,'donut-legend');a.byMedia.forEach(row=>{const n=h('div',undefined,'donut-row'),label=h('span'),dot=h('span',undefined,'legend-dot');dot.style.backgroundColor=colors[row.media]||'#7d8797';label.append(dot,h('span',row.media));const value=h('strong',yen(row.sales));if(row.sales!==null)value.append(h('small',`${(row.sales/a.sales*100).toFixed(1)}%`));n.append(label,value);legend.append(n);});wrap.append(figure,legend);panel.append(wrap,h('p','未入力の金額は構成比に含めません。— は未入力・未確定を表します。','chart-bottom'));return panel;
  }
  function renderSchedule(){
    const target=$('schedule-content'),status=$('schedule-status');target.replaceChildren();status.replaceChildren(h('span',undefined,'state-dot'));
    const mode=state.scheduleMode;
    if(mode==='incomplete'||mode==='error'){
      status.textContent=mode==='incomplete'?'Calendar取得不完全 / 時間判定 unavailable':'取得失敗 / 時間判定 unavailable';
      target.append(statusPanel('error','判定不完全・再取得が必要です','途中の予定・重複・空き時間は表示しません。以前の結果も現在の判定として使いません。',()=>{$('schedule-state').value=state.scheduleMode='normal';renderSchedule();}));return;
    }
    status.append(h('span',`架空データ / Calendar取得完了 / 案件照合${mode==='sheet-unavailable'?'不可':'完了'} / 時間判定 ${mode==='partial'?'partial':'complete'}`));
    if(state.schedule!==F.schedule.month){target.append(statusPanel('empty','対象の撮影予定は0件です','予定の対象月を変えても、収益集計や案件一覧の月は変わりません。'));return;}
    const body=h('div',undefined,'schedule-body');
    if(mode==='partial')body.append(h('p','時間判定は不完全です。終日予定があるため、この日の空き時間・重複なしの結論は表示しません。','partial-alert'));
    if(mode==='sheet-unavailable')body.append(h('p','案件シートを照合できません。媒体はCalendarの候補、案件照合は要確認です。時間判定はCalendarの有効な時刻に基づきます。','partial-alert'));
    const heading=h('div',undefined,'day-heading'),badge=h('div',undefined,'date-badge');badge.append(h('strong','12'),h('small','SAT'));const caption=h('div');caption.append(h('h3','2027年6月12日（土）'),h('p','時刻はすべて日本時間（JST）・架空の予定'));heading.append(badge,caption);body.append(heading);
    const list=h('div',undefined,'schedule-items');F.schedule.items.forEach(item=>{const saved=records.find(r=>r.id===item.caseId),matched=mode!=='sheet-unavailable'&&!!saved;const card=h('article',undefined,'shoot-card');const time=h('p',undefined,'shoot-time');time.append(h('span',undefined,'calendar-dot'+(item.color==='8'?' graphite':'')),h('span',`${item.start}–${item.end}`));card.append(time,h('h4',item.title),h('p',item.location,'shoot-location'));const tags=h('div',undefined,'shoot-tags');tags.append(h('span',matched?saved.media:(item.candidate||'未設定'),'tag blue'),h('span',item.color==='8'?'自分側作業完了':'対応中','tag neutral'));card.append(tags,h('p',`案件照合：${matched?'照合済み':'要確認'}${matched&&saved.method==='手動'?' / 手動媒体を保持':''}`,'shoot-meta'));
      if(item.status!=='confirmed')card.append(h('p','予約状態：仮・要確認。時間占有には含めています。','shoot-warning'));
      if(matched&&saved.method==='手動'&&saved.media!==item.candidate)card.append(h('p','Calendar候補と異なる手動媒体を保持しています。','shoot-warning'));
      list.append(card);});body.append(list);
    const notices=h('div',undefined,'time-notices');F.schedule.pairs.forEach(pair=>{const note=h('div',undefined,'time-notice');const text=h('div');text.append(h('strong',`重複 ${pair.start}–${pair.end} · ${pair.label}`),h('p','ファミリーフォト A × ポートレート B'));note.append(icon('info'),text);notices.append(note);});
    if(mode!=='partial')F.schedule.gaps.forEach(gap=>{const note=h('div',undefined,'time-notice');const text=h('div');text.append(h('strong',`撮影間の空き ${gap.label} · 60分未満`),h('p',`${gap.start}–${gap.end} / 移動時間は考慮していません`));note.append(icon('calendar'),text);notices.append(note);});body.append(notices);
    if(mode==='partial')body.append(h('p','終日：サンプルの終日予定 / 時間判定対象外','all-day'));target.append(body);
  }
  function renderCases(){
    const body=$('cases-body');body.replaceChildren();const list=records.filter(r=>!state.cases||r.month===state.cases).sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id)),shown=state.showAll?list:list.slice(0,6);
    shown.forEach(row=>{const tr=h('tr');tr.dataset.caseId=row.id;const title=h('td');title.append(h('span',row.title,'case-name'),h('span',row.date.replaceAll('-',' / '),'case-date'));tr.append(title,h('td',row.media));const work=h('td');work.append(h('span',row.color==='8'?'自分側作業完了':'対応中','tag '+(row.color==='8'?'neutral':'blue')));tr.append(work);const money=moneyState(row),amount=h('td',undefined,'number');amount.append(h('span',money==='complete'?yen(row.sales):'—','case-money'+(money!=='complete'?' missing':'')));tr.append(amount);const flag=h('td');const label=row.excluded?'集計除外':row.parent?'統合元':money==='missing'?'未入力':money==='invalid'?'金額要確認':'入力済み';flag.append(h('span',label,'tag '+(row.excluded||row.parent?'neutral':money==='complete'?'green':'warning')));if(money!=='complete')flag.append(h('span',money==='missing'?'金額に含めていません':'保存値の整合性を確認','case-reason'));tr.append(flag);const action=h('td'),button=h('button',undefined,'row-edit');button.type='button';button.setAttribute('aria-label',row.title+'の収益を編集');button.append(icon('edit'));button.onclick=()=>openEditor(row);action.append(button);tr.append(action);body.append(tr);});
    if(!shown.length){const tr=h('tr'),td=h('td','対象の案件はありません。');td.colSpan=6;tr.append(td);body.append(tr);}
    $('case-count').textContent=`${shown.length} / ${list.length}件を表示 · サンプル`;$('show-all').hidden=state.showAll||list.length<=6;
  }
  function proposal(){const medium=$('edit-media').value,r=F.rates[medium],button=$('apply-proposal');button.disabled=!r;$('proposal-value').textContent=r?`売上 ${yen(r.sales)} / 手数料 ${yen(Math.floor(r.sales*r.rate))} / 手取り ${yen(r.sales-Math.floor(r.sales*r.rate))}`:'この媒体の架空料金設定はありません。金額を推測せず、手動入力を利用します。';}
  function openEditor(row){
    state.editor={row,initial:{media:row.media,sales:row.sales===null?'':String(row.sales),fee:row.fee===null?'':String(row.fee)},hasSaved:[row.sales,row.fee,row.net].some(v=>v!==null),dirty:false,fromProposal:false};
    $('editor-case-title').textContent=row.title;$('editor-date').textContent=`${row.date} · 架空の撮影案件`;$('edit-media').replaceChildren(...F.media.map(m=>{const o=h('option',m);o.value=m;return o;}));$('edit-media').value=row.media;$('edit-sales').value=state.editor.initial.sales;$('edit-fee').value=state.editor.initial.fee;$('editor-method').textContent=`現在の媒体判定方法：${row.method}。媒体を変更して保存すると「手動」になります。`;$('editor-feedback').textContent='';updateEditor();proposal();$('editor-dialog').showModal();
  }
  const validMoney=v=>/^(0|[1-9][0-9]{0,8})$/.test(v);
  function updateEditor(){const e=state.editor;if(!e)return;const sales=$('edit-sales').value,fee=$('edit-fee').value;const dirty=sales!==e.initial.sales||fee!==e.initial.fee;
    $('edit-net').textContent=!dirty?(e.row.net===null?(e.hasSaved?'要確認':'未入力'):yen(e.row.net)):validMoney(sales)&&validMoney(fee)&&Number(fee)<=Number(sales)?yen(Number(sales)-Number(fee)):'計算できません';
    $('editor-origin').textContent=dirty?`未保存の${e.fromProposal?'提案値':'手動入力'}`:e.hasSaved?'保存済み金額を優先しています。':'金額未入力。提案を反映するまでは空欄です。';
  }
  function closeEditor(){if(state.editor){const e=state.editor;const changed=$('edit-media').value!==e.initial.media||$('edit-sales').value!==e.initial.sales||$('edit-fee').value!==e.initial.fee;if(changed&&!confirm('未保存のサンプル入力を破棄しますか？'))return;}$('editor-dialog').close();state.editor=null;}
  $('editor-form').addEventListener('submit',event=>{
    event.preventDefault();const e=state.editor;if(!e)return;const sales=$('edit-sales').value,fee=$('edit-fee').value,changed=sales!==e.initial.sales||fee!==e.initial.fee,medium=$('edit-media').value;
    if(changed&&(!validMoney(sales)||!validMoney(fee)||Number(fee)>Number(sales))){$('editor-feedback').textContent=e.hasSaved&&!sales&&!fee?'保存済み金額の消去は対象外です。':'売上・手数料は0以上の整数、手数料は売上以下で入力してください。';return;}
    if(!changed&&medium===e.initial.media){$('editor-feedback').textContent='変更はありません。';return;}
    if(changed){e.row.sales=Number(sales);e.row.fee=Number(fee);e.row.net=Number(sales)-Number(fee);}if(medium!==e.initial.media){e.row.media=medium;e.row.method='手動';}
    $('editor-dialog').close();state.editor=null;renderOverview();renderCases();renderSchedule();toast('サンプルに保存しました。実データは変更していません。ページを再読込みすると元に戻ります。');
  });
  $('edit-media').addEventListener('change',proposal);['edit-sales','edit-fee'].forEach(id=>$(id).addEventListener('input',()=>{state.editor.fromProposal=false;updateEditor();}));
  $('apply-proposal').addEventListener('click',()=>{const r=F.rates[$('edit-media').value];if(!r)return;if(state.editor.hasSaved&&!confirm('現在のサンプル入力を提案値に置き換えますか？保存するまでは未確定です。'))return;$('edit-sales').value=String(r.sales);$('edit-fee').value=String(Math.floor(r.sales*r.rate));state.editor.fromProposal=true;updateEditor();});
  $('editor-close').onclick=closeEditor;$('editor-cancel').onclick=closeEditor;$('editor-dialog').addEventListener('cancel',event=>{event.preventDefault();closeEditor();});
  $('sync-button').onclick=()=>$('info-dialog').showModal();$('info-close').onclick=()=>$('info-dialog').close();
  $('revenue-month').onchange=()=>{if(!validMonth($('revenue-month').value)){$('revenue-month').value=state.revenue;return;}state.revenue=$('revenue-month').value;renderOverview();};
  for(const [id,delta] of [['revenue-prev',-1],['revenue-next',1]])$(id).onclick=()=>{const next=monthShift(state.revenue,delta);if(!validMonth(next))return;state.revenue=next;$('revenue-month').value=next;renderOverview();};
  $('revenue-refresh').onclick=()=>{state.revenueMode='normal';$('revenue-state').value='normal';renderOverview();toast('架空データを再表示しました。外部通信はありません。');};
  $('schedule-month').onchange=()=>{if(!validMonth($('schedule-month').value)){$('schedule-month').value=state.schedule;return;}state.schedule=$('schedule-month').value;renderSchedule();};
  $('schedule-refresh').onclick=()=>{state.scheduleMode='normal';$('schedule-state').value='normal';renderSchedule();toast('架空の予定を再表示しました。同期は実行していません。');};
  for(const [id,delta] of [['schedule-prev',-1],['schedule-next',1]])$(id).onclick=()=>{const next=monthShift(state.schedule,delta);if(!validMonth(next))return;state.schedule=next;$('schedule-month').value=next;renderSchedule();};
  [...new Set(records.map(r=>r.month))].sort().reverse().forEach(month=>{const o=h('option',month);o.value=month;$('cases-month').append(o);});
  $('cases-month').onchange=()=>{state.cases=$('cases-month').value;state.showAll=false;renderCases();};$('show-all').onclick=()=>{state.showAll=true;renderCases();};
  $('cases-refresh').onclick=()=>{renderCases();toast('サンプルの一覧を再表示しました。外部通信はありません。');};
  $('revenue-state').onchange=()=>{state.revenueMode=$('revenue-state').value;renderOverview();};$('schedule-state').onchange=()=>{state.scheduleMode=$('schedule-state').value;renderSchedule();};
  function nav(){const current=['#schedule','#cases'].includes(location.hash)?location.hash:'#overview';document.querySelectorAll('nav a').forEach(a=>{const active=a.getAttribute('href')===current;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});}
  window.addEventListener('hashchange',nav);nav();renderOverview();renderSchedule();renderCases();
  window.addEventListener('beforeunload',event=>{const e=state.editor;if(e&&($('edit-media').value!==e.initial.media||$('edit-sales').value!==e.initial.sales||$('edit-fee').value!==e.initial.fee)){event.preventDefault();event.returnValue='';}});
})();
