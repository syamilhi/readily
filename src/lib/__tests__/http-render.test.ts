import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';

const PORT = 3291;
const BASE_URL = `http://127.0.0.1:${PORT}`;

async function waitForServer(url: string, timeoutMs = 15000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Server still booting
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for Next.js server at ${url}`);
}

describe('Next.js Production HTTP & Semantic HTML Audit', () => {
  let serverProc: ChildProcess | null = null;

  before(async () => {
    serverProc = spawn(
      process.execPath,
      ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT), '-H', '127.0.0.1'],
      {
        stdio: 'ignore',
        env: { ...process.env, NODE_ENV: 'production' },
      }
    );
    await waitForServer(BASE_URL);
  });

  after(() => {
    if (serverProc && !serverProc.killed) {
      serverProc.kill('SIGTERM');
    }
  });

  it('renders all primary routes with semantic landmarks, color-scheme meta, and single <h1>', async () => {
    const routes = [
      '/',
      '/login',
      '/register',
      '/post-competition',
      '/create',
      '/my-pods',
      '/profile',
      '/competitions/comp-gdg',
      '/competitions/comp-fintech',
      '/competitions/unknown-comp',
      '/pods/pod-gdg',
      '/pods/pod-fintech',
      '/pods/pod-edge-ai',
      '/pods/pod-transit',
      '/pods/pod-health',
      '/pods/pod-climate-pitch',
      '/pods/unknown-pod-id',
    ];

    for (const route of routes) {
      const res = await fetch(`${BASE_URL}${route}`);
      assert.equal(res.status, 200, `Expected 200 for ${route}`);
      const html = await res.text();

      assert.match(
        html,
        /<meta[^>]+name="color-scheme"[^>]+content="light dark"/,
        `Missing color-scheme meta on ${route}`
      );
      assert.match(html, /<header\b/, `Missing <header> landmark on ${route}`);
      assert.match(
        html,
        /<nav[^>]+aria-label="Primary"/,
        `Missing Primary <nav> on ${route}`
      );
      assert.match(html, /<main\b/, `Missing <main> landmark on ${route}`);
      assert.match(
        html,
        /Skip to content/,
        `Missing skip link on ${route}`
      );

      const h1Matches = html.match(/<h1\b/g) ?? [];
      assert.equal(
        h1Matches.length,
        1,
        `Expected exactly 1 <h1> on ${route}, found ${h1Matches.length}`
      );
    }
  });

  it('renders Competitions Directory, Competition Lobby, and sidebar links cleanly', async () => {
    const html = await (await fetch(`${BASE_URL}/`)).text();
    assert.match(html, /<search\b/);
    assert.match(html, /New Pod/);
    assert.match(html, /Post Competition/);
    assert.match(html, /Competitions/);
    assert.match(html, /GDG Hackfest 2026/);
    assert.match(html, /Open lobby/);
    assert.equal(html.includes('role="tablist"'), false);
    assert.match(html, /Open Pods/);
    assert.match(html, /My Pods/);
    assert.match(html, /History/);
    assert.match(html, /Completed Pods/);

    const compLobbyHtml = await (
      await fetch(`${BASE_URL}/competitions/comp-gdg`)
    ).text();
    assert.match(compLobbyHtml, /GDG Hackfest 2026/);
    assert.match(compLobbyHtml, /Host a Pod/);
    assert.match(compLobbyHtml, /Official site/);
    assert.match(compLobbyHtml, /Review \(3\)/);

    const fintechLobbyHtml = await (
      await fetch(`${BASE_URL}/competitions/comp-fintech`)
    ).text();
    assert.match(fintechLobbyHtml, /View details/);

    const communityPodHtml = await (
      await fetch(`${BASE_URL}/pods/pod-climate-pitch`)
    ).text();
    assert.match(communityPodHtml, /Bandung Climate Pitch Night/);
    assert.match(communityPodHtml, /Open Pods/);

    const postCompHtml = await (
      await fetch(`${BASE_URL}/post-competition`)
    ).text();
    assert.match(postCompHtml, /Post competition/);
    assert.match(postCompHtml, /aria-label="Organizer verification"/);
    assert.match(postCompHtml, /Official contact email/);

    const loginHtml = await (await fetch(`${BASE_URL}/login`)).text();
    assert.match(loginHtml, /autocomplete="username"/i);
    assert.match(loginHtml, /autocomplete="current-password"/i);

    const registerHtml = await (await fetch(`${BASE_URL}/register`)).text();
    assert.match(registerHtml, /autocomplete="username"/i);
    assert.match(registerHtml, /autocomplete="new-password"/i);
    assert.match(registerHtml, /aria-label="Vetting progression"/);
    assert.match(registerHtml, /Institutional email/);
    assert.match(registerHtml, /Send OTP/);
    assert.match(registerHtml, /Confirm password/);
    assert.match(registerHtml, /CV \/ LinkedIn/);
    assert.equal(registerHtml.includes('Vetting requirements'), false);
  });

  it('enforces Gated Channel privacy in rendered HTML until LAUNCHED', async () => {
    const recruitingGdg = await (await fetch(`${BASE_URL}/pods/pod-gdg`)).text();
    assert.equal(
      recruitingGdg.includes('https://discord.gg/readily-gdg-triage'),
      false,
      'Recruiting pod must not leak handoffLink in HTML'
    );

    const verifyingEdge = await (
      await fetch(`${BASE_URL}/pods/pod-edge-ai`)
    ).text();
    assert.equal(
      verifyingEdge.includes('https://discord.gg/readily-edge-vlm'),
      false,
      'Verifying pod must not leak handoffLink before all members confirm ready'
    );

    const launchedTransit = await (
      await fetch(`${BASE_URL}/pods/pod-transit`)
    ).text();
    assert.equal(
      launchedTransit.includes('https://discord.gg/readily-shuttle-pwa'),
      true,
      'Launched pod should unlock handoffLink for locked member Nadia'
    );
  });
});
