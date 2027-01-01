self.addEventListener("push", (event) => {
    const data = event.data?.json() ?? {}
    event.waitUntil(
        self.registration.showNotification("Dear Diary", {
            body: data.title ?? "Something sweet is waiting for you",
            icon: "/icon-192.png",
            data: { url: data.url ?? "/" },
        })
    )
})
self.addEventListener("notificationclick", (event) => {
    event.notification.close()
    const url = event.notification.data?.url ?? "/"
    event.waitUntil(
        self.clients.matchAll({ type: "window" }).then((open) =>
            open.length ? open[0].navigate(url).then((c) => c?.focus()) : self.clients.openWindow(url)
        )
    )
})
