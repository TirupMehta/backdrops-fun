"use client";

import Link from "next/link";
import ChromeText from "@/components/ui/ChromeText";
import Logo from "@/components/ui/Logo";
import { COFFEE_LINK } from "@/lib/sponsors";

const css = `
.bd-footer,.bd-footer *{box-sizing:border-box}
.bd-footer{position:relative;z-index:45;padding:max(4%,56px) 4.5% 2.5%;background:#0c0f12;color:#b1b5bc;font:400 clamp(14px,1.12vw,20px)/1.45 "Helvetica Neue",Arial,sans-serif;letter-spacing:-.022em}
.bd-footer .bd-row{display:grid;grid-template-columns:1fr auto 1fr;align-items:start}
.bd-footer .bd-row>:last-child{justify-self:end}
.bd-footer nav{display:grid;justify-items:start;gap:.65em}
.bd-footer a,.bd-footer button{color:inherit;text-decoration:none;transition:color .2s,transform .2s}
.bd-footer a:hover,.bd-footer button:hover{color:white;transform:translateY(-2px)}
.bd-footer strong,.bd-footer .bd-brand{color:#fafafa;font-weight:500}
.bd-footer .bd-brand{font-size:1.48em;letter-spacing:-.055em;font-weight:600}
.bd-footer .bd-meta{margin:clamp(40px,4.5%,80px) 0 clamp(32px,3.5%,64px);align-items:center;font-size:.94em}
.bd-footer button{background:none;border:0;font:inherit;font-size:1.65em;width:44px;height:44px;cursor:pointer;color:white}
.bd-footer canvas{display:block;width:102%;max-width:none;margin-left:-1%;height:auto;aspect-ratio:1000/245}
.bd-footer .bd-legal{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:.2em 1.4em}
.bd-footer .bd-brand,.bd-footer .bd-git{display:flex;align-items:center;gap:.44em}
@media(pointer:coarse){
.bd-footer nav{gap:0}
.bd-footer nav strong{margin-bottom:.4em}
.bd-footer nav a{display:flex;align-items:center;min-height:40px}
.bd-footer .bd-legal{align-items:center}
.bd-footer .bd-legal a{display:flex;align-items:center;min-height:40px}
}
@media(max-width:580px){
.bd-footer{padding:32px 5% 18px}
.bd-footer .bd-top{grid-template-columns:1fr 1fr;row-gap:30px}
.bd-footer .bd-brand{grid-area:1/1/2/3;justify-self:start!important}
.bd-footer .bd-meta{font-size:12px;margin:12% 0 10%}
.bd-footer .bd-meta strong{display:block}
}`;

type Props = { libraryHref?: string; sponsorHref?: string; githubHref?: string };

export default function SiteFooter({
  libraryHref = "/",
  sponsorHref = "/sponsor",
  githubHref = "https://github.com/palakonweb",
}: Props) {
  return (
    <footer className="bd-footer">
      <style>{css}</style>
      <div className="bd-row bd-top">
        <nav aria-label="Explore">
          <strong>Explore</strong>
          <Link href={libraryHref}>Library</Link>
          <Link href="/backgrounds/3d">3D Backgrounds</Link>
          <Link href="/backgrounds/three-js">Three.js Backgrounds</Link>
          <Link href="/backgrounds/wallpapers">3D Wallpapers</Link>
          <Link href="/pricing">Open Source</Link>
          <Link href={sponsorHref}>Sponsor ↗</Link>
        </nav>
        <nav aria-label="Connect">
          <strong>Connect</strong>
          <a className="bd-git" href={githubHref}>
            <svg width="1.25em" height="1.25em" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.65 7.65 0 018 3.86c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8Z" />
            </svg>
            GitHub
          </a>
          <a href={COFFEE_LINK} target="_blank" rel="noopener noreferrer">
            Buy me a coffee ↗
          </a>
        </nav>
        <Link className="bd-brand" href="/">
          <Logo />
          Backdrops
        </Link>
      </div>
      <div className="bd-row bd-meta">
        <span>
          Backdrops by <strong>palakonweb</strong>
        </span>
        <button
          type="button"
          aria-label="Back to top"
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
            })
          }
        >
          ↑
        </button>
        <span className="bd-legal">
          <span>© 2026 Backdrops</span>
          <Link href="/privacy">Privacy Policy</Link>
        </span>
      </div>
      <ChromeText word="Backdrops" />
    </footer>
  );
}
