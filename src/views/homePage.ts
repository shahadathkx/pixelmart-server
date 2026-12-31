export const homePage = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#090d1c">
    <meta name="description" content="Discover digital goods and creative tools from independent makers on PixelMart.">
    <title>PixelMart — Find your next creative spark</title>
    <style>
      :root {
        color-scheme: dark;
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background: #090d1c;
        color: #f7f8ff;
        font-synthesis: none;
        text-rendering: optimizeLegibility;
      }

      * { box-sizing: border-box; }

      body {
        min-width: 0;
        margin: 0;
        overflow-x: hidden;
        background:
          radial-gradient(ellipse at 79% 22%, rgba(116, 79, 255, .18), transparent 35rem),
          radial-gradient(ellipse at 8% 62%, rgba(41, 183, 199, .09), transparent 28rem),
          #090d1c;
      }

      a { color: inherit; text-decoration: none; }

      .page {
        width: min(1160px, calc(100% - 48px));
        margin: 0 auto;
      }

      .nav {
        height: 92px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid rgba(255, 255, 255, .09);
      }

      .brand {
        display: inline-flex;
        align-items: center;
        gap: 11px;
        font-size: 19px;
        font-weight: 750;
        letter-spacing: -.04em;
      }

      .brand-mark {
        width: 35px;
        height: 35px;
        display: grid;
        place-items: center;
        border-radius: 12px;
        background: linear-gradient(140deg, #a18bff, #6b50f5 54%, #3fc4c6);
        box-shadow: 0 7px 25px rgba(111, 81, 249, .35);
        font-size: 19px;
        font-weight: 850;
      }

      .nav-link {
        color: #d7d9e8;
        font-size: 13px;
        font-weight: 650;
      }

      .nav-link:hover, .text-link:hover { color: #b7aaff; }

      .hero {
        min-height: 610px;
        display: grid;
        grid-template-columns: 1fr 1fr;
        align-items: center;
        gap: 42px;
        padding: 48px 0 60px;
      }

      .eyebrow {
        display: inline-flex;
        align-items: center;
        gap: 9px;
        margin-bottom: 22px;
        color: #b7aaff;
        font-size: 11px;
        font-weight: 750;
        letter-spacing: .16em;
        text-transform: uppercase;
      }

      .eyebrow::before {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #57d2be;
        box-shadow: 0 0 15px rgba(87, 210, 190, .8);
        content: "";
      }

      h1 {
        max-width: 610px;
        margin: 0;
        font-size: clamp(48px, 6.4vw, 78px);
        font-weight: 760;
        letter-spacing: -.075em;
        line-height: .99;
      }

      h1 span {
        display: block;
        background: linear-gradient(100deg, #bbaeff 5%, #8c82ff 45%, #63d7d0 100%);
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
      }

      .intro {
        max-width: 470px;
        margin: 25px 0 0;
        color: #a9aec4;
        font-size: 16px;
        line-height: 1.75;
      }

      .actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 22px;
        margin-top: 32px;
      }

      .button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        min-height: 49px;
        padding: 0 20px;
        border: 1px solid rgba(255, 255, 255, .14);
        border-radius: 13px;
        background: linear-gradient(110deg, #9b82ff, #6d59f5);
        box-shadow: 0 12px 30px rgba(103, 78, 239, .27);
        color: white;
        font-size: 13px;
        font-weight: 720;
        transition: transform .18s ease, box-shadow .18s ease;
      }

      .button:hover {
        transform: translateY(-2px);
        box-shadow: 0 16px 36px rgba(103, 78, 239, .4);
      }

      .text-link {
        color: #d7d9e8;
        font-size: 13px;
        font-weight: 650;
      }

      .showcase {
        position: relative;
        min-height: 440px;
        display: grid;
        place-items: center;
        isolation: isolate;
      }

      .halo {
        position: absolute;
        z-index: -1;
        width: 390px;
        height: 390px;
        border: 1px solid rgba(176, 157, 255, .17);
        border-radius: 50%;
        box-shadow: 0 0 100px rgba(111, 83, 242, .13), inset 0 0 80px rgba(83, 191, 207, .08);
      }

      .halo::before, .halo::after {
        position: absolute;
        border: 1px solid rgba(176, 157, 255, .1);
        border-radius: 50%;
        content: "";
      }

      .halo::before { inset: 28px; }
      .halo::after { inset: 58px; }

      .art-card {
        position: relative;
        width: min(330px, 77vw);
        padding: 14px;
        transform: rotate(-4deg);
        border: 1px solid rgba(255, 255, 255, .2);
        border-radius: 22px;
        background: linear-gradient(145deg, rgba(255, 255, 255, .15), rgba(255, 255, 255, .04));
        box-shadow: 0 34px 90px rgba(0, 0, 0, .45);
        backdrop-filter: blur(18px);
      }

      .art-window {
        position: relative;
        min-height: 290px;
        overflow: hidden;
        display: grid;
        place-items: center;
        border-radius: 14px;
        background: linear-gradient(145deg, #e6a47d 0%, #d97983 37%, #7862d7 100%);
      }

      .art-window::before {
        position: absolute;
        width: 210px;
        height: 210px;
        border-radius: 50%;
        background: linear-gradient(135deg, #ffe4a8, #ffae88 62%, #ed7fa2);
        box-shadow: 0 0 80px rgba(255, 229, 179, .38);
        content: "";
      }

      .art-window::after {
        position: absolute;
        right: -25px;
        bottom: -72px;
        left: -20px;
        height: 155px;
        border-radius: 50% 50% 0 0;
        background: linear-gradient(110deg, #27356b, #5544a1 55%, #9a5d9c);
        content: "";
      }

      .art-sun {
        position: absolute;
        z-index: 1;
        width: 82px;
        height: 82px;
        margin: 54px 0 0 88px;
        border-radius: 50%;
        background: rgba(255, 238, 199, .78);
        filter: blur(1px);
      }

      .window-label {
        position: absolute;
        z-index: 2;
        right: 16px;
        bottom: 14px;
        left: 16px;
        color: rgba(255, 255, 255, .88);
        font-size: 10px;
        font-weight: 700;
        letter-spacing: .16em;
        text-transform: uppercase;
      }

      .card-caption {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 15px 3px 4px;
      }

      .caption-title { font-size: 13px; font-weight: 700; }
      .caption-note { margin-top: 4px; color: #a9aec4; font-size: 11px; }

      .spark {
        width: 33px;
        height: 33px;
        display: grid;
        place-items: center;
        border: 1px solid rgba(255, 255, 255, .14);
        border-radius: 11px;
        color: #b7aaff;
        font-size: 18px;
      }

      .float-note {
        position: absolute;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 12px 15px;
        border: 1px solid rgba(255, 255, 255, .13);
        border-radius: 14px;
        background: rgba(20, 25, 47, .78);
        box-shadow: 0 15px 45px rgba(0, 0, 0, .25);
        color: #e7e8f4;
        font-size: 11px;
        font-weight: 650;
        backdrop-filter: blur(14px);
      }

      .float-note::before {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #61d9c7;
        box-shadow: 0 0 12px rgba(97, 217, 199, .7);
        content: "";
      }

      .note-top { top: 50px; right: 5px; }
      .note-bottom { bottom: 42px; left: 3px; }

      .discover {
        padding: 31px 0 43px;
        border-top: 1px solid rgba(255, 255, 255, .09);
      }

      .discover-head {
        display: flex;
        align-items: end;
        justify-content: space-between;
        gap: 24px;
        margin-bottom: 23px;
      }

      .discover-kicker {
        margin: 0 0 9px;
        color: #8e83de;
        font-size: 10px;
        font-weight: 750;
        letter-spacing: .15em;
        text-transform: uppercase;
      }

      h2 {
        margin: 0;
        font-size: clamp(23px, 3vw, 31px);
        letter-spacing: -.045em;
      }

      .discover-copy {
        margin: 0 0 3px;
        color: #9da3bb;
        font-size: 12px;
      }

      .tiles {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 14px;
      }

      .tile {
        min-height: 105px;
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 18px;
        border: 1px solid rgba(255, 255, 255, .09);
        border-radius: 17px;
        background: linear-gradient(140deg, rgba(255, 255, 255, .065), rgba(255, 255, 255, .025));
      }

      .tile-icon {
        width: 42px;
        height: 42px;
        flex: 0 0 42px;
        display: grid;
        place-items: center;
        border-radius: 13px;
        background: rgba(148, 127, 255, .15);
        color: #c3b6ff;
        font-size: 17px;
      }

      .tile:nth-child(2) .tile-icon { background: rgba(69, 198, 185, .13); color: #85e1d3; }
      .tile:nth-child(3) .tile-icon { background: rgba(248, 169, 123, .13); color: #ffc19c; }
      .tile strong { display: block; font-size: 13px; }
      .tile span { display: block; margin-top: 5px; color: #9da3bb; font-size: 11px; }

      footer {
        padding: 20px 0 27px;
        color: #747b94;
        font-size: 11px;
      }

      @media (max-width: 760px) {
        .page { width: min(calc(100% - 36px), 560px); }
        .nav { height: 74px; }
        .hero { grid-template-columns: 1fr; gap: 0; padding: 55px 0 37px; }
        h1 { font-size: clamp(47px, 12vw, 70px); }
        .intro { font-size: 14px; }
        .showcase { min-height: 390px; margin-top: 14px; }
        .halo { width: min(330px, calc(100vw - 56px)); height: min(330px, calc(100vw - 56px)); }
        .art-window { min-height: 255px; }
        .note-top { top: 25px; right: 0; }
        .note-bottom { bottom: 18px; left: 0; }
        .discover-head { display: block; }
        .discover-copy { margin-top: 11px; }
        .tiles { grid-template-columns: 1fr; }
        .tile { min-height: 82px; }
      }

      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; }
      }
    </style>
  </head>
  <body>
    <div class="page">
      <header class="nav">
        <a class="brand" href="/" aria-label="PixelMart home">
          <span class="brand-mark" aria-hidden="true">P</span>
          <span>pixelmart</span>
        </a>
        <a class="nav-link" href="https://pixelmart-client-ten.vercel.app">Visit marketplace <span aria-hidden="true">&rarr;</span></a>
      </header>

      <main>
        <section class="hero" aria-labelledby="hero-title">
          <div>
            <div class="eyebrow">A marketplace for makers</div>
            <h1 id="hero-title">Find your next <span>creative spark.</span></h1>
            <p class="intro">Explore digital goods, fresh ideas, and useful tools from independent creators. The next thing you make starts with what you discover.</p>
            <div class="actions">
              <a class="button" href="https://pixelmart-client-ten.vercel.app">Explore PixelMart <span aria-hidden="true">&rarr;</span></a>
              <a class="text-link" href="/api/health">API status</a>
            </div>
          </div>

          <div class="showcase" aria-hidden="true">
            <div class="halo"></div>
            <div class="float-note note-top">Made for curious minds</div>
            <div class="art-card">
              <div class="art-window">
                <div class="art-sun"></div>
                <div class="window-label">Ideas take shape here</div>
              </div>
              <div class="card-caption">
                <div>
                  <div class="caption-title">A little inspiration goes a long way</div>
                  <div class="caption-note">Find something that gets you creating</div>
                </div>
                <span class="spark">+</span>
              </div>
            </div>
            <div class="float-note note-bottom">Discover. Create. Repeat.</div>
          </div>
        </section>

        <section class="discover" aria-labelledby="discover-title">
          <div class="discover-head">
            <div>
              <p class="discover-kicker">A world of possibility</p>
              <h2 id="discover-title">Good ideas come in many forms.</h2>
            </div>
            <p class="discover-copy">Find inspiration for whatever you are making.</p>
          </div>
          <div class="tiles">
            <div class="tile">
              <span class="tile-icon" aria-hidden="true">01</span>
              <div><strong>Design &amp; graphics</strong><span>Visuals for your next big idea</span></div>
            </div>
            <div class="tile">
              <span class="tile-icon" aria-hidden="true">02</span>
              <div><strong>Templates</strong><span>A thoughtful place to start</span></div>
            </div>
            <div class="tile">
              <span class="tile-icon" aria-hidden="true">03</span>
              <div><strong>Digital tools</strong><span>Make your creative process smoother</span></div>
            </div>
          </div>
        </section>
      </main>

      <footer>PixelMart — Find something that moves you.</footer>
    </div>
  </body>
</html>`;
