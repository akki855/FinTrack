export default async function thumbnail(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024)
    throw Error('Choose a JPG, PNG or WebP image up to 5 MB.');
  const image=await createImageBitmap(file);
  try {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=240;
    const ctx=canvas.getContext('2d');
    const size=Math.min(image.width,image.height);
    ctx.fillStyle='#ffffff';
    ctx.fillRect(0,0,240,240);
    ctx.drawImage(image,(image.width-size)/2,(image.height-size)/2,size,size,0,0,240,240);
    for(const quality of [0.85,0.65,0.45]){
      const data=canvas.toDataURL('image/jpeg',quality);
      if(data.length<=65000)return data;
    }
    throw Error('Try a smaller image.');
  }finally{image.close();}
}

