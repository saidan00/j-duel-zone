// Bends a path of lac-bird.svg around the shield: the bird is drawn straight, 300 wide, and "r" is the radius of its ring in the same units. Only M L C Q Z
export const bend=(d,r)=>{let n=0,x=0;return d.replace(/-?\d+(?:\.\d+)?/g,v=>{if(n++%2===0){x=+v;return'\0'}const a=(x-150)/r,q=r+55-v;return(150+Math.sin(a)*q).toFixed(1)+' '+(55+r-Math.cos(a)*q).toFixed(1)}).replace(/\0\s*/g,'')};
