export function pintarAurora(sky){
 let seed=879;
 const random=()=> (seed=seed*16807%2147483647)/2147483647;
 for(let i=0;i<2;i++){
  let canvas=document.createElement('canvas');
  canvas.width=1800;canvas.height=1000;
  sky.append(canvas);
  const c=canvas.getContext('2d');
  if(!c) return;
  c.globalCompositeOperation='lighter';
  const hue=i?265:177;
  function y(x,t){
    const u=x/1800, a=Math.sin(u*16+t*.8), b=Math.sin(u*33+t*1.5);
    return (i?760:500) - (i?110:230)*Math.exp(-Math.pow((u-.99)/.082,2))+a*(i?46:98)+b*(i?14:34)+(i?0:92*Math.sin(u*8))+
      t*(30+27*Math.sin(u*20))+12*Math.sin(u*57+t);
  }
  for(let x=0;x<1800;x++){
    let h=y(x,0), size=190+75*Math.sin(x/55)+random()*30;
    let g=c.createLinearGradient(0,h-size*1.7,0,h+size*.5);
    let col='hsla('+(hue+20*Math.sin(x/140))+',100%,53%,';
    for(let [p,v] of [[0,0],[.45,.09],[.68,.56],[.77,.67],[.84,.24],[1,0]])g.addColorStop(p,col+v*(.7+random()*.3)+')');
    c.fillStyle=g;c.fillRect(x,0,1,1000);
  }
  for(let j=0;j<130;j++){
    let t=(random()-.5)*2.9;
    c.strokeStyle='hsla('+(hue+random()*28)+',100%,66%,'+(.014+random()*.035)+')';
    c.lineWidth=random()*3+.6;c.beginPath();
    for(let x=0;x<=1800;x+=3)c.lineTo(x,y(x,t)+Math.sin(x/62+j)*4);
    c.stroke();
  }
  for(let j=0;j<970;j++){
    let x=random()*1800,h=random()*1000,r=random()**6*2+.35;
    c.fillStyle='hsla('+hue+',90%,72%,'+random()*.7+')';c.beginPath();c.arc(x,h,r,0,7);c.fill();
  }
 }
}
