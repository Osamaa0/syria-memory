function addFloatingAction(){if(document.querySelector('.floating-action'))return;const action=document.createElement('a');action.className='floating-action';action.href='#/contribute';action.setAttribute('aria-label','أضف شهيداً إلى الذاكرة');action.innerHTML='<span aria-hidden="true">+</span><small>أضف شهيداً إلى الذاكرة</small>';document.body.appendChild(action);}
const actionObserver=new MutationObserver(addFloatingAction);actionObserver.observe(document.body,{childList:true});addFloatingAction();

