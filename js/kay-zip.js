/* Bounded ZIP import/export for source-only projects. No archive code is executed. */
(function(root){
'use strict';
const MAX=2*1024*1024, LIMIT=80, decoder=new TextDecoder('utf-8',{fatal:true}), encoder=new TextEncoder();
const allowed=/\.(html?|tsx?|jsx?|css|json|mjs|cjs)$/i;
const ignored=/(^|\/)(node_modules|\.git|\.next|dist|build|__MACOSX)(\/|$)/;
const table=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function crc(bytes){let n=0xffffffff;for(const b of bytes)n=table[(n^b)&255]^(n>>>8);return (n^0xffffffff)>>>0;}
function pathOf(name){if(!name||name.length>200||name.startsWith('/')||name.includes('\\')||name.includes(':')||/[\u0000-\u001f]/.test(name)||name.split('/').some(p=>!p||p==='.'||p==='..'||p==='__proto__'||p==='constructor'||p==='prototype'))throw Error('Unsafe ZIP path: '+name);return name;}
async function inflate(bytes,expected){
 if(typeof DecompressionStream!=='function')throw Error('Compressed ZIP is unsupported in this browser. Import extracted files instead.');
 let reader;try{reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();}catch(_){throw Error('Compressed ZIP is unsupported in this browser. Import extracted files instead.');}
 let size=0;const parts=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>expected||size>MAX)throw Error('ZIP expansion limit exceeded');parts.push(value);}}catch(e){await reader.cancel().catch(()=>{});throw e;}
 const out=new Uint8Array(size);let offset=0;for(const p of parts){out.set(p,offset);offset+=p.length;}return out;
}
async function readZip(buffer){
 const bytes=new Uint8Array(buffer);if(bytes.length>MAX*4||bytes.length<22)throw Error('Invalid ZIP or archive larger than 8 MB.');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=o=>view.getUint16(o,true),u32=o=>view.getUint32(o,true);
 let end=-1;for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--){if(u32(p)===0x06054b50&&p+22+u16(p+20)===bytes.length){end=p;break;}}
 if(end<0||u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))throw Error('Unsupported ZIP directory.');
 const count=u16(end+10),start=u32(end+16),length=u32(end+12);if(count>2000||start+length>end)throw Error('Invalid ZIP directory or too many entries.');
 const out=Object.create(null);let pos=start,total=0;
 for(let i=0;i<count;i++){
  if(pos+46>start+length||u32(pos)!==0x02014b50)throw Error('Invalid ZIP directory entry.');
  const flags=u16(pos+8),method=u16(pos+10),checksum=u32(pos+16),compressed=u32(pos+20),size=u32(pos+24),nl=u16(pos+28),extra=u16(pos+30),comment=u16(pos+32),attributes=u32(pos+38),local=u32(pos+42);
  if(pos+46+nl+extra+comment>start+length)throw Error('Truncated ZIP entry.');
  const raw=decoder.decode(bytes.subarray(pos+46,pos+46+nl));pos+=46+nl+extra+comment;
  const name=pathOf(raw.endsWith('/')?raw.slice(0,-1):raw);
  if(raw.endsWith('/')||ignored.test(name)||!allowed.test(name))continue;
  if(flags&1||!([0,8].includes(method))||((attributes>>>16)&0xf000)===0xa000)throw Error('Encrypted, linked or unsupported ZIP entry: '+name);
  if(Object.hasOwn(out,name)||Object.keys(out).length>=LIMIT||size>MAX-total)throw Error('Duplicate source or project exceeds 80 files / 2 MB.');
  if(local+30>start||u32(local)!==0x04034b50||u16(local+8)!==method||u16(local+6)!==flags)throw Error('Invalid local ZIP entry.');
  const localNameLength=u16(local+26),dataStart=local+30+localNameLength+u16(local+28);
  if(dataStart+compressed>start||decoder.decode(bytes.subarray(local+30,local+30+localNameLength))!==raw)throw Error('Truncated or mismatched ZIP entry.');
  const chunk=bytes.subarray(dataStart,dataStart+compressed),plain=method===0?chunk:await inflate(chunk,size);
  if(plain.length!==size||crc(plain)!==checksum)throw Error('Corrupt ZIP entry: '+name);
  total+=size;out[name]=decoder.decode(plain);
 }
 if(pos!==start+length||!Object.keys(out).length)throw Error('No valid source files in ZIP.');
 const paths=Object.keys(out);if(paths.every(p=>p.includes('/')&&p.split('/')[0]===paths[0].split('/')[0])){const stripped=Object.create(null);for(const p of paths)stripped[p.slice(p.indexOf('/')+1)]=out[p];return stripped;}return out;
}
function writeZip(files){
 const entries=Object.entries(files);if(!entries.length||entries.length>LIMIT)throw Error('Export requires 1–80 files.');
 const parts=[],central=[];let offset=0,total=0;
 for(const [key,value] of entries){
  const name=encoder.encode(pathOf(key)),data=encoder.encode(value);total+=data.length;if(total>MAX)throw Error('Project exceeds 2 MB.');
  const checksum=crc(data),local=new Uint8Array(30+name.length),l=new DataView(local.buffer),c=new Uint8Array(46+name.length),v=new DataView(c.buffer);
  l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);l.setUint32(14,checksum,true);l.setUint32(18,data.length,true);l.setUint32(22,data.length,true);l.setUint16(26,name.length,true);local.set(name,30);
  v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint16(8,0x800,true);v.setUint32(16,checksum,true);v.setUint32(20,data.length,true);v.setUint32(24,data.length,true);v.setUint16(28,name.length,true);v.setUint32(42,offset,true);c.set(name,46);
  parts.push(local,data);central.push(c);offset+=local.length+data.length;
 }
 const end=new Uint8Array(22),e=new DataView(end.buffer),size=central.reduce((n,p)=>n+p.length,0);
 e.setUint32(0,0x06054b50,true);e.setUint16(8,entries.length,true);e.setUint16(10,entries.length,true);e.setUint32(12,size,true);e.setUint32(16,offset,true);
 return new Blob([...parts,...central,end],{type:'application/zip'});
}
root.KayZip={read:readZip,write:writeZip};
})(globalThis);
