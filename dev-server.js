const homepage = () => new Response(Bun.file("./index.html"));

const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 8000,
    routes: {
        "/": homepage,
        "/index.html": homepage,
        "/styles/styles.css": () => new Response(Bun.file("./styles/styles.css")),
        "/styles/network.js": () => new Response(Bun.file("./styles/network.js")),
        "/styles/images/favicon.svg": () => new Response(Bun.file("./styles/images/favicon.svg")),
    },
    fetch() {
        return new Response("Not found", { status: 404 });
    },
});

console.log(`Homepage preview at ${server.url}`);
