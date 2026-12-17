import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';

const ROOT_ROUTES = new Set(['/', '/bienvenue', '/accueil']);

export function AndroidBackHandler() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const handlePromise = CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      if (ROOT_ROUTES.has(location.pathname)) {
        void CapacitorApp.exitApp();
        return;
      }
      if (canGoBack) {
        navigate(-1);
      } else {
        navigate('/accueil', { replace: true });
      }
    });

    return () => {
      void handlePromise.then((handle) => handle.remove());
    };
  }, [location.pathname, navigate]);

  return null;
}
