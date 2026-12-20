import type { FormEvent, RefObject } from 'react';
import { Camera, UserPlus, Users, X } from 'lucide-react';
import defaultAvatarImg from '../../assets/images/default_avatar_ink_1794755346613.jpg';

export interface ChatConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<void> | void;
}

export interface ChatGroupSummary {
  groupId: string;
  name: string;
  description?: string;
  avatarUrl?: string;
  members?: unknown[];
}

interface ChatModalsProps {
  confirmDialog: ChatConfirmDialogState | null;
  onCloseConfirm: () => void;
  showGroupInfoModal: boolean;
  activeGroup: ChatGroupSummary | null;
  groupAvatarInputRef: RefObject<HTMLInputElement | null>;
  onCloseGroupInfo: () => void;
  onOpenInviteFromGroupInfo: () => void;
  zoomMedia: { type: 'image' | 'video'; url: string } | null;
  onCloseZoomMedia: () => void;
  showInviteModal: boolean;
  inviteUid: string;
  inviting: boolean;
  onChangeInviteUid: (val: string) => void;
  onCloseInvite: () => void;
  onSubmitInvite: (e: FormEvent) => void;
  showCreateGroupModal: boolean;
  newGroupName: string;
  newGroupDesc: string;
  newGroupAvatar: string;
  creatingGroup: boolean;
  onChangeGroupName: (val: string) => void;
  onChangeGroupDesc: (val: string) => void;
  onChangeGroupAvatar: (val: string) => void;
  onCloseCreateGroup: () => void;
  onSubmitCreateGroup: (e: FormEvent) => void;
}

export function ChatModals({
  confirmDialog,
  onCloseConfirm,
  showGroupInfoModal,
  activeGroup,
  groupAvatarInputRef,
  onCloseGroupInfo,
  onOpenInviteFromGroupInfo,
  zoomMedia,
  onCloseZoomMedia,
  showInviteModal,
  inviteUid,
  inviting,
  onChangeInviteUid,
  onCloseInvite,
  onSubmitInvite,
  showCreateGroupModal,
  newGroupName,
  newGroupDesc,
  newGroupAvatar,
  creatingGroup,
  onChangeGroupName,
  onChangeGroupDesc,
  onChangeGroupAvatar,
  onCloseCreateGroup,
  onSubmitCreateGroup,
}: ChatModalsProps) {
  return (
    <>
      {confirmDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#111B21] border border-slate-200 dark:border-white/15 p-5 shadow-2xl space-y-4">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              {confirmDialog.title}
            </h3>
            <p className="text-xs text-slate-600 dark:text-gray-300 leading-relaxed">
              {confirmDialog.message}
            </p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onCloseConfirm}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-gray-200 text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={async () => {
                  const fn = confirmDialog.onConfirm;
                  onCloseConfirm();
                  await fn();
                }}
                className={`px-4 py-2 rounded-xl text-white text-xs font-bold shadow ${
                  confirmDialog.danger
                    ? 'bg-rose-600 hover:bg-rose-500'
                    : 'bg-[#00A884] hover:bg-[#06CF9C]'
                }`}
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {showGroupInfoModal && activeGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#111B21] border border-slate-200 dark:border-white/15 p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Info Grup</h3>
              <button
                type="button"
                onClick={onCloseGroupInfo}
                className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div className="relative group shrink-0">
                <img
                  src={activeGroup.avatarUrl || defaultAvatarImg}
                  alt={activeGroup.name}
                  className="w-16 h-16 rounded-full object-cover border border-white/20 shadow"
                />
                <button
                  type="button"
                  onClick={() => groupAvatarInputRef.current?.click()}
                  className="absolute inset-0 rounded-full bg-black/55 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                  title="Ubah Foto Grup"
                >
                  <Camera className="w-5 h-5" />
                </button>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                  {activeGroup.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
                  {activeGroup.description || 'Grup komunitas ZoneStream'}
                </p>
                <p className="text-[11px] font-bold text-[#00A884] mt-1">
                  {activeGroup.members?.length || 1} Anggota · ID: {activeGroup.groupId}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => groupAvatarInputRef.current?.click()}
                className="h-10 rounded-xl bg-slate-100 dark:bg-[#202C33] text-slate-800 dark:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-200 dark:hover:bg-[#2A3942]"
              >
                <Camera className="w-4 h-4" />
                <span>Ganti Foto</span>
              </button>
              <button
                type="button"
                onClick={onOpenInviteFromGroupInfo}
                className="h-10 rounded-xl bg-[#00A884] hover:bg-[#06CF9C] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow"
              >
                <UserPlus className="w-4 h-4" />
                <span>Undang UID</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {zoomMedia && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4">
          <div className="relative max-w-5xl max-h-[90vh] w-full flex flex-col items-center justify-center">
            <button
              type="button"
              onClick={onCloseZoomMedia}
              className="absolute top-3 right-3 z-50 w-11 h-11 rounded-full bg-black/70 hover:bg-black/90 border border-white/25 text-white flex items-center justify-center shadow-lg transition-colors"
              aria-label="Tutup"
            >
              <X className="w-6 h-6" />
            </button>
            {zoomMedia.type === 'image' ? (
              <img
                src={zoomMedia.url}
                alt="Zoomed"
                className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl"
              />
            ) : (
              <video
                src={zoomMedia.url}
                controls
                autoPlay
                className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl"
              />
            )}
          </div>
        </div>
      )}

      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#111B21] border border-slate-200 dark:border-white/15 p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-[#00A884] text-white flex items-center justify-center shadow">
                  <UserPlus className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Tambah Anggota via UID
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-gray-400">
                    Undang teman ke grup menggunakan UID unik
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseInvite}
                className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={onSubmitInvite} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-gray-300 mb-1">
                  Masukkan UID Pengguna
                </label>
                <input
                  type="text"
                  required
                  value={inviteUid}
                  onChange={(e) => onChangeInviteUid(e.target.value)}
                  placeholder="contoh: 00000 atau 5280074"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#202C33] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#00A884]"
                />
              </div>

              <button
                type="submit"
                disabled={inviting}
                className="w-full h-11 rounded-xl bg-[#00A884] hover:bg-[#06CF9C] text-white font-bold text-sm shadow-lg shadow-emerald-600/25 transition-colors"
              >
                {inviting ? 'Mengirim Undangan...' : 'Undang ke Grup'}
              </button>
            </form>
          </div>
        </div>
      )}

      {showCreateGroupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#111B21] border border-slate-200 dark:border-white/15 p-5 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-[#00A884] text-white flex items-center justify-center shadow">
                  <Users className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Buat Grup Baru
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-gray-400">
                    Grup diskusi anime &amp; donghua
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseCreateGroup}
                className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={onSubmitCreateGroup} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-gray-300 mb-1">
                  Nama Grup
                </label>
                <input
                  type="text"
                  required
                  maxLength={50}
                  value={newGroupName}
                  onChange={(e) => onChangeGroupName(e.target.value)}
                  placeholder="contoh: Komunitas Donghua Indonesia"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#202C33] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#00A884]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-gray-300 mb-1">
                  Deskripsi Grup (Opsional)
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={newGroupDesc}
                  onChange={(e) => onChangeGroupDesc(e.target.value)}
                  placeholder="Tempat diskusi episode terbaru & spoiler..."
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#202C33] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#00A884]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-gray-300 mb-1">
                  URL Foto Profil Grup (Opsional)
                </label>
                <input
                  type="url"
                  value={newGroupAvatar}
                  onChange={(e) => onChangeGroupAvatar(e.target.value)}
                  placeholder="https://... (atau biarkan kosong untuk default)"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#202C33] border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#00A884]"
                />
              </div>

              <button
                type="submit"
                disabled={creatingGroup}
                className="w-full h-11 rounded-xl bg-[#00A884] hover:bg-[#06CF9C] text-white font-bold text-sm shadow-lg shadow-emerald-600/25 transition-colors"
              >
                {creatingGroup ? 'Membuat Grup...' : 'Buat Grup Sekarang'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
