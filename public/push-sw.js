// CASTA · Avisos (notificaciones push). Lo carga el service worker de la app.
self.addEventListener('push', (evento) => {
  let datos = {}
  try { datos = evento.data ? evento.data.json() : {} } catch { datos = { titulo: 'CASTA', cuerpo: evento.data?.text() } }
  const titulo = datos.titulo || 'CASTA'
  evento.waitUntil(self.registration.showNotification(titulo, {
    body: datos.cuerpo || '',
    icon: '/icon-192.png',
    badge: '/badge-96.png',
    tag: datos.tipo || 'casta',
    renotify: true,
    data: { url: datos.url || '/' },
    lang: 'es',
  }))
})

// Al tocar el aviso se abre la app en la pantalla correcta
self.addEventListener('notificationclick', (evento) => {
  evento.notification.close()
  const url = new URL(evento.notification.data?.url || '/', self.location.origin).href
  evento.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const v of ventanas) {
      if (v.url.startsWith(self.location.origin)) { await v.focus(); return v.navigate(url) }
    }
    return self.clients.openWindow(url)
  })())
})
