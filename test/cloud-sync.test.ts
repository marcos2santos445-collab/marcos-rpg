import { describe, expect, it } from 'vitest';
import { passwordProblem, decideSync, hasProgress, looksLikeEmail, readMeta, sameSave, saveSummary, writeMeta, type SyncInput } from '../src/cloud/sync';
import { siteUrlFrom } from '../src/cloud/cloud';
import { CHANGED_KEY, newSave, onSaveWritten, writeSave, type KeyValueStorage } from '../src/storage/save';

function memory(): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

const base: SyncInput = { localChangedAt: null, meta: null, remote: null, localHasProgress: false, same: false };
const meta = { remoteAt: 'r1', syncedAt: 1000 };

describe('nuvem: quem ganha', () => {
  it('nuvem vazia: envia se há algo aqui; senão nada', () => {
    expect(decideSync({ ...base, localHasProgress: true })).toBe('upload');
    expect(decideSync({ ...base, localChangedAt: 5 })).toBe('upload');
    expect(decideSync(base)).toBe('nothing');
  });

  it('primeira vez neste aparelho: save vazio baixa; com progresso pergunta', () => {
    expect(decideSync({ ...base, remote: { updatedAt: 'r1' } })).toBe('download');
    expect(decideSync({ ...base, remote: { updatedAt: 'r1' }, localHasProgress: true })).toBe('conflict');
    // Mesmo conteúdo: nada a perguntar.
    expect(decideSync({ ...base, remote: { updatedAt: 'r1' }, localHasProgress: true, same: true })).toBe('nothing');
  });

  it('só este aparelho mudou: envia; ninguém mudou: nada', () => {
    const remote = { updatedAt: 'r1' };
    expect(decideSync({ ...base, meta, remote, localChangedAt: 2000, localHasProgress: true })).toBe('upload');
    expect(decideSync({ ...base, meta, remote, localChangedAt: 900, localHasProgress: true })).toBe('nothing');
  });

  it('só a nuvem mudou: baixa; os dois mudaram: pergunta (nunca sobrescreve calado)', () => {
    const remote = { updatedAt: 'r2' };
    expect(decideSync({ ...base, meta, remote, localChangedAt: 900, localHasProgress: true })).toBe('download');
    expect(decideSync({ ...base, meta, remote, localChangedAt: 2000, localHasProgress: true })).toBe('conflict');
  });
});

describe('nuvem: apoio', () => {
  it('writeSave marca a hora da mudança e avisa a nuvem', () => {
    const s = memory();
    let calls = 0;
    onSaveWritten(() => calls++);
    writeSave(s, newSave());
    onSaveWritten(null);
    writeSave(s, newSave());
    expect(Number(s.getItem(CHANGED_KEY))).toBeGreaterThan(0);
    expect(calls).toBe(1);
  });

  it('progresso, igualdade e resumo', () => {
    const a = newSave();
    expect(hasProgress(a)).toBe(false);
    const b = { ...newSave(), totalXp: 40, gold: 100 };
    expect(hasProgress(b)).toBe(true);
    // A ordem das chaves não importa.
    const reordered = JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(b).reverse())));
    expect(sameSave(b, reordered)).toBe(true);
    expect(sameSave(a, b)).toBe(false);
    expect(saveSummary(b)).toContain('40 XP · 100 ouro');
  });

  it('meta guardada e lida; lixo vira null', () => {
    const s = memory();
    expect(readMeta(s)).toBeNull();
    writeMeta(s, meta);
    expect(readMeta(s)).toEqual(meta);
    s.setItem('marcos.nuvem', '{"remoteAt":3}');
    expect(readMeta(s)).toBeNull();
    s.setItem('marcos.nuvem', 'não é json');
    expect(readMeta(s)).toBeNull();
  });

  it('e-mail e senha', () => {
    expect(looksLikeEmail(' eu@exemplo.com ')).toBe(true);
    expect(looksLikeEmail('eu@exemplo')).toBe(false);
    expect(passwordProblem('1234567')).toContain('8 caracteres');
    expect(passwordProblem('magia123')).toBeNull();
    expect(passwordProblem('x'.repeat(73))).toContain('longa');
  });
});

describe('nuvem: endereço de volta dos e-mails', () => {
  it('fica dentro da pasta do jogo, sem ? nem #', () => {
    const site = 'https://marcos2santos445-collab.github.io/marcos-rpg/';
    expect(siteUrlFrom(site, './')).toBe(site);
    expect(siteUrlFrom(site + 'index.html?x=1#access_token=abc', './')).toBe(site);
    expect(siteUrlFrom('http://localhost:5173/', './')).toBe('http://localhost:5173/');
  });
});
