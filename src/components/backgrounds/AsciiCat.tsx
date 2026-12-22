"use client";
import { useEffect, useRef } from "react";

/**
 * ASCII Cat — a cat drawn in horizontal ink dashes that blinks, swishes its
 * tail and lifts a paw, in a six-second loop.
 *
 * Pure canvas 2D. Runs only while on screen and holds a still frame under
 * prefers-reduced-motion.
 */
export default function AsciiCat({ className = "", scale = 1.32 }: {
    className?: string;
    scale?: number;
}) {
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const canvas = ref.current;
        if (!canvas)
            return;
        const render = createRenderer(canvas, scale);
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
        let id = 0, start = performance.now(), last = -Infinity, visible = true;
        function tick(now: number) {
            if (now - last >= 1000 / 60 - 1) {
                render((now - start) / 1000);
                last = now;
            }
            id = requestAnimationFrame(tick);
        }
        function reset() {
            cancelAnimationFrame(id);
            start = performance.now();
            last = -Infinity;
            if (reduce.matches)
                render(0);
            else if (visible)
                tick(start);
        }
        reset();
        const seen = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting === visible)
                return;
            visible = entry.isIntersecting;
            reset();
        });
        seen.observe(canvas);
        reduce.addEventListener("change", reset);
        return () => { cancelAnimationFrame(id); seen.disconnect(); reduce.removeEventListener("change", reset); };
    }, [scale]);
    return <canvas ref={ref} width={1920} height={1080} className={className} aria-hidden="true" style={{ display: "block", width: "100%", height: "auto", aspectRatio: "16/9", background: "#f1f2ef" }}/>;
}
function createRenderer(canvas: HTMLCanvasElement, scale: number) {
    const out = canvas.getContext("2d")!;
    const mask = document.createElement("canvas");
    mask.width = 960;
    mask.height = 540;
    const c = mask.getContext("2d", { willReadFrequently: true })!;
    const { sin, cos, PI } = Math, T = 2 * PI;
    function col(v: number) { return 'rgb(' + [v, v, v].join(',') + ')'; }
    function e(x: number, y: number, w: number, h: number, v: number, a = 0) { c.beginPath(); c.ellipse(x, y, w, h, a, 0, T); c.fillStyle = col(v); c.fill(); }
    function p(d: string, v: number, s = 0) { const path = new Path2D(d); if (s) {
        c.lineWidth = s;
        c.lineCap = 'round';
        c.strokeStyle = col(v);
        c.stroke(path);
    }
    else {
        c.fillStyle = col(v);
        c.fill(path);
    } }
    function segment(x: number, y: number, r: number, X: number, Y: number, R: number, v: number) {
        const a = Math.atan2(Y - y, X - x), u = sin(a), b = -cos(a);
        p('M' + [x + r * u, y + r * b] + 'L' + [X + R * u, Y + R * b] + 'L' + [X - R * u, Y - R * b] + 'L' + [x - r * u, y - r * b] + 'Z', v);
        e(x, y, r, r, v);
        e(X, Y, R, R, v);
    }
    // Draw each joint and facial feature into the grayscale mask.
    function cat(t: number) {
        const q = t * T / 6, w = sin(q * 2), bl = Math.max(0, ...[1.1, 1.49, 4.26].map(k => 1 - Math.abs(t - k) / .145)), lift = Math.pow((1 - cos(q)) / 2, 5);
        e(711, 446, 191, 8, 38);
        e(686, 442, 122, 5, 109);
        let x = 743, y = 334;
        for (let j = 1; j <= 48; j++) {
            const u = j / 48, a = .17 + 2.45 * u + .65 * sin(q * 2 - u * 2) * u + .39 * sin(q * 3) * u * u, X = x + 4.9 * cos(a), Y = y - 4.9 * sin(a);
            segment(x, y, 15 + 6 * u, X, Y, 15 + 6 * u, j > 36 ? 138 : 84);
            x = X;
            y = Y;
        }
        function paw(x: number, y: number, X: number, Y: number, v: number) { segment(x, y, 23, X, Y - 9, 15, v); e(X - 4, Y - 7, 20, 12, v); e(X - 5, Y + 1, 18, 4, v + 68); }
        paw(595, 347, 590, 437, 105);
        paw(704, 348, 692, 434, 142);
        e(670, 336, 111, 65 + 2 * w, 71);
        e(711, 369, 62, 31, 105);
        paw(749, 351, 746, 441, 103);
        e(738, 345, 41, 43, 84);
        e(607, 330, 69, 66, 75);
        const Y = 444 - 80 * lift, X = 645 - 120 * lift;
        segment(646, 349, 29, 646 - 58 * lift, 392 - 12 * lift, 20, 94);
        paw(646 - 58 * lift, 392 - 12 * lift, X, Y, 88 + 68 * lift);
        e(596, 307, 96, 34, 119);
        c.save();
        c.translate(586 + 3 * sin(q), 239 + 2 * w - 6 * lift);
        c.rotate(.035 * sin(q) - .09 * lift);
        for (const side of [-1, 1]) {
            c.save();
            c.scale(side, 1);
            c.translate(79, -52);
            c.rotate(.09 * w + side * .12 * Math.pow(Math.max(0, sin(5 * q)), 12));
            p('M-50 -10 Q-11 -55 20 -68 Q34 -72 34 33Z', 73);
            p('M-24 -13 L20 -53 L24 2Z', 155);
            c.restore();
        }
        e(0, 0, 122, 94, 69);
        e(0, 21, 127, 76, 69);
        p('M-123 35 Q-134 -68 -37 -88 Q10 -102 61 -81 Q-74 -67 -123 35', 32);
        e(48, 57, 58, 29, 83);
        for (const i of [-1, 1]) {
            const a = -15 + i * 51 + 4 * sin(q), b = -2 + 2 * i;
            if (bl < .78) {
                e(a, b, 14, 18 * (1 - bl), 254);
                if (bl < .35)
                    e(a - 5, b - 8, 4, 4, 36);
            }
            else
                p('M' + [a - 15, b] + 'q15 9 30 0', 255, 6);
            for (let j = 0; j < 2; j++)
                p('M' + [i * 85, 25 + j * 10] + 'l' + [i * 61, j * 12 - 6], 117, 3);
        }
        p('M-25 12 L-6 12 L-16 22Z', 255);
        p('M-31 26 Q-24 32 -16 22 Q-9 32 -1 26', 213, 4);
        c.restore();
    }
    return (t: number) => {
        c.fillStyle = 'black';
        c.fillRect(0, 0, 960, 540);
        c.save();
        c.translate(594, 270);
        c.scale(scale, scale);
        c.translate(-660, -280);
        cat(t % 6);
        c.restore();
        // Sample the mask on a fixed grid to keep the scanlines stationary.
        const data = c.getImageData(0, 0, 960, 540).data;
        out.fillStyle = '#f1f2ef';
        out.fillRect(0, 0, 1920, 1080);
        out.fillStyle = '#101110';
        out.font = 'bold 14px monospace';
        for (let y = 3; y < 538; y += 6)
            for (let x = 2; x < 960; x += 5) {
                const i = (y * 960 + x) * 4, v = (data[i] + data[i - 7688] + data[i + 7688] + data[i + 7672] + data[i - 7672]) / 5;
                if (v < 10)
                    continue;
                const a = x * 2 - 4, b = y * 2;
                if (v > 176) {
                    out.fillRect(a, b - 5, 10, 10);
                    if (v < 232)
                        out.fillText('#', a, b + 5);
                }
                else if (v > 125) {
                    out.fillRect(a, b - 3, 10, 2);
                    out.fillRect(a, b + 1, 10, 2);
                }
                else if (v < 27) {
                    out.fillRect(a + 3, b, 3, 2);
                }
                else {
                    const h = v / 32;
                    out.fillRect(a, b - 1, 10, h);
                }
            }
    };
}
