// Each numerical kernel also works on its own for cross-checks with the workbook.
const games = [
  ['Price war', 'Each café can hold or cut. Can either afford to hold alone?', [[4,0],[6,2]], [[4,6],[0,2]]],
  ['Meet at the pier', 'Both prefer meeting. They disagree about where. Which promises are stable?', [[4,0],[0,2]], [[2,0],[0,4]]],
  ['Matching coins', 'Row wants a match and Column wants different sides. Try all four outcomes.', [[1,-1],[-1,1]], [[-1,1],[1,-1]]],
  ['Narrow crossing', 'Action 0 means go. Action 1 means wait. Both going is costly. Can private signals prevent a collision?', [[-4,2],[0,0]], [[-4,0],[2,0]]],
  ['Guard the channel', 'Row guards one channel. Column tests a channel. Guess the mix that makes each side indifferent.', [[3,0],[0,1]], [[0,1],[3,0]]],
];
const cells = [[0,0],[0,1],[1,0],[1,1]];
const cellName = (r,c) => (r ? 'Bottom' : 'Top') + ' / ' + (c ? 'Right' : 'Left');
const num = v => +v.toFixed(4);

export function analyze(a,b,p,q,w) {
  const stable = cells.filter(([i,j]) => a[i][j]>=a[1-i][j] && b[i][j]>=b[i][1-j]);
  const row = a.map(([l,r]) => (l*q+r*(100-q))/100);
  const col = [0,1].map(c => (b[0][c]*p+b[1][c]*(100-p))/100);
  const gains = [row,col].map(([x,y],i) => {
    const t = i ? q : p;
    return num(Math.max(x,y)-(x*t+y*(100-t))/100);
  });
  const flips = [0,0,0,0];
  for (const [i,j] of cells) {
    flips[i] += w[i][j]*(a[1-i][j]-a[i][j]);
    flips[2+j] += w[i][j]*(b[i][1-j]-b[i][j]);
  }
  return {stable,row,col,gains,flips};
}

export function roads(n,a,b,c,d,toll) {
  const A = x => a*x+b, B = y => c*y+d;
  const splits = Array.from({length:n+1},(_,x) => {
    const y = n-x;
    const gainA = x ? A(x)+toll-B(y+1) : null;
    const gainB = y ? B(y)-A(x+1)-toll : null;
    const stable = !(gainA > 0 || gainB > 0);
    return {x,y,gainA,gainB,stable,cost:x*A(x)+y*B(y)};
  });
  const opt = Math.min(...splits.map(s=>s.cost));
  const settled = splits.filter(s=>s.stable);
  return {splits,opt,settled,worst:Math.max(...settled.map(s=>s.cost))};
}

function graph(matrix,prob,label) {
  const values=matrix.flat();
  const lo=Math.min(0,...values)-1, hi=Math.max(0,...values)+1;
  const y=v=>num(122-(v-lo)*100/(hi-lo));
  const x=42+prob*2.54;
  const paths=matrix.map(([end,start],i)=>{
    const point=y(start+(end-start)*prob/100);
    return `<g stroke="${i ? 'currentColor' : 'var(--accent-color)'}" stroke-width="2.8">
      <path d="M42 ${y(start)} L296 ${y(end)}" ${i ? 'stroke-dasharray="6 4"' : ''}/>
      ${i ? `<rect x="${x-3}" y="${point-3}" width="6" height="6"/>` : `<circle cx="${x}" cy="${point}" r="5"/>`}</g>`;
  });
  return `<svg role="img" aria-label="${label} expected payoffs versus opponent probability" viewBox="0 0 328 155">
    <g stroke="currentColor" opacity=".36" fill="none"><path d="M42 16V122H296 M42 ${y(0)}H296"/><path d="M${x} 15V124" stroke-dasharray="2 2"/></g>
    <g fill="currentColor" font-size="13"><text x="9" y="26">${hi}</text><text x="9" y="125">${lo}</text>
    <text x="36" y="144">0%</text><text x="274" y="144">100%</text><text x="166" y="144" text-anchor="middle">${label}</text></g>
    ${paths.join('')}</svg>`;
}
function dial(key,name,v,min=0,max=100) {
  return `<label>${name} <output id="out-${key}">${v}</output>
    <input type="range" aria-label="${name}" data-key="${key}" value="${v}" min="${min}" max="${max}"></label>`;
}
function duel(root) {
  const el = name => root.querySelector('[data-'+name+']');
  root.innerHTML=`<label>Situation<select data-game>${games.map(([name],i)=>`<option value="${i}">${name}</option>`).join('')}</select></label>
    <p data-story></p>
    <section class="sheet"><h2>Try a switch</h2>
    <p>Pick a cell. The first payoff belongs to Row, the second to Column. Change just one player’s action. Would they earn more?</p>
    <div class="gt-matrix" data-board></div>
    <p role="status" data-advice></p>
    <div class="actions"><button data-row>Switch row</button><button data-col>Switch column</button>
      <button data-reveal>Show stable cells</button></div>
    <p data-solved></p>
    <details class="fold"><summary>Edit payoffs</summary><div class="gt-pair" data-edit></div>
      <button data-reset>Restore payoffs</button></details></section>
    <section class="sheet"><h2>Two independent coins</h2>
      <p>Try to get both gains to zero. The solid line is the first action. The dashed line is the second. Each graph depends on the other player’s coin. The sliders use whole percentages. Some games, such as Meet at the pier, need exact thirds. How small can you make the larger gain?</p>
      <div class="gt-pair">${dial('q','Left probability (%)',50)}${dial('p','Top probability (%)',50)}</div>
      <div class="gt-pair" data-plot></div><p data-gain></p>
      <p><a href="#9" class="link">Find the exact crossing in lesson 9</a></p>
    </section>
    <section class="sheet"><h2>Send private instructions</h2>
      <p>A referee draws one ticket and tells each player only their own move. Set the counts for the four kinds of ticket. Try one ticket for each off-diagonal cell in Narrow crossing.</p>
      <div class="gt-pair">${cells.map(([i,j])=>dial('w'+i+j,cellName(i,j),1,0,8)).join('')}</div>
      <p data-ticket></p><p data-rule></p>
      <p><a href="#14" class="link">Test obedience in lesson 14</a></p>
    </section>`;
  let r,c,a,b,show;
  const value=k=>+root.querySelector('[data-key="'+k+'"]').value;
  function draw() {
    const p=value('p'),q=value('q');
    const w=[0,1].map(i=>[value('w'+i+0),value('w'+i+1)]);
    const report=analyze(a,b,p,q,w);
    for (const [i,j] of cells) {
      const btn=el('pick="'+i+j+'"');
      btn.setAttribute('aria-pressed',String(i===r && j===c));
      const star=show && report.stable.some(([x,y])=>x===i && y===j);
      btn.innerHTML=`<small>${cellName(i,j)}</small><strong>${a[i][j]}, ${b[i][j]} ${star?'✓':''}</strong>`;
    }
    const change=(name,x,y)=>`${name} goes from ${x} to ${y} (${y>x ? 'gains '+(y-x) : y===x ? 'ties' : 'loses '+(x-y)}).`;
    el('advice').textContent=change('Row',a[r][c],a[1-r][c])+' '+change('Column',b[r][c],b[r][1-c]);
    el('reveal').textContent=show?'Hide stable cells':'Show stable cells';
    el('solved').textContent=show ? 'Pure Nash equilibria · '+(report.stable.map(v=>cellName(...v)).join(', ')||'none') : '';
    const transpose=[0,1].map(i=>[b[0][i],b[1][i]]);
    el('plot').innerHTML=[
      ['Row',a,q,'left',report.row],['Column',transpose,p,'top',report.col]
    ].map(([name,m,v,x,s])=>`<div><strong>${name}</strong>${graph(m,v,'Chance of '+x)}<small>First · ${s[0]} &nbsp; Second · ${s[1]}</small></div>`).join('');
    const [g,h]=report.gains;
    el('gain').textContent=`Best switch gain · Row ${g}, Column ${h}. `+(g||h?'Which player wants to change?':'Neither can improve. This is an equilibrium.');
    const total=w.flat().reduce((x,y)=>x+y);
    el('ticket').textContent=total ? 'Total gains from disobeying · '+['Top','Bottom','Left','Right'].map((k,i)=>k+' '+report.flips[i]).join(' · ') : 'Add at least one ticket.';
    el('rule').textContent=total ? (report.flips.some(gain=>gain>0) ? 'A positive total means that a player would prefer to disobey that signal.' : 'Obedience is optimal on every message that can be sent. This is a correlated equilibrium.') : '';
  }
  function reset() {
    const [,story,A,B]=games[el('game').selectedIndex];
    a=A.map(row=>row.slice()); b=B.map(row=>row.slice());
    r=c=0;show=false;
    el('story').textContent=story;
    el('edit').innerHTML=cells.map(([i,j])=>`<div>${cellName(i,j)}
      ${[a,b].map((m,k)=>`<label>${k?'Column':'Row'} <input type="number" min="-20" max="20" aria-label="${cellName(i,j)} ${k?'Column':'Row'} payoff" value="${m[i][j]}" data-entry="${i}${j}${k}"></label>`).join('')}</div>`).join('');
    draw();
  }
  el('board').innerHTML=cells.map(([i,j])=>`<button data-pick="${i}${j}"></button>`).join('');
  el('game').onchange=reset;
  el('reset').onclick=reset;
  el('edit').onchange=event=>{
    const field=event.target;
    const [i,j,k]=field.dataset.entry.split('');
    field.value=Math.max(-20,Math.min(20,Math.round(+field.value)));
    [a,b][k][i][j]=+field.value;
    draw();
  };
  el('row').onclick=()=>{r=1-r;draw()};
  el('col').onclick=()=>{c=1-c;draw()};
  el('reveal').onclick=()=>{show=!show;draw()};
  for(const [i,j] of cells)el('pick="'+i+j+'"').onclick=()=>{r=i;c=j;draw()};
  root.oninput=e=>{
    if (!e.target.dataset.key) return;
    e.target.previousElementSibling.value=e.target.value;
    draw();
  };
  reset();
}


function routing(root) {
  root.innerHTML=`<p>Six drivers choose the bridge or the bypass. With x drivers on the bridge each trip takes 2x minutes. The bypass always takes 10. A bridge toll changes choices. Only minutes spent traveling count toward total delay.</p>
    <div class="gt-pair">${dial('toll','Bridge toll',0,0,12)}${dial('load','Bridge drivers',6,0,6)}</div>
    <div class="sheet"><h2>One driver at a time</h2><p data-switch></p>
      <div class="actions"><button data-move class="btn">Move one driver</button><button data-start>Restore six drivers</button></div>
      <p role="status" data-result></p></div>
    <section class="sheet"><h2>Compare all seven splits</h2><p>The bars measure total person-minutes. A check means no driver strictly gains by moving alone. Choose any bar to test that split.</p>
      <div data-bars></div><p data-worst></p>
      <p>Can you get the worst stable cost down to 48? Find the smallest toll that works. Then open <a class="link" href="#40">the policy audit</a>.</p>
    </section>`;
  const el=key=>root.querySelector('[data-'+key+']');
  const load=root.querySelector('[data-key="load"]'),toll=root.querySelector('[data-key="toll"]');
  el('bars').innerHTML=Array.from({length:7},(_,i)=>`<button class="gt-bar" data-x="${i}"></button>`).join('');
  function draw(){
    load.previousElementSibling.value=load.value;
    toll.previousElementSibling.value=toll.value;
    const report=roads(6,2,0,0,10,+toll.value);
    const {x,y,gainA,gainB,stable,cost}=report.splits[+load.value];
    const direction=gainA>0?-1:gainB>0?1:0;
    el('switch').textContent=`Bridge ${x} · Bypass ${y}. Total ${cost} minutes. `+
      (x?`Leaving the bridge saves ${gainA} in time and toll units. `:'')+
      (y?`Joining the bridge saves ${gainB}. `:'')+'Negative savings mean a worse trip.';
    el('move').disabled=stable;
    el('move').onclick=()=>{load.value=x+direction;draw()};
    el('result').textContent=stable?'Nobody can improve alone.':direction<0?'One driver wants to leave the bridge.':'One driver wants to join the bridge.';
    report.splits.forEach(s=>{
      const bar=el('x="'+s.x+'"');
      bar.setAttribute('aria-pressed',String(x===s.x));
      bar.setAttribute('aria-label',`${s.x} on bridge, ${s.cost} minutes, ${s.stable?'stable':'unstable'}`);
      bar.innerHTML=`<span>${s.x}</span><i style="width:${s.cost/72*100}%"></i><span>${s.cost} ${s.stable?'✓':''}</span>`;
      bar.onclick=()=>{load.value=s.x;draw()};
    });
    el('worst').textContent=`Stable bridge loads · ${report.settled.map(s=>s.x).join(', ')}. Worst stable time · ${report.worst}. Minimum physically possible · ${report.opt}.`;
  }
  el('start').onclick=()=>{load.value=6;draw()};
  root.oninput=draw;
  draw();
}

export function mount(root) {
  root.innerHTML=`<div class="gt"><div class="actions"><button data-duel>Two players</button><button data-road>Six drivers</button></div><div data-play></div><div data-traffic></div></div>`;
  const get=attr=>root.querySelector('[data-'+attr+']');
  duel(get('play'));
  routing(get('traffic'));
  function select(traffic){
    get('play').hidden=traffic;
    get('traffic').hidden=!traffic;
    get('duel').setAttribute('aria-pressed',String(!traffic));
    get('road').setAttribute('aria-pressed',String(traffic));
  }
  get('duel').onclick=()=>select(false);
  get('road').onclick=()=>select(true);
  select(false);
}
