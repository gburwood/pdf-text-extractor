// Opt-in PDF.js geometry. The legacy extractor is intentionally unchanged.
const finite = (v, n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite);
const apply = (m, [x, y]) => [m[0]*x+m[2]*y+m[4], m[1]*x+m[3]*y+m[5]];
const bounds = points => ({ xMin: Math.min(...points.map(p=>p[0])), yMin: Math.min(...points.map(p=>p[1])), xMax: Math.max(...points.map(p=>p[0])), yMax: Math.max(...points.map(p=>p[1])) });
const angleOf = (x,y) => Math.atan2(y,x)*180/Math.PI;
const angleDistance = (a,b) => Math.abs(((a-b+180)%360+360)%360-180);
const corners = ([x0,y0,x1,y1]) => [[x0,y0],[x1,y0],[x1,y1],[x0,y1]];

export async function readPageGeometry(page, pageNumber = page.pageNumber) {
  const viewport = page.getViewport({scale:1});
  const view = [...page.view], matrix = [...viewport.transform];
  if (!finite(view,4) || !finite(matrix,6)) throw new TypeError('Invalid PDF.js page geometry');
  const content = await page.getTextContent();
  const fragments = [];
  content.items.forEach((item,index) => {
    if (typeof item.str !== 'string') return;
    const m = item.transform;
    if (!finite(m,6) || !Number.isFinite(item.width) || item.width<0) throw new TypeError(`Invalid text geometry at item ${index}`);
    const [a,b,c,d,x,y] = m, advance = Math.hypot(a,b), fontSize = Math.hypot(c,d);
    const rawOrigin = [x,y], displayOrigin = apply(matrix,rawOrigin);
    const rawAngle = advance ? angleOf(a,b) : null;
    const displayAngle = advance ? angleOf(matrix[0]*a+matrix[2]*b,matrix[1]*a+matrix[3]*b) : null;
    const end = advance ? [x+a/advance*item.width,y+b/advance*item.width] : rawOrigin;
    const style = content.styles?.[item.fontName];
    const ascent = Number.isFinite(style?.ascent) ? style.ascent : 0.8;
    const descent = Number.isFinite(style?.descent) ? style.descent : -0.2;
    // Font-metric envelope, not an exact glyph or clipping boundary.
    const offset = (p,k) => [p[0]+c*k,p[1]+d*k];
    const rawQuad = [offset(rawOrigin,descent),offset(end,descent),offset(end,ascent),offset(rawOrigin,ascent)];
    fragments.push({id:`${pageNumber}:${index}`,pageNumber,text:item.str,transform:[...m],rawOrigin,displayOrigin,rawAngle,displayAngle,fontSize,advanceScale:advance,width:item.width,height:item.height??null,dir:item.dir??null,fontName:item.fontName??null,hasEOL:!!item.hasEOL,verticalWriting:!!style?.vertical,rawQuad,displayQuad:rawQuad.map(p=>apply(matrix,p))});
  });
  return {pageNumber,view,rotation:viewport.rotation??page.rotate??0,viewportTransform:matrix,width:viewport.width,height:viewport.height,userUnit:page.userUnit??1,fragments};
}

export async function readDocumentGeometry(document) {
  const pages=[];
  for(let n=1;n<=document.numPages;n++) pages.push(await readPageGeometry(await document.getPage(n),n));
  return pages;
}

// angle is the raw PDF baseline direction, counter-clockwise from +X.
// Display mode follows the PDF.js viewport; reading mode uses raw PDF units.
export function logicalPage(geometry,{mode='display',angle=0,angleTolerance=null,rowTolerance=0,whitespace='anchor'}={}) {
  if (!['display','reading'].includes(mode) || !Number.isFinite(angle) || !Number.isFinite(rowTolerance) || rowTolerance<0 || (angleTolerance!==null && (!Number.isFinite(angleTolerance)||angleTolerance<0||angleTolerance>180)) || !['anchor','ignore'].includes(whitespace)) throw new TypeError('Invalid logical page options');
  const theta=angle*Math.PI/180, snap=v=>Math.abs(v)<1e-12?0:v;
  const c=snap(Math.cos(theta)),s=snap(Math.sin(theta));
  const project=([x,y])=>[c*x+s*y,s*x-c*y];
  const extent=bounds(corners(geometry.view).map(project));
  const transform=p=>{const q=project(p);return [q[0]-extent.xMin,q[1]-extent.yMin];};
  const selected=geometry.fragments.filter(f=>(whitespace!=='ignore'||f.text.trim())&&(angleTolerance===null||(f.rawAngle!==null&&angleDistance(f.rawAngle,angle)<=angleTolerance)));
  const columns=selected.map(f=>{
    const [xpos,ypos]=mode==='reading'?transform(f.rawOrigin):f.displayOrigin;
    return {text:f.text,xpos,ypos,width:f.width,fontsize:f.fontSize,fragmentId:f.id};
  }).sort((a,b)=>a.ypos-b.ypos||a.xpos-b.xpos);
  const row=[];
  for(const column of columns){
    let r=row.at(-1);
    if(!r||column.ypos-r.ypos>rowTolerance){r={ypos:column.ypos,column:[]};row.push(r);}
    r.column.push(column);
  }
  for(const r of row) r.column.sort((a,b)=>a.xpos-b.xpos);
  return {index:geometry.pageNumber,width:mode==='reading'?extent.xMax-extent.xMin:geometry.width,height:mode==='reading'?extent.yMax-extent.yMin:geometry.height,row};
}
