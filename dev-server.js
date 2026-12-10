import { startPotPreview } from "./pot/dev-preview.js";

const homepage = () => new Response(Bun.file("./index.html"));
const potOrigin = await startPotPreview();

// Replace the production worker installed by the earlier local preview.
const retirePotWorker = `
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
    event.waitUntil((async () => {
        await self.registration.unregister();
        const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
        for (const client of clients) {
            if (client.url.startsWith(self.registration.scope)) client.navigate(client.url);
        }
    })());
});
`;

const server = Bun.serve({
    hostname: "127.0.0.1",
    port: Number(Bun.env.PORT ?? 8000),
    routes: {
        "/": homepage,
        "/index.html": homepage,
        "/styles/styles.css": () => new Response(Bun.file("./styles/styles.css")),
        "/styles/network.js": () => new Response(Bun.file("./styles/network.js")),
        "/styles/images/favicon.svg": () => new Response(Bun.file("./styles/images/favicon.svg")),
        "/pot": new Response(null, { status: 308, headers: { Location: "/pot/" } }),
        "/pot/sw.js": new Response(retirePotWorker, {
            headers: { "Content-Type": "text/javascript", "Cache-Control": "no-store" },
        }),
    },
    fetch(request) {
        const { pathname, search } = new URL(request.url);
        if (pathname.startsWith("/pot/")) {
            return fetch(new URL(pathname + search, potOrigin), {
                method: request.method,
                headers: { Accept: request.headers.get("Accept") ?? "*/*" },
                redirect: "manual",
            });
        }
        return new Response("Not found", { status: 404 });
    },
});

console.log(`Homepage preview at ${server.url}`);
console.log(`Pot game preview at ${new URL("pot/", server.url)}`);
