import { useRef } from 'react';
import { Bell, Download, Globe, Lock, ShieldCheck, Upload } from 'lucide-react';
import { getStrings } from '../i18n';
import type { AppSettings, Language } from '../types';

interface SettingsViewProps {
  settings: AppSettings;
  notesCount: number;
  notificationPermission: NotificationPermission | 'unsupported';
  onChangeLanguage: (lang: Language) => void;
  onEnableNotifications: () => Promise<void>;
  onTestAlert: () => void;
  onOpenPinSetup: () => void;
  onDisablePin: () => void;
  onDownloadBackup: () => void;
  onRestoreBackupFile: (file: File) => Promise<void>;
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
  onChangeLanguage,
  onEnableNotifications,
  onTestAlert,
  onOpenPinSetup,
  onDisablePin,
  onDownloadBackup,
  onRestoreBackupFile,
}: SettingsViewProps) {
  const s = getStrings(settings.language);
  const fileRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#14231F] tracking-tight">
          {s.settingsTitle}
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-[#50615B]">{s.settingsSub}</p>
      </div>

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
