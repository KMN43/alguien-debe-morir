/* Lo único que la página puede pedir al ordenador: abrir y cerrar la sala para los móviles, y abrir un enlace de GitHub. */
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('pc', {
  abrirSala: () => ipcRenderer.invoke('sala-abrir'),
  cerrarSala: () => ipcRenderer.invoke('sala-cerrar'),
  abrir: url => ipcRenderer.invoke('abrir', url),
});
