// CPU rasterizer. The canvas only presents finished pixel data.
const W = 480, H = 300;
const add = (a,b) => a.map((v,i) => v+b[i]);
const sub = (a,b) => a.map((v,i) => v-b[i]);
const scale = (a,s) => a.map(v => v*s);
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit = a => scale(a,1/(Math.sqrt(dot(a,a)) || 1));
const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
const clamp = (x,lo,hi) => Math.max(lo,Math.min(x,hi));

function observatory() {
  const faces = [];
  function quad(name,a,b,c,d,color,tiles=0) {
    const corners = [[...a,0,0],[...b,tiles,0],[...c,tiles,tiles],[...d,0,tiles]];
    for (const index of [[0,1,2],[0,2,3]]) {
      const points = index.map(i => corners[i]);
      const normal = unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
      const light = .25+.75*Math.max(0,dot(normal,unit([-3,5,-4])));
      faces.push({name,points,light,color,tiles});
    }
  }
  function ring(name,low,high,r,s,color) {
    const point = (i,y,radius) => {
      const a = Math.PI*(i%16)/8;
      return [radius*Math.cos(a),y,radius*Math.sin(a)];
    };
    for (let i=0;i<16;++i)
      quad(name,point(i,low,r),point(i,high,s),point(i+1,high,s),point(i+1,low,r),color);
  }
  function box(name,p,x,y,z,color) {
    for (let k=0;k<3;++k) {
      for (const s of [-1,1]) {
        const corner = (i,j) => add(add(add(p,scale(z,s)),scale(x,i*s)),scale(y,j));
        quad(name,corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),color);
      }
      [x,y,z] = [y,z,x];
    }
  }
  const amber=[251,168,84], blue=[68,198,179], wall=[249,222,180], dark=[42,65,95];
  quad('Floor',[-6,0,-6],[-6,0,6],[6,0,6],[6,0,-6],[145,171,194],16);
  ring('Base',0,.25,2.2,2,dark);
  ring('Platform',.25,.32,2,0,wall);
  ring('Wall',.25,1.85,1.45,1.45,wall);
  ring('Rim',1.82,1.99,1.57,1.57,amber);
  ring('Dome',1.99,2.58,1.52,1.38,blue);
  ring('Dome',2.58,3.02,1.38,1,blue);
  ring('Dome',3.02,3.3,1,.55,blue);
  ring('Dome',3.3,3.39,.55,0,blue);
  for (let i=0;i<8;++i) {
    const a = Math.PI*i/4, out=[Math.sin(a),0,Math.cos(a)], side=[Math.cos(a),0,-Math.sin(a)];
    box('Frame',add(scale(out,1.44),[0,1.12,0]),scale(side,.24),[0,.38,0],scale(out,.05),dark);
    box('Window',add(scale(out,1.5),[0,1.12,0]),scale(side,.17),[0,.31,0],scale(out,.02),amber);
  }
  const axis=[.8,.6,0], up=[-.6,.8,0];
  for (const [t,r,s,color] of [[1.7,1.3,.26,dark],[2.9,.16,.34,amber],[3.06,.02,.25,blue]])
    box('Telescope',add([0,2.3,0],scale(axis,t)),scale(axis,r),scale(up,s),[0,0,s],color);
  return faces;
}

function clip(tri,near) {
  const result = [];
  let p = tri[2];
  for (const v of tri) {
    if ((v[2]-near)*(p[2]-near)<0) {
      const t = (near-p[2])/(v[2]-p[2]);
      result.push(p.map((x,i) => i===2 ? near : x+t*(v[i]-x)));
    }
    if (v[2]>=near) result.push(v);
    p=v;
  }
  return result;
}
const snap = x => Math.round(x*256)/256;
const edge = (a,b,x,y) => (b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
const owns = (a,b) => b[1]<a[1] || (b[1]===a[1] && b[0]>a[0]);

function render(faces, data, state) {
  const angle = state.yaw*Math.PI/180;
  const eye = [-9*Math.sin(angle),4.4,-9*Math.cos(angle)];
  const f = unit(sub([0,1.75,0],eye)), r = unit(cross([0,1,0],f)), up = cross(f,r);
  const camera = point => {
    const d = sub(point.slice(0,3),eye);
    return [dot(d,r),dot(d,up),dot(d,f),point[3],point[4]];
  };
  const screen = ([x,y,z,u,v]) => [snap(W/2+state.focal*x/z),snap(H/2-state.focal*y/z),1/z,u,v];
  const qBuffer = new Float64Array(W*H);
  const hits = new Uint16Array(W*H);
  const ids = new Uint16Array(W*H);
  const attrs = new Float32Array(W*H*5);
  let triangles=0, fragments=0, rejected=0;
  for (let i=0;i<W*H;++i) {
    const y = Math.floor(i/W)/H, x=(i%W-.18*W)/H;
    const moon = x*x+(y-.2)**2<.0049;
    data[i*4] = moon ? 248 : Math.floor(14+123*y);
    data[i*4+1] = moon ? 229 : Math.floor(23+151*y);
    data[i*4+2] = moon ? 174 : Math.floor(58+128*y);
    data[i*4+3] = 255;
  }
  for (const [id,face] of faces.entries()) {
    const poly = clip(face.points.map(camera),state.near).map(screen);
    for (let j=1;j+1<poly.length;++j) {
      let a=poly[0], b=poly[j], c=poly[j+1];
      let d=edge(a,b,c[0],c[1]);
      if (!d) continue;
      if (d<0) {
        [b,c]=[c,b];
        d=-d;
      }
      ++triangles;
      const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));
      const x1=Math.min(W,Math.ceil(Math.max(a[0],b[0],c[0])));
      const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));
      const y1=Math.min(H,Math.ceil(Math.max(a[1],b[1],c[1])));
      const ia=owns(b,c), ib=owns(c,a), ic=owns(a,b);
      for (let y=y0;y<y1;++y) {
        for (let x=x0;x<x1;++x) {
          const m=edge(b,c,x+.5,y+.5), n=edge(c,a,x+.5,y+.5), p=edge(a,b,x+.5,y+.5);
          if (m<0 || (!m&&!ia) || n<0 || (!n&&!ib) || p<0 || (!p&&!ic)) continue;
          const i=y*W+x;
          ++hits[i];
          ++fragments;
          const q=(m*a[2]+n*b[2]+p*c[2])/d;
          if (state.depth && q<=qBuffer[i]) {
            ++rejected;
            continue;
          }
          ids[i]=id+1;
          qBuffer[i]=q;
          const ca=state.correct ? m*a[2]/q : m;
          const cb=state.correct ? n*b[2]/q : n;
          const cc=state.correct ? p*c[2]/q : p;
          const u=(ca*a[3]+cb*b[3]+cc*c[3])/d;
          const v=(ca*a[4]+cb*b[4]+cc*c[4])/d;
          attrs[5*i]=m/d;
          attrs[5*i+1]=n/d;
          attrs[5*i+2]=p/d;
          attrs[5*i+3]=u;
          attrs[5*i+4]=v;
          const k=face.light*(face.tiles && (Math.floor(u)+Math.floor(v))%2 ? .5 : 1);
          const haze=clamp((1/q-7)/12,0,1);
          for (let ch=0;ch<3;++ch) {
            const gray=clamp((q-.05)*1250,0,255);
            const shade=Math.round(face.color[ch]*k);
            let result=shade+( [104,144,177][ch]-shade)*haze;
            if (state.mode==='depth') result=gray;
            if (state.mode==='weights') result=255*attrs[5*i+ch];
            if (state.mode==='faces') result=60+((id+1)*[37,71,113][ch])%180;
            data[4*i+ch]=Math.round(result);
          }
        }
      }
    }
  }
  return {qBuffer,hits,ids,attrs,triangles,fragments,rejected};
}

export function mount(root) {
  root.innerHTML = `
    <div class="hill-lab">
      <div class="hill-toolbar">
        <label>View
          <select name="mode">
            <option value="lit">Shaded scene</option>
            <option value="depth">Reciprocal depth</option>
            <option value="weights">Barycentric weights</option>
            <option value="faces">Face IDs</option>
          </select>
        </label>
        <button type="button" name="reset">Reset scene</button>
      </div>
      <div class="hill-frame">
        <canvas width="480" height="300" tabindex="0" aria-label="Observatory. Select a sample with the pointer or arrow keys. Hold Shift for ten pixels.">A telescope and observatory stand on a checkered platform.</canvas>
        <span class="hill-probe" aria-hidden="true"></span>
      </div>
      <div class="hill-stats"></div>
      <div class="hill-sliders">
        <label>Orbit <output></output><input name="yaw" type="range" min="-180" max="180" value="27"></label>
        <label>Focal length <output></output><input name="focal" type="range" min="200" max="680" value="435"></label>
        <label>Near plane <output></output><input name="near" type="range" min="1" max="16" step=".25" value="1"></label>
      </div>
      <div class="hill-switches">
        <label><input type="checkbox" name="depth" checked> Depth test</label>
        <label><input type="checkbox" name="correct" checked> Perspective-correct UV</label>
      </div>
      <p class="hill-tip"></p>
      <section class="hill-reading">
        <strong>Sample inspector</strong>
        <p>Choose a pixel or focus the scene and use the arrow keys. Hold Shift to move ten pixels.</p>
        <div role="status"></div>
      </section>
    </div>`;
  const find = selector => root.querySelector(selector);
  const get = name => find('[name="'+name+'"]');
  const canvas=find('canvas'), ctx=canvas.getContext('2d');
  const pixels=ctx.createImageData(W,H), faces=observatory();
  const marker=find('.hill-probe'), status=find('[role="status"]');
  const controller=new AbortController();
  const listen=(element,type,fn) => element.addEventListener(type,fn,{signal:controller.signal});
  let x=240, y=240, frame;
  function inspect() {
    marker.style.left=(100*(x+.5)/W)+'%';
    marker.style.top=(100*(y+.5)/H)+'%';
    const i=y*W+x, index=frame.ids[i]-1;
    const face=faces[index];
    const rgb=pixels.data.slice(4*i,4*i+3).join(', ');
    const first='('+x+', '+y+') · '+(face ? face.name+' · face '+index : 'Sky')+' · RGB ('+rgb+')';
    const fixed=v => v.toFixed(3);
    if (!face) {
      status.textContent=first+'\nNo triangle covers this sample.';
      return;
    }
    const [a,b,c,u,v]=Array.from(frame.attrs.slice(5*i,5*i+5),fixed);
    const q=frame.qBuffer[i];
    status.textContent=first+'\nFragments '+frame.hits[i]+' · z '+fixed(1/q)+' · 1/z '+fixed(q)+
      '\nWeights ('+[a,b,c].join(', ')+')'+(face.tiles ? ' · UV ('+u+', '+v+')' : ' · light '+fixed(face.light));
  }
  function draw() {
    const state={mode:get('mode').value,depth:get('depth').checked,correct:get('correct').checked};
    for (const [name,suffix] of [['yaw','°'],['focal',' px'],['near','']]) {
      const slider=get(name);
      state[name]=Number(slider.value);
      slider.previousElementSibling.textContent=slider.value+suffix;
    }
    frame=render(faces,pixels.data,state);
    ctx.putImageData(pixels,0,0);
    find('.hill-stats').textContent=frame.triangles+' triangles · '+frame.fragments.toLocaleString()+
      ' fragments · '+frame.rejected.toLocaleString()+' depth rejections';
    const tips={
      lit:'Switch off perspective correction and follow a floor seam across the diagonal. Restore it and orbit the camera.',
      depth:'Brighter samples are nearer. Move the near plane past 8 to slice through the front wall. The sky has no depth.',
      weights:'Red, green and blue are the weights at A, B and C after winding correction. Look for equal channels near a centroid.',
      faces:'Colors identify source faces. Turn off the depth test and inspect the windows that draw through the far wall.'
    };
    find('.hill-tip').textContent=tips[state.mode];
    inspect();
  }
  let pending=0;
  function schedule() {
    if (pending) return;
    pending=requestAnimationFrame(() => { pending=0; draw(); });
  }
  for (const name of ['mode','yaw','focal','near','depth','correct'])
    listen(get(name),'input',schedule);
  listen(canvas,'click',event => {
    const b=canvas.getBoundingClientRect();
    x=clamp(Math.floor((event.clientX-b.left)*W/b.width),0,W-1);
    y=clamp(Math.floor((event.clientY-b.top)*H/b.height),0,H-1);
    inspect();
  });
  listen(canvas,'keydown',event => {
    const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
    if (!move) return;
    event.preventDefault();
    const step=event.shiftKey ? 10 : 1;
    x=clamp(x+step*move[0],0,W-1);
    y=clamp(y+step*move[1],0,H-1);
    inspect();
  });
  listen(get('reset'),'click',() => {
    get('mode').value='lit';
    for (const name of ['yaw','focal','near']) get(name).value=get(name).defaultValue;
    get('depth').checked=true;
    get('correct').checked=true;
    x=240;
    y=240;
    schedule();
  });
  draw();
  return () => {
    controller.abort();
    if (pending) cancelAnimationFrame(pending);
  };
}
