'use strict';
const card = document.getElementById('card'), label = document.getElementById('label'), sender = document.getElementById('sender');
window.lilucToast.onData(data => {
  const urgent = data?.urgent === true, test = data?.test === true;
  card.classList.toggle('urgent', urgent);
  label.textContent = test ? 'Aviso de prueba' : urgent ? 'Mensaje urgente del operario' : 'Nuevo mensaje del operario';
  sender.textContent = test ? 'LiLuc · Prueba visual' : data?.name || 'Operario';
  document.getElementById('open').textContent = test ? 'Abrir LiLuc' : 'Ver chat';
});
document.getElementById('open').onclick = () => window.lilucToast.chat();
document.getElementById('close').onclick = () => window.lilucToast.dismiss();
