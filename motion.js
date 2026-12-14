const photo=document.querySelector('#product');
document.querySelectorAll('.choices button').forEach(button=>button.onclick=()=>{
 document.querySelectorAll('.choices button').forEach(x=>x.setAttribute('aria-pressed',String(x===button)));
 photo.src=button.dataset.image+'.webp';photo.alt='eLichens '+button.textContent;
});
