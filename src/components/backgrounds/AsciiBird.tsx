"use client";
import { useEffect, useRef } from "react";

/**
 * ASCII Bird — a hummingbird hovering in place, printed in Braille dots on a
 * fixed grid, in a six-second loop.
 *
 * Pure canvas 2D. Runs only while on screen and holds a still frame under
 * prefers-reduced-motion.
 */
export default function AsciiBird({ className = "", scale = 1 }: {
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
    return <canvas ref={ref} width={1920} height={1080} className={className} aria-hidden="true" style={{ display: "block", width: "100%", height: "auto", aspectRatio: "16/9", background: "white" }}/>;
}
function createRenderer(canvas: HTMLCanvasElement, scale: number) {
    const out = canvas.getContext("2d")!;
    const mask = document.createElement("canvas");
    mask.width = 960;
    mask.height = 540;
    const c = mask.getContext("2d", { willReadFrequently: true })!;
    const { sin, cos, PI } = Math, T = 2 * PI;
    function col(v: number) { return 'rgb(' + [v, v, v].join(',') + ')'; }
    function paint(path: string, fill: number | CanvasGradient, width = 0) {
        const shape = new Path2D(path), color = typeof fill === "number" ? col(fill) : fill;
        if (width) {
            c.strokeStyle = color;
            c.lineWidth = width;
            c.lineCap = "round";
            c.stroke(shape);
        }
        else {
            c.fillStyle = color;
            c.fill(shape);
        }
    }
    function shade(x: number, y: number, X: number, Y: number, ...tones: number[]) {
        const g = c.createLinearGradient(x, y, X, Y);
        tones.forEach((v, i) => g.addColorStop(i / (tones.length - 1), col(v)));
        return g;
    }
    function spot(x: number, y: number, w: number, h: number, v: number, angle = 0) {
        c.fillStyle = col(v);
        c.beginPath();
        c.ellipse(x, y, w, h, angle, 0, T);
        c.fill();
    }
    function scene(q: number) {
        const beat = q * 12;
        c.translate(464 + 25 * sin(q) + 12 * sin(2 * q), 278 + 13 * cos(2 * q) + 3 * cos(beat));
        c.rotate(-.06 * sin(2 * q));
        function wing(far: boolean) {
            c.save();
            c.translate(far ? 45 : 15, far ? -26 : -8);
            const phase = beat + (far ? .37 : 0), lift = .5 + .5 * cos(phase);
            c.rotate((far ? 1.28 : 1.57) * lift - (far ? .26 : .87) + .12 * sin(phase));
            c.scale(far ? .77 : .94, .48 + .52 * lift);
            for (let i = 0; i < 14; i++) {
                c.save();
                c.rotate(-i * .061 + .16 * sin(phase - i * .13));
                const length = 286 - 8 * i - .41 * i * i;
                c.scale(length / 280, 1);
                paint('M0 0 Q-161 -67 -280 -21 Q-235 -2 -114 9 Q-38 20 0 0', shade(0, -30, 0, 10, far ? 128 : 186, far ? 64 : 94, far ? 29 : 41));
                paint('M-35 -4 Q-145 -23 -273 -21', far ? 85 : 154, 2.5);
                c.restore();
            }
            paint('M10 6 Q-46 -38 -161 -29 Q-124 4 -116 58 Q-80 79 -30 38Z', shade(-20, -28, -101, 50, 171, 97, 51));
            c.restore();
        }
        wing(true);
        c.save();
        c.translate(-100, 70);
        c.rotate(-.49 + .09 * sin(2 * q));
        for (let i = -3; i <= 3; i++) {
            c.save();
            c.rotate(i * (.045 + .023 * sin(q)));
            c.scale(1 - .075 * Math.abs(i), 1);
            paint('M10 0 Q-96 -25 -187 -7 Q-198 7 -176 12 Q-68 20 10 0', shade(-200, 0, 0, 0, 190, 95, 63));
            paint('M-191 1 L-22 0', 37, 3);
            c.restore();
        }
        c.restore();
        paint('M-154 104 Q-81 14 -40 -15 Q8 -52 55 -61 Q91 -119 145 -92 Q173 -78 174 -46 Q157 -34 145 -3 Q132 44 54 61 Q-32 73 -154 104', shade(0, -90, 43, 60, 201, 109, 78, 27));
        paint('M143 -62 Q211 -72 349 -65 Q247 -62 157 -48Z', 221);
        paint('M45 -46 Q88 -106 146 -88 Q170 -76 173 -53 Q110 -63 45 -46', 171);
        paint('M62 -40 Q125 -72 165 -45 Q131 -30 62 -40', 65);
        spot(128, -58, 18, 17, 0);
        spot(129, -58, 12, 12, 255);
        spot(132, -62, 3, 3, 0);
        paint('M96 -25 Q120 -20 151 -30 Q138 15 87 29 Q103 -4 96 -25', shade(100, -22, 115, 26, 189, 113, 53));
        wing(false);
    }
    // A fixed two-by-four Braille dot grid with stable thresholds.
    const dots = new Float32Array(960 * 540);
    let seed = 2817;
    for (let i = 0; i < dots.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        dots[i] = seed / 4294967296;
    }
    return (time: number) => {
        c.fillStyle = 'black';
        c.fillRect(0, 0, 960, 540);
        c.save();
        c.translate(480, 270);
        c.scale(scale, scale);
        c.translate(-480, -270);
        scene(time * T / 6);
        c.restore();
        const data = c.getImageData(0, 0, 960, 540).data;
        out.fillStyle = 'white';
        out.fillRect(0, 0, 1920, 1080);
        out.fillStyle = '#111';
        out.beginPath();
        for (let row = 0; row < 144; row++)
            for (let column = 0; column < 240; column++) {
                const x = column * 4 + 1 + (column % 2 ? -.7 : 0), y = row * 3.75 + 1 + (row % 4) * (-.54);
                const index = Math.round(y) * 960 + Math.round(x), i = 4 * index;
                const value = (data[i] * 2 + data[i + 4] + data[i + 3840]) / 4;
                if (value <= 0)
                    continue;
                const coverage = Math.min(1, value / 163);
                const opacity = Math.min(1, Math.max(0, (coverage - dots[index]) * 4 + .5));
                if (opacity < .035)
                    continue;
                const r = (1.72 + coverage * .63) * Math.sqrt(opacity);
                out.moveTo(x * 2 + r, y * 2);
                out.arc(x * 2, y * 2, r, 0, T);
            }
        out.fill();
    };
}
