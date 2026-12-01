/**
 * Aplica el tema guardado antes de que se pinte nada. Sin esto, quien
 * elige oscuro ve un fogonazo blanco en cada carga.
 */
export function GuionTema() {
  const guion = `(function(){try{var t=localStorage.getItem('finanzas:tema');if(t==='claro'||t==='oscuro'){document.documentElement.setAttribute('data-tema',t)}}catch(e){}})()`;
  return <script dangerouslySetInnerHTML={{ __html: guion }} />;
}
