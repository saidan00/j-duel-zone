/* ───── Hướng dẫn và giới thiệu dự án: nút ? ở góc trên, bốn thẻ. Chữ nằm trong LANG (src/core/lang.ts), ở đây chỉ xếp chỗ.
   Dựng lại mỗi lần mở nên luôn đúng ngôn ngữ, phím đang gán và thế đang dùng ───── */
// @ts-nocheck
import {$} from '../core/base.ts';
import {binds} from './actions.ts';
import {tr} from '../core/lang.ts';
import {STANCE_LIST,stance} from '../stances/stance.ts';
import {keyName} from './input.ts';
import {el} from './settings.ts';
{
  const box=$('#guide'),body=$('#guideBody'),tabs=$('#guideTabs'),REPO='https://github.com/saidan00/j-punching-bag';let tab=0;
  const icon=(d,tint)=>{const s=el('span','gicon');s.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;if(tint)s.style.color=tint;return s},path=d=>`<path d="${d}"/>`;
  const row=(pic,name,about)=>el('div','grow',pic,el('b','',name),el('small','',about));
  const link=(c,href,...k)=>{const a=el('a',c,...k);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a};
  const key=id=>el('kbd','',binds[id]?keyName(binds[id]):'–'),table=(...rows)=>el('table','gtable',el('tbody','',...rows)),head=t=>{const h=el('th','',t);h.scope='row';return h};
  const cell=(span,...k)=>{const d=el('td','',el('div','',...k));d.colSpan=span;return d};
  const names=kind=>[...new Set(Object.values(stance.moves).filter(m=>m[0]===kind).map(m=>m[1]))].join(' / ');
  const pages=[
    ()=>[
      el('p','',tr('guideIntro')),
      el('ol','gsteps',...tr('guideSteps').map(([a,b])=>el('li','',el('b','',a),el('span','',b)))),
      el('h3','',tr('guideTips')),el('ul','gtips',...tr('guideTipList').map(t=>el('li','',t)))],
    ()=>{
      const touch=document.body.dataset.input==='touch',zones=[[0,0],[1.2,0],[0,.9],[0,-.9]].map(([a,y])=>stance.aim(a,y).kind),[left,right]=['guideLeft','guideRight'].map(k=>{const h=el('th','',tr(k));h.scope='col';return h});
      return[
        el('h3','',tr('guideMoves',stance.name)),
        touch?el('p','',tr('guideTouch')):table(el('tr','',el('td',''),left,right),...[['jab','cross'],['hookL','hookR'],['upL','upR'],['bodyL','bodyR']].map(([a,b])=>el('tr','',head(names(stance.moves[a][0])),cell(1,key(a)),cell(1,key(b)))),
          el('tr','',head(tr('guideFins')),cell(2,key('rage'),key('rage2'),key('rage3'))),el('tr','',head(tr('stance')),cell(2,key('stance')))),
        ...touch?[]:[el('p','note',tr('guideRebind'))],
        el('h3','',tr('guideZones')),table(...tr('guideZone').map((z,i)=>i&&zones[i]===zones[0]?'':el('tr','',head(z),cell(1,names(zones[i]))))),
        el('h3','',tr('guideStances')),
        row(icon($('#btnGuide svg').innerHTML),tr('guide'),tr('guideBtn')),row(icon(path(stance.icon)),tr('stance'),tr('guideStanceBtn')),row(icon($('#btnSet svg').innerHTML),tr('settings'),tr('guideSetBtn')),
        el('h3','',tr('guideStanceList')),el('div','gstances',...STANCE_LIST.map(s=>row(icon(path(s.icon)),s.name,tr('stanceAbout')[s.id]||'')))]},
    ()=>[el('dl','gset',...tr('guideSet').flatMap(([k,t])=>[el('dt','',k.map(x=>tr(x)).join(', ')),el('dd','',t)]))],
    ()=>[
      el('p','',tr('aboutText')),el('h3','',tr('aboutBy')),
      el('ul','gby',el('li','',link('','https://github.com/saidan00','saidan00'),el('small','','GitHub')),el('li','',el('b','','Claude'),el('small','',tr('aboutClaude')))),
      link('btn main',REPO,tr('aboutCode')),el('p','note',tr('aboutNote'))]
  ];
  const show=i=>{tab=i;[...tabs.children].forEach((b,j)=>b.setAttribute('aria-pressed',j===i));body.replaceChildren(...pages[i]());body.scrollTop=0};
  $('#btnGuide').onclick=()=>{tabs.replaceChildren(...tr('guideTabs').map((t,i)=>{const b=el('button','',t);b.onclick=()=>show(i);return b}));show(tab);box.showModal();body.scrollTop=0};
  $('#guideX').onclick=()=>box.close();
  box.addEventListener('click',e=>{if(e.target===box)box.close()});
}
