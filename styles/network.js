const canvas = document.querySelector(".network");
const context = canvas.getContext("2d");

if (context) {
    const masthead = canvas.closest(".masthead");
    const toggle = document.querySelector(".motion-toggle");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const points = [];
    const links = [];

    let width = 0;
    let height = 0;
    let linkGradient;
    let pointer;
    let elapsed = 0;
    let lastFrame;
    let frame;
    let inView = false;
    let paused = false;

    function buildMesh() {
        points.length = 0;
        links.length = 0;
        const columns = Math.min(32, Math.ceil(width / 56) + 2);
        const rows = Math.ceil(height / 54) + 2;

        for (let row = 0; row < rows; row++) {
            const stagger = row % 2 ? 0.5 : 0;
            const diagonal = row % 2 ? 1 : -1;
            for (let column = 0; column < columns; column++) {
                const index = points.length;
                const phase = column * 1.49 + row * 2.31;
                points.push({
                    u: (column + stagger - 0.5) / (columns - 2),
                    v: (row - 0.5) / (rows - 2),
                    phase,
                    glow: (column * 7 + row * 13) % 29 === 0,
                });

                if (column > 0) links.push([index - 1, index]);
                if (row === 0) continue;
                links.push([index - columns, index]);
                if (column + diagonal >= 0 && column + diagonal < columns) {
                    links.push([index - columns + diagonal, index]);
                }
            }
        }
    }

    function drawPointerLinks(positions) {
        if (!pointer) return;

        const bounds = canvas.getBoundingClientRect();
        const x = pointer.x - bounds.left;
        const y = pointer.y - bounds.top;
        if (x < 0 || x > width || y < 0 || y > height) return;

        const reach = Math.min(145, width * 0.26);
        const nearest = positions
            .map(point => ({ point, distance: Math.hypot(point.x - x, point.y - y) }))
            .filter(({ distance }) => distance < reach)
            .sort((a, b) => a.distance - b.distance)
            .slice(0, 6);

        context.lineWidth = 1;
        for (const { point, distance } of nearest) {
            const opacity = (1 - distance / reach) * (0.52 + 0.36 * x / width);
            context.beginPath();
            context.moveTo(x, y);
            context.lineTo(point.x, point.y);
            context.strokeStyle = `rgba(174, 246, 202, ${opacity})`;
            context.stroke();
        }

        if (nearest.length > 0) {
            context.beginPath();
            context.arc(x, y, 1.8, 0, Math.PI * 2);
            context.fillStyle = "#b5edcc";
            context.fill();
        }
    }

    function draw() {
        const time = elapsed / 5200;
        context.clearRect(0, 0, width, height);

        const positions = points.map(({ u, v, phase }) => {
            const wave = Math.sin(u * 8 + v * 3 - time) * (16 + u * 28);
            return {
                x: width * u + Math.sin(v * 6 + u * 3 + time) * 19 + Math.cos(phase + time) * 9,
                y: height * v + wave + Math.sin(phase + time * 1.2) * 10,
            };
        });

        context.beginPath();
        for (const [from, to] of links) {
            context.moveTo(positions[from].x, positions[from].y);
            context.lineTo(positions[to].x, positions[to].y);
        }
        context.strokeStyle = linkGradient;
        context.lineWidth = 0.8;
        context.stroke();

        positions.forEach(({ x, y }, index) => {
            const { u, glow, phase } = points[index];
            const emphasis = Math.max(0, Math.min(1, (u - 0.30) / 0.60));
            const radius = glow ? 2 + emphasis : 1 + emphasis * 0.45;
            if (glow) {
                context.beginPath();
                context.arc(x, y, radius * 3, 0, Math.PI * 2);
                context.fillStyle = `rgba(159, 242, 191, ${0.03 + emphasis * 0.10})`;
                context.fill();
            }
            context.beginPath();
            context.arc(x, y, radius, 0, Math.PI * 2);
            const opacity = 0.13 + emphasis * (0.45 + Math.sin(phase + time) * 0.09);
            context.fillStyle = `rgba(174, 235, 199, ${glow ? opacity + 0.19 : opacity})`;
            context.fill();
        });

        drawPointerLinks(positions);
    }

    function resize() {
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * pixelRatio);
        canvas.height = Math.round(height * pixelRatio);
        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        linkGradient = context.createLinearGradient(0, 0, width, 0);
        linkGradient.addColorStop(0, "rgba(151, 219, 185, 0.06)");
        linkGradient.addColorStop(0.38, "rgba(151, 219, 185, 0.09)");
        linkGradient.addColorStop(0.83, "rgba(151, 219, 185, 0.27)");
        linkGradient.addColorStop(1, "rgba(151, 219, 185, 0.15)");
        buildMesh();
        draw();
    }

    function animate(timestamp) {
        if (lastFrame !== undefined) elapsed += timestamp - lastFrame;
        lastFrame = timestamp;
        draw();
        frame = requestAnimationFrame(animate);
    }

    function updateAnimation() {
        toggle.hidden = reducedMotion.matches;
        toggle.textContent = paused ? "Play" : "Pause";
        toggle.setAttribute("aria-label", paused ? "Play animation" : "Pause animation");

        if (inView && !paused && !reducedMotion.matches && !document.hidden) {
            if (frame === undefined) frame = requestAnimationFrame(animate);
        } else {
            pointer = undefined;
            if (frame !== undefined) {
                cancelAnimationFrame(frame);
                frame = undefined;
                lastFrame = undefined;
                draw();
            }
        }
    }

    toggle.addEventListener("click", () => {
        paused = !paused;
        updateAnimation();
    });
    masthead.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "touch" && frame !== undefined) {
            pointer = { x: event.clientX, y: event.clientY };
        }
    }, { passive: true });
    masthead.addEventListener("pointerleave", () => { pointer = undefined; });
    reducedMotion.addEventListener("change", updateAnimation);
    document.addEventListener("visibilitychange", updateAnimation);
    new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        updateAnimation();
    }).observe(canvas);
    new ResizeObserver(resize).observe(canvas);

    resize();
    updateAnimation();
}

if ("IntersectionObserver" in window) {
    const timelineObserver = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;

            entry.target.classList.add("has-entered");
            timelineObserver.unobserve(entry.target);
        }
    }, { threshold: 0.2 });

    document.querySelectorAll(".timeline-item").forEach((item) => timelineObserver.observe(item));
}
