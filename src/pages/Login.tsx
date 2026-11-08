import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { bloomCss, bloomBody } from '../data/bloomLogin';

const employeeSection = `      <section id="employee" class="switch-view">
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
      </section>`;

const modifiedBody = bloomBody
  .replace(
    '<div class="below">Sudah punya akun? <button class="text-button" type="button" data-show="login">Login</button></div>',
    '<div class="below">Sudah punya akun? <button class="text-button" type="button" data-show="login">Login</button> · Daftar karyawan? <button class="text-button" type="button" data-show="employee">Karyawan</button></div>'
  )
  .replace(
    '<div class="below">Belum punya akun? <button class="text-button" type="button" data-show="signup">Sign Up</button></div>',
    '<div class="below">Belum punya akun? <button class="text-button" type="button" data-show="signup">Sign Up</button> · Daftar karyawan? <button class="text-button" type="button" data-show="employee">Karyawan</button></div>'
  )
  .replace(
    '      </section>\n\n      <section id="login" class="switch-view">',
    '      </section>\n\n' + employeeSection + '\n\n      <section id="login" class="switch-view">'
  );

export default function Login() {
  const navigate = useNavigate();
  const { login, registerCompany, registerEmployee } = useAuth();

  useEffect(() => {
    const root = document;
    const views = [...root.querySelectorAll('.switch-view')] as HTMLElement[];
    const message = root.getElementById('message') as HTMLElement | null;
    const scene = root.querySelector('.scene') as HTMLElement | null;

    // Replace plant SVG with image
    const plantSvg = root.querySelector('.plant') as HTMLElement | null;
    if (plantSvg) {
      const img = document.createElement('img');
      img.src = '/login-plant.png';
      img.alt = 'Ilustrasi login';
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;position:relative;z-index:1;';
      plantSvg.replaceWith(img);
    }

    const showView = (name: string) => {
      views.forEach((v) => v.classList.toggle('active', v.id === name));
      if (scene) scene.classList.toggle('login-mode', name === 'login');
      if (message) message.textContent = '';
    };

    const clickHandlers: Array<[HTMLElement, () => void]> = [];
    root.querySelectorAll('[data-show]').forEach((btn) => {
      const el = btn as HTMLElement;
      const h = () => showView(el.dataset.show || 'signup');
      el.addEventListener('click', h);
      clickHandlers.push([el, h]);
    });

    const forgot = root.getElementById('forgot');
    const forgotH = () => { if (message) message.textContent = 'Fitur reset password perlu dihubungkan ke backend atau layanan email.'; };
    if (forgot) forgot.addEventListener('click', forgotH);

    const submitHandlers: Array<[HTMLFormElement, (e: Event) => void]> = [];
    root.querySelectorAll('form[data-form]').forEach((form) => {
      const f = form as HTMLFormElement;
      const h = async (e: Event) => {
        e.preventDefault();
        const type = f.dataset.form;
        const get = (name: string) => (f.querySelector(`[name="${name}"]`) as HTMLInputElement | null)?.value?.trim() || '';
        if (message) message.textContent = '';
        if (type === 'login') {
          const email = get('email');
          const password = get('password');
          if (!email || !password) { if (message) message.textContent = 'Email dan password wajib diisi.'; return; }
          try { await login(email, password); navigate('/'); }
          catch (err) { if (message) message.textContent = err instanceof Error ? err.message : 'Email atau password salah.'; }
        } else if (type === 'signup') {
          const name = get('name');
          const companyName = get('companyName');
          const email = get('email');
          const password = get('password');
          if (!name || !companyName || !email || !password) { if (message) message.textContent = 'Semua field wajib diisi.'; return; }
          if (password.length < 8) { if (message) message.textContent = 'Password minimal 8 karakter.'; return; }
          try { await registerCompany({ adminName: name, companyName, email, password }); navigate('/'); }
          catch (err) { if (message) message.textContent = err instanceof Error ? err.message : 'Gagal mendaftar.'; }
        } else if (type === 'employee') {
          const companyCode = get('companyCode');
          const name = get('name');
          const email = get('email');
          const password = get('password');
          if (!companyCode || !name || !email || !password) { if (message) message.textContent = 'Semua field wajib diisi.'; return; }
          if (password.length < 8) { if (message) message.textContent = 'Password minimal 8 karakter.'; return; }
          try { await registerEmployee({ companyCode, name, email, password }); navigate('/'); }
          catch (err) { if (message) message.textContent = err instanceof Error ? err.message : 'Gagal mendaftar sebagai karyawan.'; }
        }
      };
      f.addEventListener('submit', h);
      submitHandlers.push([f, h]);
    });

    return () => {
      clickHandlers.forEach(([el, h]) => el.removeEventListener('click', h));
      submitHandlers.forEach(([f, h]) => f.removeEventListener('submit', h));
      if (forgot) forgot.removeEventListener('click', forgotH);
    };
  }, [login, registerCompany, registerEmployee, navigate]);

  return (
    <>
      <style>{bloomCss + '\n.scene { margin-left: auto; margin-right: auto; }'}</style>
      <div dangerouslySetInnerHTML={{ __html: modifiedBody }} />
    </>
  );
}