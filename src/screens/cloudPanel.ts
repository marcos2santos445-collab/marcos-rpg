/**
 * Telas da nuvem (17/12/2026): o bloco "Nuvem" dos Ajustes (entrar ou criar conta com
 * e-mail e senha, estado, sincronizar, sair) e o cartão "Qual save usar?".
 */
import {
  cloudStatus,
  currentConflict,
  onCloudStatus,
  resolveConflict,
  sendPasswordReset,
  signIn,
  signOut,
  signUp,
  syncNow,
  type CloudStatus,
  type Conflict,
} from '../cloud/cloud';
import { looksLikeEmail, passwordProblem, saveSummary } from '../cloud/sync';
import { escapeHtml } from './art';

/** Entrar ou criar conta (fica enquanto o app está aberto). */
let mode: 'entrar' | 'criar' = 'entrar';
/** Conta criada esperando a confirmação do e-mail. */
let waitingConfirm: string | null = null;

export function cloudCardHtml(): string {
  return `<section class="card cloud" aria-label="Nuvem" data-cloud></section>`;
}

/** Liga o bloco da nuvem; devolve a limpeza (parar de ouvir o estado). */
export function wireCloudCard(root: HTMLElement, showToast: (msg: string) => void): () => void {
  const el = root.querySelector<HTMLElement>('[data-cloud]')!;

  function statusLine(s: CloudStatus): string {
    switch (s.state) {
      case 'syncing':
        return 'Sincronizando…';
      case 'ok':
        return `Tudo salvo na nuvem · ${new Date(s.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
      case 'offline':
        return 'Sem internet: o progresso fica aqui e vai para a nuvem quando a conexão voltar.';
      case 'conflict':
        return 'Este aparelho e a nuvem mudaram. Escolha qual save usar.';
      case 'error':
        return s.message;
      default:
        return '';
    }
  }

  function render(): void {
    const s = cloudStatus();
    if (s.state === 'off') {
      el.innerHTML = `
        <h2 class="quest__title">Nuvem</h2>
        <p class="quest__foes">A nuvem ainda está sendo preparada. Por enquanto, use Exportar para guardar uma cópia.</p>`;
      return;
    }
    if (s.state === 'signed-out') {
      const creating = mode === 'criar';
      el.innerHTML = `
        <h2 class="quest__title">Nuvem</h2>
        <p class="quest__foes">${
          waitingConfirm
            ? `Conta criada! Abra o e-mail que chegou em <strong>${escapeHtml(waitingConfirm)}</strong> (veja também o spam), toque no link de confirmação e depois entre aqui.`
            : 'Guarde o progresso na nuvem e jogue em outro aparelho. Use uma senha só do jogo.'
        }</p>
        <div class="segmented cloud__modes" role="tablist">
          <button type="button" class="segmented__btn${creating ? '' : ' is-on'}" role="tab" aria-selected="${!creating}" data-mode="entrar">Entrar</button>
          <button type="button" class="segmented__btn${creating ? ' is-on' : ''}" role="tab" aria-selected="${creating}" data-mode="criar">Criar conta</button>
        </div>
        <form class="cloud__form" data-auth-form novalidate>
          <label class="sr-only" for="cloud-email">E-mail</label>
          <input id="cloud-email" class="cloud__input" type="email" autocomplete="email" placeholder="seu@email.com"
                 value="${escapeHtml(waitingConfirm ?? '')}" required />
          <label class="sr-only" for="cloud-pass">Senha</label>
          <input id="cloud-pass" class="cloud__input" type="password" required
                 autocomplete="${creating ? 'new-password' : 'current-password'}"
                 placeholder="${creating ? 'Senha nova (8+ caracteres)' : 'Senha'}" />
          <button type="submit" class="btn btn--primary cloud__submit">${creating ? 'Criar conta' : 'Entrar'}</button>
        </form>
        <p class="cloud__error" role="alert" data-cloud-error></p>
        ${creating ? '' : '<button type="button" class="link-btn cloud__link" data-forgot>Esqueci a senha</button>'}`;
      return;
    }
    const email = 'email' in s ? s.email : '';
    el.innerHTML = `
      <h2 class="quest__title">Nuvem</h2>
      <p class="quest__foes">Conectado como <strong>${escapeHtml(email)}</strong>.</p>
      <p class="cloud__status cloud__status--${s.state}">${escapeHtml(statusLine(s))}</p>
      <div class="backup__actions">
        ${
          s.state === 'conflict'
            ? '<button type="button" class="btn btn--gold" data-resolve>Escolher save</button>'
            : `<button type="button" class="btn btn--secondary" data-sync ${s.state === 'syncing' ? 'disabled' : ''}>Sincronizar agora</button>`
        }
        <button type="button" class="btn btn--ghost" data-sign-out>Sair</button>
      </div>`;
  }

  function showError(msg: string): void {
    const err = el.querySelector<HTMLElement>('[data-cloud-error]');
    if (err) err.textContent = msg;
  }

  el.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const button = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
    const email = form.querySelector<HTMLInputElement>('#cloud-email')!.value.trim();
    const password = form.querySelector<HTMLInputElement>('#cloud-pass')!.value;
    if (!looksLikeEmail(email)) return showError('Escreva um e-mail válido.');
    if (mode === 'criar') {
      const problem = passwordProblem(password);
      if (problem) return showError(problem);
    } else if (!password) {
      return showError('Escreva a senha.');
    }
    button.disabled = true;
    try {
      if (mode === 'criar') {
        const inside = await signUp(email, password);
        if (inside) showToast('Conta criada e conectada.');
        else {
          waitingConfirm = email;
          mode = 'entrar';
          render();
        }
      } else {
        await signIn(email, password);
        waitingConfirm = null;
        showToast('Conectado à nuvem.');
      }
    } catch (err) {
      showError((err as Error).message);
      button.disabled = false;
    }
  });

  el.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const modeBtn = target.closest<HTMLElement>('[data-mode]');
    if (modeBtn) {
      mode = modeBtn.dataset.mode as 'entrar' | 'criar';
      render();
    } else if (target.closest('[data-forgot]')) {
      const email = el.querySelector<HTMLInputElement>('#cloud-email')?.value.trim() ?? '';
      if (!looksLikeEmail(email)) return showError('Escreva seu e-mail acima e toque em "Esqueci a senha" de novo.');
      sendPasswordReset(email)
        .then(() => showToast('Mandamos um link para trocar a senha.'))
        .catch((err: Error) => showError(err.message));
    } else if (target.closest('[data-sync]')) {
      void syncNow();
    } else if (target.closest('[data-resolve]')) {
      const c = currentConflict();
      if (c) showConflictSheet(c);
    } else if (target.closest('[data-sign-out]')) {
      if (!window.confirm('Sair da conta? O progresso continua neste aparelho, mas deixa de ir para a nuvem.')) return;
      void signOut().then(() => showToast('Você saiu da conta.'));
    }
  });

  render();
  return onCloudStatus(() => render());
}

/** Cartão "Qual save usar?" — aparece por cima de qualquer tela. */
export function showConflictSheet(conflict: Conflict): void {
  document.querySelector('[data-conflict-sheet]')?.remove();
  const sheet = document.createElement('dialog');
  sheet.className = 'sheet';
  sheet.setAttribute('data-conflict-sheet', '');
  sheet.setAttribute('aria-labelledby', 'conflict-title');
  sheet.innerHTML = `
    <div class="sheet__inner">
      <div class="sheet__head">
        <h2 id="conflict-title" class="sheet__title">Qual save usar?</h2>
        <button type="button" class="link-btn" data-later>Depois</button>
      </div>
      <p class="quest__foes">Este aparelho e a nuvem mudaram separados. Escolha um; o outro será substituído.</p>
      <div class="conflict">
        <button type="button" class="conflict__pick" data-pick="nuvem">
          <strong>O da nuvem</strong>
          <span>${escapeHtml(saveSummary(conflict.remote))}</span>
          <small>Enviado em ${new Date(conflict.remoteAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</small>
        </button>
        <button type="button" class="conflict__pick" data-pick="aparelho">
          <strong>O deste aparelho</strong>
          <span>${escapeHtml(saveSummary(conflict.local))}</span>
        </button>
      </div>
      <p class="dev__hint">Na dúvida, exporte uma cópia nos Ajustes antes de escolher.</p>
    </div>`;
  document.body.append(sheet);
  sheet.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const pick = target.closest<HTMLElement>('[data-pick]');
    if (pick) {
      const choice = pick.dataset.pick as 'nuvem' | 'aparelho';
      const label = choice === 'nuvem' ? 'o da nuvem' : 'o deste aparelho';
      if (!window.confirm(`Usar ${label}? O outro save será substituído.`)) return;
      sheet.close();
      sheet.remove();
      void resolveConflict(choice);
      return;
    }
    if (target.closest('[data-later]') || target === sheet) {
      sheet.close();
      sheet.remove();
    }
  });
  sheet.showModal();
}
