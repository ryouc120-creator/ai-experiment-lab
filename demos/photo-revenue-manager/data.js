/* Entirely fictional fixtures. No account, customer, Calendar, or spreadsheet data. */
'use strict';
window.DEMO_FIXTURES = (() => {
  const media = ['OurPhoto','ココナラ','まっちる','ふぉとる','直接依頼','法人案件','要確認'];
  const records = [];
  const names = ['ファミリーフォト','プロフィール撮影','キッズポートレート','カップルフォト','出張ポートレート','記念日フォト'];
  function add(month,index,sales,fee,medium,extra={}) {
    records.push({id:`demo-${month}-${String(index).padStart(2,'0')}`,month,date:`${month}-${String(Math.min(index*2,28)).padStart(2,'0')}`,title:`${names[(index-1)%names.length]} ${String.fromCharCode(64+index)}`,media:medium,method:'自動',sales,fee,net:sales===null||fee===null?null:sales-fee,color:index%3===0?'8':'4',excluded:false,parent:'',...extra});
  }
  for (const [month,count,unit] of [['2027-01',5,28000],['2027-02',6,30000],['2027-03',7,40000],['2027-04',8,43750],['2027-05',10,40000]]) {
    for(let i=1;i<=count;i++)add(month,i,unit,Math.floor(unit*.1),i%2?'OurPhoto':'直接依頼');
  }
  const june=[
    [38000,7600,'OurPhoto'],[36000,7200,'OurPhoto'],[42000,8400,'OurPhoto'],[36000,7200,'OurPhoto'],
    [48000,0,'直接依頼'],[52000,0,'直接依頼'],[40000,0,'直接依頼'],
    [30000,6600,'ココナラ'],[36000,7920,'ココナラ'],[64000,6400,'法人案件'],[58000,5800,'法人案件'],
    [null,null,'OurPhoto'],[null,null,'ふぉとる'],[34000,1200,'直接依頼']
  ];
  june.forEach(([sales,fee,medium],i)=>add('2027-06',i+1,sales,fee,medium,{date:`2027-06-${String(i<11?[2,3,5,7,10,12,14,18,20,24,26][i]:i+16).padStart(2,'0')}`,...(i===13?{net:null}:{}),...(i===4?{method:'手動'}:{})}));
  add('2027-06',15,20000,0,'直接依頼',{date:'2027-06-01',title:'サンプル確認用・集計除外',excluded:true});
  add('2027-06',16,38000,7600,'OurPhoto',{date:'2027-06-02',title:'重複記録・統合元のサンプル',parent:'demo-2027-06-01'});
  const rates={'OurPhoto':{sales:40000,rate:.2},'ココナラ':{sales:35000,rate:.22},'直接依頼':{sales:50000,rate:0},'法人案件':{sales:60000,rate:.1}};
  // Precomputed, server-like display fixtures. The browser never detects overlaps or merges intervals.
  const schedule={month:'2027-06',date:'2027-06-12',assessment:'complete',items:[
    {key:'mock-a',caseId:'demo-2027-06-01',start:'10:00',end:'11:30',title:'ファミリーフォト A',location:'サンプル公園 A',color:'4',status:'confirmed',candidate:'OurPhoto'},
    {key:'mock-b',caseId:'demo-2027-06-05',start:'11:00',end:'12:00',title:'ポートレート B',location:'サンプルスタジオ B',color:'4',status:'tentative',candidate:'OurPhoto'},
    {key:'mock-c',caseId:'demo-2027-06-09',start:'12:40',end:'13:40',title:'プロフィール撮影 C',location:'サンプルスタジオ C',color:'8',status:'confirmed',candidate:'ココナラ'}
  ],pairs:[{keys:['mock-a','mock-b'],start:'11:00',end:'11:30',label:'30分の重複'}],gaps:[{start:'12:00',end:'12:40',label:'40分',warning:true}]};
  return {media,records,rates,schedule};
})();
