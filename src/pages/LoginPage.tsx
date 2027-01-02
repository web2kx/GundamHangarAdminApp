import { IonButton, IonContent, IonInput, IonItem, IonLabel, IonPage, useIonRouter } from '@ionic/react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Navigate } from 'react-router-dom';

import { useAuth } from '../contexts/useAuth';
import './LoginPage.css';

const LoginPage: React.FC = () => {
  const { isAuthenticated, isLoading, login } = useAuth();
  const router = useIonRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      await login({ email, password });
      router.push('/dashboard', 'root', 'replace');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to sign in. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <IonPage>
      <IonContent fullscreen>
        <main className="login-screen">
          <section className="login-panel" aria-labelledby="login-title">
            <div className="login-brand" aria-label="Gundam Hangar Admin">
              <span className="login-brand-mark" aria-hidden="true">
                GH
              </span>
              <span className="login-brand-name">GUNDAM HANGAR</span>
            </div>

            <div className="login-heading">
              <p className="login-eyebrow">ADMIN CONSOLE</p>
              <h1 id="login-title">Welcome back</h1>
              <p>Sign in to manage your hangar.</p>
            </div>

            <form className="login-form" onSubmit={handleSubmit}>
              <IonItem className="login-field" lines="none">
                <IonLabel position="stacked">Email</IonLabel>
                <IonInput
                  autocomplete="email"
                  name="email"
                  onIonInput={(event) => setEmail(event.detail.value ?? '')}
                  placeholder="you@example.com"
                  required
                  type="email"
                  value={email}
                />
              </IonItem>

              <IonItem className="login-field" lines="none">
                <IonLabel position="stacked">Password</IonLabel>
                <IonInput
                  autocomplete="current-password"
                  name="password"
                  onIonInput={(event) => setPassword(event.detail.value ?? '')}
                  placeholder="Enter your password"
                  required
                  type="password"
                  value={password}
                />
              </IonItem>

              <IonButton className="login-submit" disabled={isSubmitting || isLoading} expand="block" type="submit">
                {isSubmitting ? 'Signing in...' : isLoading ? 'Checking session...' : 'Sign in'}
              </IonButton>
              {errorMessage && (
                <p className="login-message login-error" role="alert">
                  {errorMessage}
                </p>
              )}
            </form>

            <p className="login-footer">GUNDAM HANGAR · CONTROL DECK</p>
          </section>
          <aside className="login-aside" aria-hidden="true">
            <div className="login-aside-content">
              <span className="login-aside-index">01 / OPERATIONS</span>
              <p>
                Every unit.
                <br />
                Every detail.
              </p>
              <span className="login-aside-rule" />
              <span className="login-aside-caption">HANGAR MANAGEMENT SYSTEM</span>
            </div>
            <span className="login-aside-coordinate">35° 41′ 22″ N</span>
          </aside>
        </main>
      </IonContent>
    </IonPage>
  );
};

export default LoginPage;
