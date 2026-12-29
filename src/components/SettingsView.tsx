import { useRef, useState } from 'react';
import { Bell, Cloud, Download, Globe, Lock, ShieldCheck, Upload, UserCheck } from 'lucide-react';
import { getStrings } from '../i18n';
import type { AppSettings, Language } from '../types';

interface SettingsViewProps {
  settings: AppSettings;
  notesCount: number;
  notificationPermission: NotificationPermission | 'unsupported';
  user: { displayName?: string | null; email?: string | null; photoURL?: string | null } | null;
  isDriveSyncing: boolean;
  onChangeLanguage: (lang: Language) => void;
  onEnableNotifications: () => Promise<void>;
  onTestAlert: () => void;
  onOpenPinSetup: () => void;
  onDisablePin: () => void;
  onDownloadBackup: () => void;
  onRestoreBackupFile: (file: File) => Promise<void>;
  onGoogleDriveSignIn: () => Promise<void>;
  onGoogleDriveSignOut: () => Promise<void>;
  onUploadToDrive: () => Promise<void>;
  onRestoreFromDrive: () => Promise<void>;
}

const LANGUAGES: { id: Language; label: string; sub: string }[] = [
  { id: 'hinglish', label: 'Hinglish', sub: 'Aaj ke kaam' },
  { id: 'hi', label: 'हिंदी', sub: 'आज के काम' },
  { id: 'en', label: 'English', sub: 'Today’s tasks' },
];

export function SettingsView({
  settings,
  notesCount,
  notificationPermission,
  user,
  isDriveSyncing,
  onChangeLanguage,
  onEnableNotifications,
  onTestAlert,
  onOpenPinSetup,
  onDisablePin,
  onDownloadBackup,
  onRestoreBackupFile,
  onGoogleDriveSignIn,
  onGoogleDriveSignOut,
  onUploadToDrive,
  onRestoreFromDrive,
}: SettingsViewProps) {
  const s = getStrings(settings.language);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#14231F] tracking-tight">
          {s.settingsTitle}
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-[#50615B]">{s.settingsSub}</p>
      </div>

      {/* Google Drive Cloud Integration Section */}
      <section className="rounded-2xl bg-white border border-[#DCE3DF] p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E6F2EF] text-[#0F6B5D] flex items-center justify-center shrink-0">
            <Cloud className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#14231F]">Google Drive Cloud Backup</h2>
            <p className="text-sm text-[#50615B] mt-0.5">
              Connect your Google account to automatically backup and sync your notes securely to Google Drive.
            </p>
          </div>
        </div>

        {user ? (
          <div className="space-y-4 pt-2">
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F6F8F7] border border-[#DCE3DF]">
              {user.photoURL ? (
                <img src={user.photoURL} alt="" className="w-10 h-10 rounded-full object-cover" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-[#0F6B5D] text-white flex items-center justify-center font-bold">
                  {user.displayName?.[0] || 'U'}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#14231F] truncate">{user.displayName || 'Google User'}</p>
                <p className="text-xs text-[#50615B] truncate">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => void onGoogleDriveSignOut()}
                className="min-h-[40px] px-3.5 rounded-xl bg-white border border-[#DCE3DF] text-xs font-semibold text-[#B9382C] hover:bg-[#FDF1F0] whitespace-nowrap"
              >
                Sign out
              </button>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={isDriveSyncing}
                onClick={() => void onUploadToDrive()}
                className="min-h-[46px] px-5 rounded-xl bg-[#0F6B5D] text-white text-sm font-semibold hover:bg-[#0B5247] disabled:opacity-50 transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <Cloud className="w-4 h-4" />
                {isDriveSyncing ? 'Syncing...' : 'Backup to Google Drive'}
              </button>
              <button
                type="button"
                disabled={isDriveSyncing}
                onClick={() => void onRestoreFromDrive()}
                className="min-h-[46px] px-5 rounded-xl bg-[#EEF2F0] text-[#14231F] text-sm font-semibold hover:bg-[#DFE6E3] disabled:opacity-50 transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                Restore from Google Drive
              </button>
            </div>
          </div>
        ) : (
          <div className="pt-2">
            {/* Official Google Sign-In Button */}
            <button
              type="button"
              disabled={signingIn}
              onClick={async () => {
                try {
                  setSigningIn(true);
                  await onGoogleDriveSignIn();
                } finally {
                  setSigningIn(false);
                }
              }}
              className="gsi-material-button relative inline-flex items-center justify-center min-h-[48px] px-5 rounded-xl border border-[#747775] bg-white text-[#1f1f1f] text-sm font-medium hover:bg-[#f8f9fa] active:bg-[#f1f3f4] transition-all disabled:opacity-60 shadow-xs cursor-pointer"
            >
              <div className="gsi-material-button-icon mr-3 flex items-center">
                <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                  <path fill="none" d="M0 0h48v48H0z"></path>
                </svg>
              </div>
              <span className="gsi-material-button-contents">Sign in with Google</span>
            </button>
          </div>
        )}
      </section>

      {/* Language selector */}
      <section className="rounded-2xl bg-white border border-[#DCE3DF] p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E6F2EF] text-[#0F6B5D] flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#14231F]">{s.langHeading}</h2>
            <p className="text-sm text-[#50615B] mt-0.5">{s.langDesc}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {LANGUAGES.map((item) => {
            const active = settings.language === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeLanguage(item.id)}
                className={`min-h-[60px] rounded-xl border px-3 py-2 text-center transition-colors ${
                  active
                    ? 'bg-[#0F6B5D] border-[#0F6B5D] text-white'
                    : 'bg-[#F6F8F7] border-[#DCE3DF] text-[#14231F] hover:bg-[#EEF2F0]'
                }`}
              >
                <span className="block text-sm font-bold whitespace-nowrap">{item.label}</span>
                <span className={`block text-xs mt-0.5 truncate ${active ? 'text-white/85' : 'text-[#50615B]'}`}>
                  {item.sub}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Notifications */}
      <section className="rounded-2xl bg-white border border-[#DCE3DF] p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E6F2EF] text-[#0F6B5D] flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#14231F]">{s.notifHeading}</h2>
            <p className="text-sm text-[#50615B] mt-0.5">{s.notifDesc}</p>
          </div>
        </div>

        {notificationPermission === 'granted' ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-[#0F6B5D]">{s.notifEnabledText}</span>
            <button
              type="button"
              onClick={onTestAlert}
              className="min-h-[44px] px-4 rounded-xl bg-[#EEF2F0] text-[#14231F] text-sm font-semibold hover:bg-[#DFE6E3] transition-colors whitespace-nowrap"
            >
              {s.notifTestBtn}
            </button>
          </div>
        ) : notificationPermission === 'denied' ? (
          <div className="space-y-3">
            <p className="text-sm text-[#8C5205]">{s.notifBlockedText}</p>
            <button
              type="button"
              onClick={onTestAlert}
              className="min-h-[44px] px-4 rounded-xl bg-[#EEF2F0] text-[#14231F] text-sm font-semibold hover:bg-[#DFE6E3] transition-colors whitespace-nowrap"
            >
              {s.notifTestBtn}
            </button>
          </div>
        ) : notificationPermission === 'unsupported' ? (
          <div className="space-y-3">
            <p className="text-sm text-[#50615B]">{s.notifUnsupportedText}</p>
            <button
              type="button"
              onClick={onTestAlert}
              className="min-h-[44px] px-4 rounded-xl bg-[#EEF2F0] text-[#14231F] text-sm font-semibold hover:bg-[#DFE6E3] transition-colors whitespace-nowrap"
            >
              {s.notifTestBtn}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void onEnableNotifications()}
              className="min-h-[46px] px-5 rounded-xl bg-[#0F6B5D] text-white text-sm font-semibold hover:bg-[#0B5247] transition-colors whitespace-nowrap"
            >
              {s.notifEnableBtn}
            </button>
            <button
              type="button"
              onClick={onTestAlert}
              className="min-h-[46px] px-4 rounded-xl bg-[#EEF2F0] text-[#14231F] text-sm font-semibold hover:bg-[#DFE6E3] transition-colors whitespace-nowrap"
            >
              {s.notifTestBtn}
            </button>
          </div>
        )}
      </section>

      {/* 4-digit PIN lock */}
      <section className="rounded-2xl bg-white border border-[#DCE3DF] p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E6F2EF] text-[#0F6B5D] flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#14231F]">{s.pinHeading}</h2>
            <p className="text-sm text-[#50615B] mt-0.5">{s.pinDesc}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {settings.pinEnabled ? (
            <>
              <button
                type="button"
                onClick={onOpenPinSetup}
                className="min-h-[46px] px-5 rounded-xl bg-[#0F6B5D] text-white text-sm font-semibold hover:bg-[#0B5247] transition-colors whitespace-nowrap"
              >
                {s.pinChangeBtn}
              </button>
              <button
                type="button"
                onClick={onDisablePin}
                className="min-h-[46px] px-5 rounded-xl bg-[#FDF1F0] text-[#B9382C] text-sm font-semibold hover:bg-[#F9DFDD] transition-colors whitespace-nowrap"
              >
                {s.pinDisableBtn}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenPinSetup}
              className="min-h-[46px] px-5 rounded-xl bg-[#0F6B5D] text-white text-sm font-semibold hover:bg-[#0B5247] transition-colors whitespace-nowrap"
            >
              {s.pinEnableBtn}
            </button>
          )}
        </div>
      </section>

      {/* Offline storage & local backup */}
      <section className="rounded-2xl bg-white border border-[#DCE3DF] p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E6F2EF] text-[#0F6B5D] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#14231F]">{s.storageHeading}</h2>
            <p className="text-sm text-[#50615B] mt-0.5 leading-relaxed">{s.storageDesc}</p>
            <p className="text-xs text-[#50615B] mt-2 tabular-nums">
              {notesCount} {settings.language === 'hi' ? 'नोट्स सेव हैं' : 'notes saved'} ·{' '}
              {settings.lastBackupAt
                ? `${s.lastBackupLabel} ${new Date(settings.lastBackupAt).toLocaleDateString()}`
                : s.noBackupYet}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onDownloadBackup}
            className="min-h-[46px] px-5 rounded-xl bg-[#0F6B5D] text-white text-sm font-semibold hover:bg-[#0B5247] transition-colors flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            {s.backupDownload}
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="min-h-[46px] px-5 rounded-xl bg-[#EEF2F0] text-[#14231F] text-sm font-semibold hover:bg-[#DFE6E3] transition-colors flex items-center gap-2 whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            {s.backupRestore}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void onRestoreBackupFile(file);
              }
              e.target.value = '';
            }}
          />
        </div>
      </section>
    </div>
  );
}
