import { test, expect } from '@playwright/test';
import { waitForAppReady, generateUniqueEmail, generateUniqueUsername } from '../fixtures/helpers';

const BASE_URL = 'https://rpg-office-adventure.preview.emergentagent.com';

test.describe('Soft Skills Quest - Core Flows', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
  });

  test.describe('Welcome Screen', () => {
    test('should display welcome screen with correct branding', async ({ page }) => {
      await page.goto(BASE_URL + '/welcome', { waitUntil: 'domcontentloaded' });
      await page.waitForLoadState('domcontentloaded');
      
      // Wait for content to load
      await expect(page.getByText('Soft Skills')).toBeVisible({ timeout: 15000 });
      await expect(page.getByText('Quest')).toBeVisible();
      
      // Check for description text
      await expect(page.getByText(/Développe tes compétences relationnelles/)).toBeVisible();
      
      // Check for feature items
      await expect(page.getByText(/Explore un bureau virtuel/)).toBeVisible();
      await expect(page.getByText(/Interagis avec tes collègues/)).toBeVisible();
      await expect(page.getByText(/Fais évoluer ta carrière/)).toBeVisible();
      
      // Check for start button
      await expect(page.getByText('Commencer')).toBeVisible();
      
      // Check for footer text
      await expect(page.getByText(/Apprends en jouant/)).toBeVisible();
    });

    test('should navigate to login when clicking Commencer', async ({ page }) => {
      await page.goto(BASE_URL + '/welcome', { waitUntil: 'domcontentloaded' });
      await page.waitForLoadState('domcontentloaded');
      
      // Click the start button
      await page.getByText('Commencer').click({ force: true });
      
      // Should navigate to login page
      await expect(page).toHaveURL(/\/(auth\/)?login|auth/);
      await expect(page.getByText('Connexion')).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe('Login Screen', () => {
    test('should display login form with correct design', async ({ page }) => {
      await page.goto(BASE_URL + '/(auth)/login', { waitUntil: 'domcontentloaded' });
      await page.waitForLoadState('domcontentloaded');
      
      // Check title
      await expect(page.getByText('Connexion')).toBeVisible({ timeout: 10000 });
      await expect(page.getByText(/Reprends ton aventure/)).toBeVisible();
      
      // Check form elements
      await expect(page.getByPlaceholder('Email')).toBeVisible();
      await expect(page.getByPlaceholder('Mot de passe')).toBeVisible();
      await expect(page.getByText('Se connecter')).toBeVisible();
      
      // Check register link
      await expect(page.getByText(/Pas encore de compte/)).toBeVisible();
      await expect(page.getByText("S'inscrire")).toBeVisible();
    });

    test('should show error for empty form submission', async ({ page }) => {
      await page.goto(BASE_URL + '/(auth)/login', { waitUntil: 'domcontentloaded' });
      await page.waitForLoadState('domcontentloaded');
      
      // Wait for form to be ready
      await expect(page.getByText('Se connecter')).toBeVisible({ timeout: 10000 });
      
      // Click login button without filling form
      await page.getByText('Se connecter').click({ force: true });
      
      // Should show error message
      await expect(page.getByText(/Veuillez remplir tous les champs/)).toBeVisible({ timeout: 5000 });
    });

    test('should navigate to register page', async ({ page }) => {
      await page.goto(BASE_URL + '/(auth)/login', { waitUntil: 'domcontentloaded' });
      await page.waitForLoadState('domcontentloaded');
      
      await expect(page.getByText("S'inscrire")).toBeVisible({ timeout: 10000 });
      await page.getByText("S'inscrire").click({ force: true });
      
      // Should navigate to register page
      await expect(page.getByText('Inscription')).toBeVisible({ timeout: 10000 });
    });
  });

  test.describe('Register Screen', () => {
    test('should display registration form with correct design', async ({ page }) => {
      await page.goto(BASE_URL + '/(auth)/register', { waitUntil: 'domcontentloaded' });
      await page.waitForLoadState('domcontentloaded');
      
      // Check title
      await expect(page.getByText('Inscription')).toBeVisible({ timeout: 10000 });
      await expect(page.getByText(/Crée ton compte/)).toBeVisible();
      
      // Check form fields
      await expect(page.getByPlaceholder("Nom d'utilisateur")).toBeVisible();
      await expect(page.getByPlaceholder('Email')).toBeVisible();
      // Use exact match for password field
      await expect(page.getByPlaceholder('Mot de passe', { exact: true })).toBeVisible();
      await expect(page.getByPlaceholder('Confirmer le mot de passe')).toBeVisible();
      
      // Check buttons and links
      await expect(page.getByText("S'inscrire").first()).toBeVisible();
      await expect(page.getByText(/Déjà un compte/)).toBeVisible();
      await expect(page.getByText('Se connecter')).toBeVisible();
    });

    test('should show validation error for mismatched passwords', async ({ page }) => {
      await page.goto(BASE_URL + '/(auth)/register', { waitUntil: 'domcontentloaded' });
      await page.waitForLoadState('domcontentloaded');
      
      await expect(page.getByPlaceholder("Nom d'utilisateur")).toBeVisible({ timeout: 10000 });
      
      // Fill form with mismatched passwords
      await page.getByPlaceholder("Nom d'utilisateur").fill('testuser123');
      await page.getByPlaceholder('Email').fill('test@example.com');
      await page.getByPlaceholder('Mot de passe', { exact: true }).fill('password123');
      await page.getByPlaceholder('Confirmer le mot de passe').fill('differentpass');
      
      // Submit by clicking the button text, not a role
      await page.locator('div').filter({ hasText: /^S'inscrire$/ }).click({ force: true });
      
      // Should show error
      await expect(page.getByText(/Les mots de passe ne correspondent pas/)).toBeVisible({ timeout: 5000 });
    });
  });
});
