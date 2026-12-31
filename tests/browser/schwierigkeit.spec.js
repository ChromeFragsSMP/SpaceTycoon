// Schwierigkeit wählen und wechseln
import { test, expect, oeffne, schritte, knopf } from './spiel.js';

const stand = (page) => page.evaluate(() => { const S = window.__game.app.g.S; return { grad: S.grad, money: S.money, starts: S.stats.starts }; });
for (const [w, h] of [[1280, 720], [390, 844]]) test(`Neues Spiel fragt nach der Schwierigkeit, die Einstellungen ändern sie, ${w} × ${h}`, async ({ seite: page }) => {
  await page.setViewportSize({ width: w, height: h }); await oeffne(page); await schritte(page, 20); await knopf(page, 'Neues Spiel').click(); const d = page.getByRole('dialog'); await expect(d.locator('.grade button')).toHaveCount(3); await expect(d).not.toContainText('überschrieben'); await expect(d.locator('.rat')).toContainText('Mittel');
  await d.getByRole('button', { name: 'Schwer' }).click(); await schritte(page, 30); expect(await stand(page)).toMatchObject({ grad: 'schwer', money: 20 }); await expect(page.locator('.lohn')).toContainText('3,2 Mio. €'); await page.evaluate(() => window.__game.app.konrad.clear());
  await page.getByRole('button', { name: 'Einstellungen' }).click(); const e = page.getByRole('dialog'); await expect(e.getByRole('button', { name: 'Schwer' })).toHaveAttribute('aria-pressed', 'true'); await e.getByRole('button', { name: 'Leicht' }).click(); await expect(e.locator('.gradtext')).toContainText('Volle Prämien'); expect(await stand(page)).toMatchObject({ grad: 'leicht', money: 20 }); await page.keyboard.press('Escape'); await expect(page.locator('.lohn')).toContainText('4,0 Mio. €');
  // Neu laden, weiterspielen, dann mit Warnung neu beginnen
  await page.evaluate(() => { const A = window.__game.app; A.g.S.stats.starts = 1; A.g.save(); A.leave(); }); await schritte(page, 20); await knopf(page, 'Weiterspielen').click(); await schritte(page, 10); expect(await stand(page)).toMatchObject({ grad: 'leicht', starts: 1 }); await page.evaluate(() => window.__game.app.leave()); await schritte(page, 20);
  await knopf(page, 'Neues Spiel').click(); await expect(page.getByRole('dialog')).toContainText('wird dabei überschrieben'); await knopf(page, 'Abbrechen').click(); await knopf(page, 'Weiterspielen').click(); await schritte(page, 10); expect(await stand(page)).toMatchObject({ starts: 1 });
  await page.getByRole('button', { name: 'Einstellungen' }).click(); await page.getByRole('tab', { name: 'Spielstand' }).click(); await knopf(page, 'Neu beginnen').click(); await page.locator('.grade button').filter({ hasText: 'Mittel' }).click(); await schritte(page, 20); expect(await stand(page)).toEqual({ grad: 'mittel', money: 26, starts: 0 }); await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('Die Sandbox kennt keine Schwierigkeit', async ({ seite: page }) => { await oeffne(page); await page.evaluate(() => window.__game.app.fresh(true)); await schritte(page, 10); await page.getByRole('button', { name: 'Einstellungen' }).click(); await expect(page.getByRole('dialog')).not.toContainText('Schwierigkeit'); });
