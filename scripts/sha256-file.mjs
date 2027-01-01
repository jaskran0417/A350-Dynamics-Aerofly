// Incremental SHA-256 for full local DLC checks without buffering a 280 MB archive.
// No network or File upload. One 4 MiB chunk at a time.
const K=Uint32Array.from([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
const R=(x,n)=>(x>>>n)|(x<<(32-n));
export async function sha256File(file,onProgress=()=>{}) {
  if(!(file instanceof Blob)||!Number.isSafeInteger(file.size)||file.size<0)throw Error('Invalid original DLC file.');
  const H=Uint32Array.from([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]),W=new Uint32Array(64);
  function blocks(bytes){
    const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    for(let p=0;p<bytes.length;p+=64){
      for(let j=0;j<16;j++)W[j]=v.getUint32(p+j*4);
      for(let j=16;j<64;j++){let a=W[j-15],z=W[j-2];W[j]=(W[j-16]+(R(a,7)^R(a,18)^(a>>>3))+W[j-7]+(R(z,17)^R(z,19)^(z>>>10)))>>>0;}
      let a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
      for(let j=0;j<64;j++){let t1=(h+(R(e,6)^R(e,11)^R(e,25))+((e&f)^(~e&g))+K[j]+W[j])>>>0,t2=((R(a,2)^R(a,13)^R(a,22))+((a&b)^(a&c)^(b&c)))>>>0;h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;}
      H[0]=(H[0]+a)>>>0;H[1]=(H[1]+b)>>>0;H[2]=(H[2]+c)>>>0;H[3]=(H[3]+d)>>>0;H[4]=(H[4]+e)>>>0;H[5]=(H[5]+f)>>>0;H[6]=(H[6]+g)>>>0;H[7]=(H[7]+h)>>>0;
    }
  }
  const chunk=4*1024*1024;let tail=new Uint8Array(0);
  for(let at=0;at<file.size;at+=chunk){
    const bytes=new Uint8Array(await file.slice(at,at+chunk).arrayBuffer());
    const end=bytes.length-(bytes.length%64);
    blocks(bytes.subarray(0,end));tail=bytes.slice(end);
    onProgress(Math.min(at+bytes.length,file.size),file.size);
  }
  const last=new Uint8Array(tail.length<56?64:128);last.set(tail);last[tail.length]=0x80;
  const v=new DataView(last.buffer),bits=file.size*8;v.setUint32(last.length-8,Math.floor(bits/4294967296));v.setUint32(last.length-4,bits>>>0);blocks(last);
  return Array.from(H,x=>x.toString(16).padStart(8,'0')).join('');
}
