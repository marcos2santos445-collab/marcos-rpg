/**
 * Nuvem (Supabase), 17/12/2026: entrar com e-mail e senha e manter o save igual
 * entre aparelhos. O app continua funcionando sem internet: o save do aparelho é
 * sempre o principal, e a nuvem é atualizada quando der.
 *
 * As regras de quem ganha (enviar, baixar ou perguntar) ficam em ./sync.ts.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { loadSave, normalizeSave, onSaveWritten, SAVE_KEY, SAVE_VERSION, type KeyValueStorage, type SaveData } from '../storage/save';
import { decideSync, hasProgress, localChangedAt, readMeta, sameSave, writeMeta } from './sync';

/** Endereço do projeto marcos-rpg (Project Settings › Data API). Vazio = nuvem desligada. */
export const SUPABASE_URL: string = 'https://qnwcfuvoeogbnkbnecgs.supabase.co';
/** Chave publicável: feita para ficar no site; a trava (RLS) protege os dados. */
export const SUPABASE_KEY = 'sb_publishable_6Hp8n-Fj-M8EX0FL70OpLg_riE0aidG';
export const cloudConfigured = SUPABASE_URL !== '';

/** Onde a biblioteca guarda a sessão (quem entrou). */
const SESSION_KEY = 'marcos.nuvem.sessao';

/** Espera depois de uma mudança antes de enviar (junta várias mudanças seguidas). */
const UPLOAD_DELAY_MS = 4000;

export type CloudStatus =
  | { state: 'off' }
  | { state: 'signed-out' }
  | { state: 'syncing'; email: string }
  | { state: 'ok'; email: string; at: number }
  | { state: 'offline'; email: string }
  | { state: 'conflict'; email: string }
  | { state: 'error'; email: string; message: string };

export interface Conflict {
  local: SaveData;
  remote: SaveData;
  remoteAt: string;
}

export interface CloudHooks {
  /** O save da nuvem substituiu o do aparelho: a tela precisa recarregar. */
  onDownloaded(): void;
  /** Os dois mudaram: perguntar qual usar. */
  onConflict(conflict: Conflict): void;
}

let status: CloudStatus = { state: cloudConfigured ? 'signed-out' : 'off' };
const listeners = new Set<(s: CloudStatus) => void>();
let storageRef: KeyValueStorage | null = null;
let hooks: CloudHooks | null = null;
let pendingConflict: Conflict | null = null;
let busy = false;
let again = false;
let timer: number | undefined;
let clientPromise: Promise<SupabaseClient> | null = null;

function client(): Promise<SupabaseClient> {
  if (!cloudConfigured) return Promise.reject(new Error('Nuvem não configurada.'));
  // Carregada só quando precisa: quem não usa a nuvem não baixa a biblioteca.
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) => {
    const c = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { storageKey: SESSION_KEY, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
    c.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') void syncNow();
      // Veio do link "trocar senha" do e-mail: pede a senha nova aqui mesmo.
      if (event === 'PASSWORD_RECOVERY') void askNewPassword(c);
    });
    return c;
  });
  return clientPromise;
}

function setStatus(next: CloudStatus): void {
  status = next;
  for (const fn of listeners) fn(status);
}

export function cloudStatus(): CloudStatus {
  return status;
}

/** Avisa a cada mudança de estado; devolve a função para parar de ouvir. */
export function onCloudStatus(fn: (s: CloudStatus) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function currentConflict(): Conflict | null {
  return pendingConflict;
}

/** Liga a nuvem ao abrir o app: confere se há conta conectada e sincroniza. */
export async function startCloud(storage: KeyValueStorage, cloudHooks: CloudHooks): Promise<void> {
  storageRef = storage;
  hooks = cloudHooks;
  if (!cloudConfigured) return;
  onSaveWritten(() => scheduleSync(UPLOAD_DELAY_MS));
  document.addEventListener('visibilitychange', () => {
    // Saindo do app: envia já. Voltando: busca o que outro aparelho mandou.
    void syncNow();
  });
  window.addEventListener('online', () => void syncNow());
  // Só carrega a biblioteca para quem já entrou ou chegou por um link do e-mail.
  const fromEmailLink = /access_token|type=(recovery|signup)|error_description/.test(location.hash);
  if (!storage.getItem(SESSION_KEY) && !fromEmailLink) return;
  await syncNow();
}

function scheduleSync(delay: number): void {
  if (status.state === 'off' || status.state === 'signed-out') return;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void syncNow(), delay);
}

async function userEmail(c: SupabaseClient): Promise<{ id: string; email: string } | null> {
  const { data } = await c.auth.getSession();
  const user = data.session?.user;
  return user ? { id: user.id, email: user.email ?? '' } : null;
}

/** Compara com a nuvem e envia, baixa ou pergunta. Seguro chamar várias vezes. */
export async function syncNow(): Promise<void> {
  if (!cloudConfigured || !storageRef) return;
  if (!clientPromise && !storageRef.getItem(SESSION_KEY) && !/access_token/.test(location.hash)) return;
  if (busy) {
    again = true;
    return;
  }
  busy = true;
  window.clearTimeout(timer);
  const storage = storageRef;
  let email = '';
  try {
    const c = await client();
    const user = await userEmail(c);
    if (!user) return setStatus({ state: 'signed-out' });
    email = user.email;
    if (pendingConflict) return setStatus({ state: 'conflict', email });
    if (!navigator.onLine) return setStatus({ state: 'offline', email });
    setStatus({ state: 'syncing', email });

    const startedAt = Date.now();
    const { data: row, error } = await c.from('saves').select('data, updated_at').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    const local = loadSave(storage);
    const remote = row ? normalizeSave((row.data ?? {}) as Record<string, unknown>) : null;
    const meta = readMeta(storage);
    const action = decideSync({
      localChangedAt: localChangedAt(storage),
      meta,
      remote: row ? { updatedAt: row.updated_at as string } : null,
      localHasProgress: hasProgress(local),
      same: remote !== null && sameSave(local, remote),
    });

    if (action === 'upload') {
      const ok = await upload(c, user.id, local, row ? (row.updated_at as string) : null, startedAt);
      if (!ok) again = true; // outro aparelho enviou no meio: confere de novo
    } else if (action === 'download' && remote && row) {
      applyRemote(storage, remote, row.updated_at as string);
      hooks?.onDownloaded();
    } else if (action === 'conflict' && remote && row) {
      pendingConflict = { local, remote, remoteAt: row.updated_at as string };
      setStatus({ state: 'conflict', email });
      hooks?.onConflict(pendingConflict);
      return;
    } else if (row) {
      writeMeta(storage, { remoteAt: row.updated_at as string, syncedAt: startedAt });
    }
    setStatus({ state: 'ok', email, at: Date.now() });
  } catch (err) {
    setStatus(navigator.onLine ? { state: 'error', email, message: friendly(err) } : { state: 'offline', email });
  } finally {
    busy = false;
    if (again) {
      again = false;
      scheduleSync(500);
    }
  }
}

/**
 * Envia o save. Só sobrescreve se a nuvem ainda for a que este aparelho viu
 * (expectedAt); se outro aparelho enviou no meio, devolve false.
 */
async function upload(
  c: SupabaseClient,
  userId: string,
  save: SaveData,
  expectedAt: string | null,
  startedAt: number,
): Promise<boolean> {
  const fields = { data: save, version: SAVE_VERSION, device: navigator.userAgent.slice(0, 120) };
  if (expectedAt === null) {
    const { data, error } = await c.from('saves').insert({ user_id: userId, ...fields }).select('updated_at').single();
    if (error) {
      if (error.code === '23505') return false; // já existe: outro aparelho criou antes
      throw error;
    }
    writeMeta(storageRef!, { remoteAt: data.updated_at as string, syncedAt: startedAt });
    return true;
  }
  const { data, error } = await c
    .from('saves')
    .update(fields)
    .eq('user_id', userId)
    .eq('updated_at', expectedAt)
    .select('updated_at');
  if (error) throw error;
  if (!data || data.length === 0) return false;
  writeMeta(storageRef!, { remoteAt: data[0].updated_at as string, syncedAt: startedAt });
  return true;
}

/** Troca o save do aparelho pelo da nuvem, sem contar como mudança local. */
function applyRemote(storage: KeyValueStorage, remote: SaveData, remoteAt: string): void {
  storage.setItem(SAVE_KEY, JSON.stringify(remote));
  writeMeta(storage, { remoteAt, syncedAt: Date.now() });
}

/** Resposta da pergunta "qual save usar?". */
export async function resolveConflict(choice: 'nuvem' | 'aparelho'): Promise<void> {
  const conflict = pendingConflict;
  if (!conflict || !storageRef) return;
  const c = await client();
  const user = await userEmail(c);
  if (!user) return;
  if (choice === 'nuvem') {
    applyRemote(storageRef, conflict.remote, conflict.remoteAt);
    pendingConflict = null;
    setStatus({ state: 'ok', email: user.email, at: Date.now() });
    hooks?.onDownloaded();
    return;
  }
  pendingConflict = null;
  const ok = await upload(c, user.id, loadSave(storageRef), conflict.remoteAt, Date.now());
  if (!ok) return syncNow(); // a nuvem mudou de novo enquanto a pergunta estava aberta
  setStatus({ state: 'ok', email: user.email, at: Date.now() });
}

/**
 * Endereço do jogo para os links dos e-mails voltarem. O site usa base relativa ('./'),
 * então resolve a partir da página atual: .../marcos-rpg/ (corrigido em 17/12/2026 —
 * juntar origin + './' dava um endereço fora da pasta e o GitHub respondia 404).
 */
export const siteUrl = (): string => siteUrlFrom(location.href, import.meta.env.BASE_URL);

export function siteUrlFrom(pageUrl: string, base: string): string {
  const url = new URL(base, pageUrl);
  url.search = '';
  url.hash = '';
  return url.href;
}

/**
 * Cria a conta. Devolve true se já entrou; false se precisa confirmar o e-mail antes
 * (o Supabase manda um link de confirmação uma vez).
 */
export async function signUp(email: string, password: string): Promise<boolean> {
  const c = await client();
  const { data, error } = await c.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: siteUrl() } });
  if (error) throw new Error(friendly(error));
  if (data.session) {
    await syncNow();
    return true;
  }
  return false;
}

/** Entra com e-mail e senha. */
export async function signIn(email: string, password: string): Promise<void> {
  const c = await client();
  const { error } = await c.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(friendly(error));
  await syncNow();
}

/** Manda o e-mail com o link para trocar a senha. */
export async function sendPasswordReset(email: string): Promise<void> {
  const c = await client();
  const { error } = await c.auth.resetPasswordForEmail(email.trim(), { redirectTo: siteUrl() });
  if (error) throw new Error(friendly(error));
}

async function askNewPassword(c: SupabaseClient): Promise<void> {
  for (;;) {
    const pw = window.prompt('Escolha a senha nova do MARCOS (8 caracteres ou mais):');
    if (pw === null) return;
    if (pw.length < 8) continue;
    const { error } = await c.auth.updateUser({ password: pw });
    window.alert(error ? friendly(error) : 'Senha trocada. Use a nova para entrar nos outros aparelhos.');
    return;
  }
}

/** Sai da conta. O save continua neste aparelho. */
export async function signOut(): Promise<void> {
  const c = await client();
  await c.auth.signOut({ scope: 'local' });
  pendingConflict = null;
  if (storageRef) writeMeta(storageRef, null);
  setStatus({ state: 'signed-out' });
}

function friendly(err: unknown): string {
  const raw = err instanceof Error ? err.message : typeof err === 'object' && err && 'message' in err ? String(err.message) : String(err);
  const msg = raw.toLowerCase();
  if (msg.includes('rate limit') || msg.includes('only request this after')) return 'Muitos pedidos seguidos. Espere alguns minutos e tente de novo.';
  if (msg.includes('invalid login credentials')) return 'E-mail ou senha errados.';
  if (msg.includes('email not confirmed')) return 'Falta confirmar o e-mail: toque no link que o Supabase mandou e tente de novo.';
  if (msg.includes('already registered') || msg.includes('already been registered')) return 'Já existe conta com esse e-mail. Use "Entrar".';
  if (msg.includes('password') && (msg.includes('least') || msg.includes('weak') || msg.includes('short'))) return 'Senha fraca: use 8 caracteres ou mais, misturando letras e números.';
  if (msg.includes('expired') || msg.includes('invalid')) return 'O link venceu. Peça outro.';
  if (msg.includes('fetch') || msg.includes('network')) return 'Sem conexão com a nuvem agora.';
  return 'A nuvem não respondeu. Tente de novo daqui a pouco.';
}
