import{l as e}from"./api-Bzfpf6X_.js";import{B as t}from"./vendor-ui-CACLE1um.js";import{t as n}from"./jsx-runtime-BQx-GsmP.js";import{i as r,o as i}from"./index-92VGrLLN.js";var a=e(t(),1),o=`
  :root {
    --ink: #21152e;
    --muted: #6e5575;
    --pink: #efc5e7;
    --lavender: #c6a0ce;
    --deep: #100d29;
    --glass: rgba(255, 235, 250, .25);
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; display: grid; place-items: center;
    padding: 28px; color: var(--ink);
    font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    background:
      radial-gradient(ellipse at 45% 45%, rgba(255, 222, 251, .95) 0%, rgba(232, 186, 224, .65) 34%, transparent 65%),
      linear-gradient(112deg, #b98db7 0%, #f1c9e9 49%, #777087 100%);
    overflow-x: hidden;
  }
  body::before, body::after {
    content: ""; position: fixed; border-radius: 50%; filter: blur(70px);
    pointer-events: none; opacity: .55;
  }
  body::before { width: 320px; height: 320px; background: #ffddf5; left: -110px; top: 8%; }
  body::after { width: 300px; height: 300px; background: #33305a; right: -130px; bottom: -60px; }
  .scene {
    width: min(100%, 940px); min-height: 500px; position: relative;
    display: flex; align-items: center; padding: 36px 0;
    isolation: isolate;
  }
  .panel, .art {
    transition: left .82s cubic-bezier(.22,.72,.18,1),
                margin .82s cubic-bezier(.22,.72,.18,1),
                transform .82s cubic-bezier(.22,.72,.18,1),
                border-radius .6s ease,
                box-shadow .6s ease;
  }
  .form-wrap {
    transition: margin .82s cubic-bezier(.22,.72,.18,1),
                opacity .28s ease;
  }
  .panel {
    transition: margin .78s cubic-bezier(.2,.75,.25,1),
                background .5s ease,
                box-shadow .5s ease;
  }
  .scene.login-mode .panel {
    margin-left: auto;
    margin-right: 0;
  }
  .scene.login-mode .form-wrap {
    margin-left: 14%;
    margin-right: auto;
  }
  .scene.login-mode .art {
    left: 0;
    right: auto;
    transform: translateY(-50%) rotate(-1deg) scale(1.015);
  }
  .scene:not(.login-mode) .art {
    left: 60%;
    right: auto;
    transform: translateY(-50%) rotate(0deg) scale(1);
  }
  .scene.login-mode .art::before {
    border-radius: 26px;
  }
  .panel {
    position: relative; z-index: 1; width: 62%; min-height: 340px;
    padding: 38px 38px 30px 58px; border: 1px solid rgba(255,255,255,.38);
    border-radius: 28px; background: var(--glass);
    box-shadow: 0 24px 55px rgba(49, 22, 59, .16), inset 0 1px 0 rgba(255,255,255,.18);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
  }
  .form-wrap { max-width: 340px; margin-left: auto; margin-right: 14%; }
  .eyebrow { text-transform: uppercase; letter-spacing: .24em; font-size: .67rem; font-weight: 800; color: #785681; }
  h1 { font-size: clamp(1.8rem, 4vw, 2.45rem); line-height: 1.1; margin: 10px 0 8px; letter-spacing: -.045em; }
  .intro { font-size: .86rem; color: #705778; margin: 0 0 25px; }
  .field { margin: 0 0 17px; }
  label { display: block; font-size: .76rem; font-weight: 650; margin-bottom: 7px; color: #33213b; }
  .input-shell { position: relative; }
  .input-shell svg { width: 17px; height: 17px; position: absolute; right: 2px; top: 10px; stroke: #4d3157; fill: none; stroke-width: 1.8; }
  input {
    display: block; width: 100%; border: 0; border-bottom: 1px solid rgba(63, 39, 72, .48);
    background: transparent; padding: 9px 27px 10px 0; outline: none; color: #24152d; font: inherit; font-size: .87rem;
    transition: border-color .2s, box-shadow .2s;
  }
  input::placeholder { color: rgba(57, 35, 64, .52); }
  input:focus { border-color: #55265f; box-shadow: 0 2px 0 #55265f; }
  .submit {
    width: 100%; border: 0; border-radius: 999px; margin-top: 3px; padding: 12px 18px;
    color: #fff; font-weight: 750; font-size: .88rem; letter-spacing: .01em; cursor: pointer;
    background: linear-gradient(110deg, #24152f, #58345f 55%, #1c1429);
    box-shadow: 0 8px 18px rgba(40, 19, 48, .22); transition: transform .18s, box-shadow .18s;
  }
  .submit:hover { transform: translateY(-2px); box-shadow: 0 12px 24px rgba(40, 19, 48, .28); }
  .submit:active { transform: translateY(0); }
  .below { display: flex; justify-content: center; align-items: center; gap: 5px; margin-top: 20px; font-size: .74rem; color: #604568; }
  .text-button { border: 0; padding: 2px; color: #2b1935; background: none; cursor: pointer; font: inherit; font-weight: 800; }
  .text-button:hover { text-decoration: underline; }
  .forgot { display: block; margin: 15px auto 0; font-size: .72rem; }
  .message { min-height: 18px; margin-top: 12px; text-align: center; font-size: .76rem; color: #44214d; }
  .art {
    position: absolute; z-index: 2; left: 60%; right: auto; top: 50%; transform: translateY(-50%);
    width: 40%; aspect-ratio: .88; max-height: 430px; border-radius: 42px;
    background: radial-gradient(ellipse at 50% 80%, #4e365f 0%, #19132f 48%, #0d0c25 100%);
    overflow: hidden; box-shadow: 0 24px 45px rgba(25, 12, 36, .26);
    display: grid; place-items: center;
  }
  .art::before { content: ""; position: absolute; inset: 12px; border: 1px solid rgba(244,205,247,.12); border-radius: 32px; }
  .plant { width: 100%; height: 100%; position: relative; z-index: 1; }
  .spark { fill: #f8d7f5; opacity: .85; }
  .switch-view { display: none; }
  .switch-view.active { display: block; animation: form-arrive .42s cubic-bezier(.2,.75,.25,1) both; }
  @keyframes form-arrive {
    from { opacity: 0; transform: translateY(10px) scale(.985); filter: blur(2px); }
    to   { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
  }
  @media (max-width: 700px) {
    body { padding: 20px; }
    .scene { min-height: auto; flex-direction: column; gap: 0; padding: 8px 0; }
    .art {
      position: relative; transform: none; top: auto; left: auto !important; right: auto !important;
      width: min(76%, 280px); max-height: none; aspect-ratio: 1 / .9;
      order: 0; margin: 0 auto -34px; border-radius: 30px;
    }
    .panel { width: 100%; min-height: 0; padding: 58px 27px 28px; border-radius: 26px; order: 1; }
    .form-wrap, .scene.login-mode .form-wrap { max-width: 390px; margin: 0 auto; }
    .scene.login-mode .panel { margin: 0; }
    .scene.login-mode .art { transform: translateY(0) rotate(-1deg); }
    .scene:not(.login-mode) .art { transform: translateY(0) rotate(0deg); }
    .intro { margin-bottom: 23px; }
  }
  @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; } }
`,s=`
<main class="scene">
  <section class="panel" aria-label="Form autentikasi">
    <div class="form-wrap">
      <section id="signup" class="switch-view active">
        <div class="eyebrow">Welcome to Bloom</div>
        <h1>Sign Up</h1>
        <p class="intro">Buat akunmu dan mulai sesuatu yang indah.</p>
        <form data-form="signup">
          <div class="field">
            <label for="signup-name">User name</label>
            <div class="input-shell"><input id="signup-name" name="name" placeholder="Nama kamu" autocomplete="username" required minlength="2" />
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.2"/><path d="M5.5 20c.3-4 2.5-6 6.5-6s6.2 2 6.5 6z"/></svg>
            </div>
          </div>
          <div class="field">
            <label for="signup-company">Nama Perusahaan</label>
            <div class="input-shell"><input id="signup-company" name="companyName" placeholder="Nama perusahaan" autocomplete="organization" required />
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.07 11h-7.25V7l-4.42 6 4.42 6v-4.5h7.25z" fill="currentColor"/></svg>
            </div>
          </div>
          <div class="field">
            <label for="signup-email">Email</label>
            <div class="input-shell"><input id="signup-email" name="email" type="email" placeholder="nama@email.com" autocomplete="email" required />
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="m4.5 7 7.5 6 7.5-6"/></svg>
            </div>
          </div>
          <div class="field">
            <label for="signup-password">Password</label>
            <div class="input-shell"><input id="signup-password" name="password" type="password" placeholder="Minimal 8 karakter" autocomplete="new-password" required minlength="8" />
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="10" width="13" height="10" rx="1.5"/><path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3M12 14v2.5"/></svg>
            </div>
          </div>
          <button class="submit" type="submit">Create Account&nbsp; ↗</button>
        </form>
        <div class="below">Sudah punya akun? <button class="text-button" type="button" data-show="login">Login</button></div>
      </section>

      <section id="login" class="switch-view">
        <div class="eyebrow">Nice to see you again</div>
        <h1>Login</h1>
        <p class="intro">Masuk kembali ke ruang kecil milikmu.</p>
        <form data-form="login">
          <div class="field">
            <label for="login-email">Email</label>
            <div class="input-shell"><input id="login-email" name="email" type="email" placeholder="nama@email.com" autocomplete="email" required />
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="m4.5 7 7.5 6 7.5-6"/></svg>
            </div>
          </div>
          <div class="field">
            <label for="login-password">Password</label>
            <div class="input-shell"><input id="login-password" name="password" type="password" placeholder="Masukkan password" autocomplete="current-password" required />
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="10" width="13" height="10" rx="1.5"/><path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3M12 14v2.5"/></svg>
            </div>
          </div>
          <button class="submit" type="submit">Login&nbsp; ↗</button>
        </form>
        <button class="text-button forgot" type="button" id="forgot">Lupa password?</button>
        <div class="below">Belum punya akun? <button class="text-button" type="button" data-show="signup">Sign Up</button></div>
      </section>
      <p class="message" id="message" role="status" aria-live="polite"></p>
    </div>
  </section>

  <aside class="art" aria-label="Ilustrasi login">
    <svg class="plant" viewBox="0 0 420 460" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="potGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#e8c3cf"/>
          <stop offset="100%" stop-color="#9a6b8a"/>
        </linearGradient>
        <linearGradient id="leafGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#c9e8f5"/>
          <stop offset="100%" stop-color="#c6a0ce"/>
        </linearGradient>
        <radialGradient id="bgGrad" cx="50%" cy="80%" r="60%">
          <stop offset="0%" stop-color="#4e365f"/>
          <stop offset="48%" stop-color="#19132f"/>
          <stop offset="100%" stop-color="#0d0c25"/>
        </radialGradient>
      </defs>
      <rect width="420" height="460" fill="url(#bgGrad)" rx="28"/>
      <rect x="12" y="12" width="396" height="436" fill="none" stroke="rgba(244,205,247,.12)" stroke-width="2" rx="24"/>
      <g transform="translate(210 190)">
        <g fill="url(#leafGrad)" stroke="#9a6b8a" stroke-width="1.4" stroke-linejoin="round">
          <path d="M -42 110 Q -58 -30 -18 -108 Q 14 -60 28 80 Q 8 120 -42 110 Z"/>
          <path d="M 42 110 Q 68 -30 28 -108 Q -6 -60 -20 80 Q 2 120 42 110 Z"/>
          <path d="M -18 110 Q -38 -40 -8 -118 Q 22 -60 38 80 Q 18 120 -18 110 Z"/>
          <path d="M 18 110 Q 38 -40 8 -118 Q -22 -60 -38 80 Q -18 120 18 110 Z"/>
          <path d="M 0 110 Q -10 -70 0 -132 Q 10 -70 0 110 Z"/>
          <path d="M -60 100 Q -78 10 -50 -80 Q -20 -50 -10 80 Q -30 120 -60 100 Z"/>
          <path d="M 60 100 Q 78 10 50 -80 Q 20 -50 10 80 Q 30 120 60 100 Z"/>
          <path d="M -80 90 Q -100 0 -70 -70 Q -40 -40 -30 80 Q -50 110 -80 90 Z"/>
          <path d="M 80 90 Q 100 0 70 -70 Q 40 -40 30 80 Q 50 110 80 90 Z"/>
          <path d="M 0 90 Q 0 -90 0 -150 Q 0 -90 0 90 Z"/>
        </g>
        <g fill="#f8d7f5" opacity=".9">
          <circle cx="-110" cy="-30" r="3"/>
          <circle cx="-102" cy="-36" r="2"/>
          <circle cx="-118" cy="-36" r="2"/>
          <circle cx="110" cy="-30" r="3"/>
          <circle cx="102" cy="-36" r="2"/>
          <circle cx="118" cy="-36" r="2"/>
        </g>
        <g transform="translate(0 120)">
          <path d="M -50 0 L -60 50 Q -50 55 50 55 L 60 50 Z" fill="url(#potGrad)" stroke="#7a4f6a" stroke-width="1.6"/>
          <path d="M -60 50 Q -70 70 -70 80 L 70 80 Q 70 70 60 50" fill="url(#potGrad)" stroke="#7a4f6a" stroke-width="1.6"/>
          <path d="M -70 80 L -60 50" stroke="rgba(0,0,0,.25)" stroke-width="2.4"/>
          <path d="M 70 80 L 60 50" stroke="rgba(0,0,0,.25)" stroke-width="2.4"/>
        </g>
      </g>
    </svg>
  </aside>
</main>

`,c=n(),l=s.replace(`<div class="below">Sudah punya akun? <button class="text-button" type="button" data-show="login">Login</button></div>`,`<div class="below">Sudah punya akun? <button class="text-button" type="button" data-show="login">Login</button> · Daftar karyawan? <button class="text-button" type="button" data-show="employee">Karyawan</button></div>`).replace(`<div class="below">Belum punya akun? <button class="text-button" type="button" data-show="signup">Sign Up</button></div>`,`<div class="below">Belum punya akun? <button class="text-button" type="button" data-show="signup">Sign Up</button> · Daftar karyawan? <button class="text-button" type="button" data-show="employee">Karyawan</button></div>`).replace(`      </section>

      <section id="login" class="switch-view">`,`      </section>

      <section id="employee" class="switch-view">
        <div class="eyebrow">Gabung ke Perusahaan</div>
        <h1>Daftar Karyawan</h1>
        <p class="intro">Masukkan kode unik perusahaan dari admin untuk bergabung.</p>
        <form data-form="employee">
          <div class="field">
            <label for="emp-code">Kode Perusahaan</label>
            <div class="input-shell"><input id="emp-code" name="companyCode" placeholder="Kode dari admin" autocomplete="off" required />
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="m4.5 7 7.5 6 7.5-6"/></svg>
            </div>
          </div>
          <div class="field">
            <label for="emp-name">Nama Lengkap</label>
            <div class="input-shell"><input id="emp-name" name="name" placeholder="Nama kamu" autocomplete="name" required minlength="2" />
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.2"/><path d="M5.5 20c.3-4 2.5-6 6.5-6s6.2 2 6.5 6z"/></svg>
            </div>
          </div>
          <div class="field">
            <label for="emp-email">Email</label>
            <div class="input-shell"><input id="emp-email" name="email" type="email" placeholder="nama@email.com" autocomplete="email" required />
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="m4.5 7 7.5 6 7.5-6"/></svg>
            </div>
          </div>
          <div class="field">
            <label for="emp-password">Password</label>
            <div class="input-shell"><input id="emp-password" name="password" type="password" placeholder="Minimal 8 karakter" autocomplete="new-password" required minlength="8" />
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="10" width="13" height="10" rx="1.5"/><path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3M12 14v2.5"/></svg>
            </div>
          </div>
          <button class="submit" type="submit">Daftar Karyawan&nbsp; ↗</button>
        </form>
        <div class="below">Daftar perusahaan baru? <button class="text-button" type="button" data-show="signup">Sign Up</button> · Sudah punya akun? <button class="text-button" type="button" data-show="login">Login</button></div>
      </section>

      <section id="login" class="switch-view">`);function u(){let e=i(),{login:t,registerCompany:n,registerEmployee:s}=r();return(0,a.useEffect)(()=>{let r=document,i=[...r.querySelectorAll(`.switch-view`)],a=r.getElementById(`message`),o=r.querySelector(`.scene`),c=r.querySelector(`.plant`);if(c){let e=document.createElement(`img`);e.src=`/login-plant.png`,e.alt=`Ilustrasi login`,e.style.cssText=`width:100%;height:100%;object-fit:cover;position:relative;z-index:1;`,c.replaceWith(e)}let l=e=>{i.forEach(t=>t.classList.toggle(`active`,t.id===e)),o&&o.classList.toggle(`login-mode`,e===`login`),a&&(a.textContent=``)},u=[];r.querySelectorAll(`[data-show]`).forEach(e=>{let t=e,n=()=>l(t.dataset.show||`signup`);t.addEventListener(`click`,n),u.push([t,n])});let d=r.getElementById(`forgot`),f=()=>{a&&(a.textContent=`Fitur reset password perlu dihubungkan ke backend atau layanan email.`)};d&&d.addEventListener(`click`,f);let p=[];return r.querySelectorAll(`form[data-form]`).forEach(r=>{let i=r,o=async r=>{r.preventDefault();let o=i.dataset.form,c=e=>i.querySelector(`[name="${e}"]`)?.value?.trim()||``;if(a&&(a.textContent=``),o===`login`){let n=c(`email`),r=c(`password`);if(!n||!r){a&&(a.textContent=`Email dan password wajib diisi.`);return}try{await t(n,r),e(`/`)}catch(e){a&&(a.textContent=e instanceof Error?e.message:`Email atau password salah.`)}}else if(o===`signup`){let t=c(`name`),r=c(`companyName`),i=c(`email`),o=c(`password`);if(!t||!r||!i||!o){a&&(a.textContent=`Semua field wajib diisi.`);return}if(o.length<8){a&&(a.textContent=`Password minimal 8 karakter.`);return}try{await n({adminName:t,companyName:r,email:i,password:o}),e(`/`)}catch(e){a&&(a.textContent=e instanceof Error?e.message:`Gagal mendaftar.`)}}else if(o===`employee`){let t=c(`companyCode`),n=c(`name`),r=c(`email`),i=c(`password`);if(!t||!n||!r||!i){a&&(a.textContent=`Semua field wajib diisi.`);return}if(i.length<8){a&&(a.textContent=`Password minimal 8 karakter.`);return}try{await s({companyCode:t,name:n,email:r,password:i}),e(`/`)}catch(e){a&&(a.textContent=e instanceof Error?e.message:`Gagal mendaftar sebagai karyawan.`)}}};i.addEventListener(`submit`,o),p.push([i,o])}),()=>{u.forEach(([e,t])=>e.removeEventListener(`click`,t)),p.forEach(([e,t])=>e.removeEventListener(`submit`,t)),d&&d.removeEventListener(`click`,f)}},[t,n,s,e]),(0,c.jsxs)(c.Fragment,{children:[(0,c.jsx)(`style`,{children:o+`
.scene { margin-left: auto; margin-right: auto; }`}),(0,c.jsx)(`div`,{dangerouslySetInnerHTML:{__html:l}})]})}export{u as default};