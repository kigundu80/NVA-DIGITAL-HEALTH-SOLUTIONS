import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, logOut, setPreviewContextHeaders, signInWithGoogle } from './lib/firebase.ts';
import { loadWorkspacePreferences, saveWorkspacePreferences } from './lib/firestoreSync.ts';
import { apiRequest } from './lib/api.ts';
import { canAccessModule, type ModuleKey, type UserRole } from './lib/roles.ts';
import { AuthLanding } from './components/AuthLanding.tsx';
import { AppShell, type SessionUser } from './components/AppShell.tsx';
import { DashboardView } from './components/modules/DashboardView.tsx';
import { SuperAdminView } from './components/modules/SuperAdminView.tsx';
import { PatientsAndHmsView } from './components/modules/PatientsAndHmsView.tsx';
import { EhrView } from './components/modules/EhrView.tsx';
import { PharmacyView } from './components/modules/PharmacyView.tsx';
import { LaboratoryView } from './components/modules/LaboratoryView.tsx';
import { BillingAndReportsView } from './components/modules/BillingAndReportsView.tsx';
import { PatientPortalView } from './components/modules/PatientPortalView.tsx';
import { AdvancedModulesView } from './components/modules/AdvancedModulesView.tsx';
import { WebsiteBuilderView } from './components/modules/WebsiteBuilderView.tsx';
import { NvaWebsiteManagerView } from './components/modules/NvaWebsiteManagerView.tsx';
import { EcosystemPortalsView } from './components/modules/EcosystemPortalsView.tsx';
import { ClientMicrositeView } from './components/ClientMicrositeView.tsx';

function getInitialSiteSlug(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const qSite = params.get('site');
    if (qSite && qSite.trim()) return qSite.trim().toLowerCase();
    const match = window.location.pathname.match(/^\/site\/([a-zA-Z0-9-]+)\/?$/);
    if (match?.[1]) return match[1].toLowerCase();
  } catch {
    // ignore
  }
  return null;
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseSignedIn, setFirebaseSignedIn] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [facilities, setFacilities] = useState<{ id: number; name: string; facilityCode: string }[]>([]);
  const [roles, setRoles] = useState<{ id: UserRole; label: string }[]>([]);
  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');
  const [selectedEhrPatientId, setSelectedEhrPatientId] = useState<number | null>(null);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [activeClientSlug, setActiveClientSlug] = useState<string | null>(() => getInitialSiteSlug());

  const openClientSite = useCallback((slug: string) => {
    setActiveClientSlug(slug);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('site', slug);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }
  }, []);

  const closeClientSite = useCallback(() => {
    setActiveClientSlug(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('site');
      if (url.pathname.startsWith('/site/')) url.pathname = '/';
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }
  }, []);

  const bootstrapSession = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await apiRequest('/api/auth/me');
      const user: SessionUser = res.user;
      setSessionUser(user);
      setFacilities(res.facilities ?? []);
      setRoles(res.roles ?? []);

      // Ensure activeModule is valid for the current role
      if (!canAccessModule(user.effectiveRole, activeModule, user.enabledModules, user.customPermissions)) {
        if (user.effectiveRole === 'nva_super_admin') setActiveModule('super_admin');
        else if (user.effectiveRole === 'patient') setActiveModule('patient_portal');
        else if (user.effectiveRole === 'partner_supplier') setActiveModule('partners_portal');
        else if (user.effectiveRole === 'researcher') setActiveModule('research_portal');
        else if (user.effectiveRole === 'community_coordinator') setActiveModule('communities_portal');
        else setActiveModule('dashboard');
      }

      // Fetch notification badge count
      try {
        const notifRes = await apiRequest('/api/notifications');
        const unread = (notifRes.notifications ?? []).filter((n: any) => !n.isRead).length;
        setUnreadNotificationsCount(unread);
      } catch {
        setUnreadNotificationsCount(0);
      }
    } catch (err: any) {
      setAuthError(err.message || 'Unable to establish session with NVA server.');
      setSessionUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, [activeModule]);

  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);
  const prefsLoadedRef = useRef<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseSignedIn(!!fbUser);
      setFirebaseUid(fbUser?.uid ?? null);
      setAuthReady(true);
      if (fbUser) {
        bootstrapSession();
      } else {
        prefsLoadedRef.current = null;
        setSessionUser(null);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !firebaseUid || !sessionUser || prefsLoadedRef.current === firebaseUid) return;
    prefsLoadedRef.current = firebaseUid;
    void loadWorkspacePreferences(firebaseUid)
      .then((prefs) => {
        if (
          prefs?.defaultModule &&
          canAccessModule(
            sessionUser.effectiveRole,
            prefs.defaultModule as ModuleKey,
            sessionUser.enabledModules,
            sessionUser.customPermissions,
          )
        ) {
          setActiveModule(prefs.defaultModule as ModuleKey);
        }
      })
      .catch((err) => {
        console.warn('Workspace preference sync skipped:', err);
      });
  }, [authReady, firebaseUid, sessionUser]);

  useEffect(() => {
    if (!authReady || !firebaseUid || !sessionUser || prefsLoadedRef.current !== firebaseUid) return;
    const timer = window.setTimeout(() => {
      void saveWorkspacePreferences(firebaseUid, {
        defaultModule: activeModule,
        lastFacilityId: sessionUser.effectiveFacilityId ?? 0,
        compactTables: false,
      }).catch((err) => {
        console.warn('Workspace preference save skipped:', err);
      });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [authReady, firebaseUid, sessionUser?.effectiveFacilityId, activeModule]);

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      if (err?.code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setAuthError(
          `Sign-in is not yet authorized for "${host}". Add this domain under Firebase Console -> Authentication -> Settings -> Authorized domains.`,
        );
      } else {
        setAuthError(err.message || 'Google Sign-In was cancelled or failed.');
      }
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setPreviewContextHeaders(undefined, undefined);
    await logOut();
    setSessionUser(null);
  };

  const handleChangePreviewRole = async (role: UserRole) => {
    setPreviewContextHeaders(role, sessionUser?.effectiveFacilityId);
    if (role === 'nva_super_admin') setActiveModule('super_admin');
    else if (role === 'patient') setActiveModule('patient_portal');
    else if (role === 'partner_supplier') setActiveModule('partners_portal');
    else if (role === 'researcher') setActiveModule('research_portal');
    else if (role === 'community_coordinator') setActiveModule('communities_portal');
    else setActiveModule('dashboard');
    await bootstrapSession();
  };

  const handleChangePreviewFacility = async (facilityId: number) => {
    setPreviewContextHeaders(sessionUser?.effectiveRole, facilityId);
    setSelectedEhrPatientId(null);
    await bootstrapSession();
  };

  const handleOpenPatientEhr = (patientId: number) => {
    setSelectedEhrPatientId(patientId);
    setActiveModule('ehr');
  };

  const refreshUnreadNotifications = async () => {
    try {
      const notifRes = await apiRequest('/api/notifications');
      setUnreadNotificationsCount((notifRes.notifications ?? []).filter((n: any) => !n.isRead).length);
    } catch {
      // ignore
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F3F7F4] dark:bg-[#060D0A] flex items-center justify-center text-sm text-[#123F30] dark:text-[#6EE7A8] font-medium">
        Initializing NVA Digital Health Solutions...
      </div>
    );
  }

  if (activeClientSlug) {
    return (
      <ClientMicrositeView
        slug={activeClientSlug}
        onBackToPlatform={closeClientSite}
        onStaffSignIn={
          !sessionUser
            ? () => {
                closeClientSite();
                handleGoogleSignIn();
              }
            : undefined
        }
      />
    );
  }

  if (!sessionUser || !firebaseSignedIn) {
    return (
      <AuthLanding
        onGoogleSignIn={handleGoogleSignIn}
        onOpenClientSite={openClientSite}
        authLoading={authLoading}
        authError={authError}
      />
    );
  }

  return (
    <AppShell
      user={sessionUser}
      facilities={facilities}
      roles={roles}
      activeModule={activeModule}
      onSelectModule={setActiveModule}
      onChangePreviewRole={handleChangePreviewRole}
      onChangePreviewFacility={handleChangePreviewFacility}
      onSignOut={handleSignOut}
      unreadNotificationsCount={unreadNotificationsCount}
    >
      {activeModule === 'super_admin' && (
        <SuperAdminView
          onRefreshSession={bootstrapSession}
          onManageNvaWebsite={() => setActiveModule('nva_website')}
        />
      )}
      {activeModule === 'nva_website' && (
        <NvaWebsiteManagerView onOpenClientSite={openClientSite} />
      )}
      {activeModule === 'dashboard' && (
        <DashboardView
          user={sessionUser}
          onNavigate={setActiveModule}
          authReady={authReady}
          firebaseUid={firebaseSignedIn ? firebaseUid : null}
        />
      )}
      {activeModule === 'patient_portal' && (
        <PatientPortalView currency={sessionUser.currency} facilityName={sessionUser.facilityName} />
      )}
      {(activeModule === 'patients' ||
        activeModule === 'appointments' ||
        activeModule === 'admissions') && (
        <PatientsAndHmsView
          mode={activeModule}
          onOpenPatientEhr={handleOpenPatientEhr}
          onNavigate={setActiveModule}
        />
      )}
      {activeModule === 'ehr' && (
        <EhrView
          selectedPatientId={selectedEhrPatientId}
          onSelectPatientId={setSelectedEhrPatientId}
        />
      )}
      {activeModule === 'pharmacy' && (
        <PharmacyView currency={sessionUser.currency} onNavigate={setActiveModule} />
      )}
      {activeModule === 'laboratory' && (
        <LaboratoryView currency={sessionUser.currency} />
      )}
      {(activeModule === 'billing' || activeModule === 'reports') && (
        <BillingAndReportsView
          mode={activeModule}
          currency={sessionUser.currency}
          facilityName={sessionUser.facilityName}
        />
      )}
      {activeModule === 'website' && (
        <WebsiteBuilderView
          onOpenLiveMicrosite={openClientSite}
        />
      )}
      {(activeModule === 'partners_portal' ||
        activeModule === 'research_portal' ||
        activeModule === 'communities_portal') && (
        <EcosystemPortalsView
          mode={activeModule}
          currency={sessionUser.currency}
          facilityName={sessionUser.facilityName}
          onNavigate={setActiveModule}
        />
      )}
      {(activeModule === 'radiology' ||
        activeModule === 'insurance' ||
        activeModule === 'telemedicine' ||
        activeModule === 'notifications' ||
        activeModule === 'staff' ||
        activeModule === 'settings' ||
        activeModule === 'subscription' ||
        activeModule === 'support') && (
        <AdvancedModulesView
          mode={activeModule}
          currency={sessionUser.currency}
          onNotificationsChanged={refreshUnreadNotifications}
        />
      )}
    </AppShell>
  );
}
