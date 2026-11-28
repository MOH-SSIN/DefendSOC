## feat(auth): authentification complète, page Account, landing page

### Résumé
Cette PR ajoute tout le flux d'authentification côté frontend (inscription,
connexion, vérification email, mot de passe oublié, Google, 2FA), la page
Account (profil, avatar, email, mot de passe, 2FA) et la nouvelle landing page.
Elle ajoute aussi côté backend l'upload d'avatar et les ajustements d'auth/users.

### Frontend

**Authentification**
- Inscription (SignupPage/SignupForm) avec validation et vérification email par OTP
- Connexion (LoginPage/LoginForm), gestion des comptes avec email non vérifié
- Mot de passe oublié + page Reset Password
- Connexion et inscription avec Google (GoogleAuthButton, gestion du callback OAuth)
- 2FA : TwoFactorModal à la connexion, codes de secours (8 codes)
- Composants réutilisables : FormField, OTPInput, ResendOTP, VerificationModal
- AuthContext / AuthProvider / useAuth mis à jour, gestion des sessions expirées
- Suppression de VerifyEmailPage (remplacée par VerificationModal)

**Page Account** (remplace l'ancienne page Profile, supprimée)
- Profil : username, bio, avatar (sélection, aperçu, upload)
- Changement d'email (ChangeEmailSection)
- Changement de mot de passe (ChangePasswordSection)
- Activation / désactivation de la 2FA (modals Setup/Disable, toggle)
- ProfileDropdown redirigé vers Account

**UI / API**
- Système de notifications toast (react-hot-toast)
- Composant Loading réutilisable (remplace Loader), utilisé dans ProtectedRoute
- `apiFetch` / `ApiError` : gestion des codes d'erreur personnalisés du backend
- Routes mises à jour (AppRoutes, ProtectedRoute), proxy Vite pour les avatars

**Landing page**
- Navbar, Hero, Footer, organisation de la page
- Ajout des images Dashbord.png et workspace.png
- Suppression de l'ancien landing.css

### Backend (NestJS)
- Upload d'avatar : AvatarUploadInterceptor (Multer, PNG/JPEG, 2 Mo max, nom UUID)
- `PATCH /users/profile` accepte une image, avatarUrl généré par le backend
- Service des fichiers avatars uploadés (main.ts)
- Auth : ajustements de auth.controller / auth.service / signup.dto
- change-email.dto : `allow_utf8_local_part` (emails avec accents)
- Suppression des interceptors inutilisés (logging, transform)
- Ajout des dépendances Multer, `.gitignore` pour les avatars uploadés
