"use client";
import NextImage from "next/image";

import Link from "next/link";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { Camera, Lock, ShieldAlert, Trash2 } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { useToast } from "@/components/ToastProvider";
import { DashboardShell } from "@/components/DashboardShell";
import { DashboardSkeleton } from "@/components/Skeleton";
import { ConfirmDeleteModal } from "@/components/ConfirmDeleteModal";
import { apiRequest, ApiClientError } from "@/shared/lib/api";

interface ProfileDto {
  id: string;
  fullName: string;
  email: string;
  phoneMasked: string;
  role: string;
  verified: boolean;
  demoAccount?: boolean;
  avatarUrl: string;
}

export default function ProfilePage() {
  const { lang, user, authLoading, refreshUser } = useApp();
  const { pushToast } = useToast();
  const isBn = lang === "bn";

  const [profile, setProfile] = useState<ProfileDto | null>(null);
  const [fullName, setFullName] = useState("");
  const [phoneMasked, setPhoneMasked] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const demoProtected = Boolean(user?.demoAccount);

  useEffect(() => {
    if (!user) return;
    apiRequest<ProfileDto>("/api/v1/users/profile")
      .then((p) => {
        setProfile(p);
        setFullName(p.fullName);
        setPhoneMasked(p.phoneMasked);
      })
      .catch(() => pushToast("Could not load profile.", "error"));
  }, [user, pushToast]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await apiRequest<ProfileDto>("/api/v1/users/profile", {
        method: "PATCH",
        body: JSON.stringify({ fullName, phoneMasked }),
      });
      setProfile(updated);
      await refreshUser();
      pushToast(isBn ? "প্রোফাইল আপডেট হয়েছে।" : "Profile saved.", "success");
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : "Save failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      pushToast("Please select a PNG, JPEG, or WebP image.", "error");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      pushToast(isBn ? "ছবির আকার ১০ MB-এর কম হতে হবে।" : "Image must be under 10 MB.", "error");
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      let width = Math.min(bitmap.width, 512);
      let height = Math.max(1, Math.round(bitmap.height * (width / bitmap.width)));
      let dataUrl = "";
      for (let attempt = 0; attempt < 8; attempt += 1) {
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Image processing is unavailable.");
        context.drawImage(bitmap, 0, 0, width, height);
        dataUrl = canvas.toDataURL("image/jpeg", Math.max(0.45, 0.84 - attempt * 0.06));
        if (dataUrl.length <= 280_000) break;
        width = Math.max(96, Math.round(width * 0.8));
        height = Math.max(1, Math.round(bitmap.height * (width / bitmap.width)));
      }
      bitmap.close();
      if (dataUrl.length > 280_000) throw new Error(isBn ? "ছবিটি ২০০ KB-এর কম করা যায়নি।" : "Could not resize image below 200 KB.");
      const updated = await apiRequest<ProfileDto>("/api/v1/users/me/avatar", {
        method: "PATCH",
        body: JSON.stringify({ avatarUrl: dataUrl }),
      });
      setProfile(updated);
      await refreshUser();
      pushToast(isBn ? "প্রোফাইল ছবি আপলোড হয়েছে।" : "Profile photo updated.", "success");
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      e.target.value = "";
    }
  };

  const handleRemoveAvatar = async () => {
    try {
      const updated = await apiRequest<ProfileDto>("/api/v1/users/profile/avatar", { method: "DELETE" });
      setProfile(updated);
      await refreshUser();
      setConfirmRemoveOpen(false);
      pushToast(isBn ? "প্রোফাইল ছবি মুছে ফেলা হয়েছে।" : "Profile photo removed.", "warning");
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : "Remove failed", "error");
    }
  };

  if (authLoading) {
    return (
      <DashboardShell title={isBn ? "আমার প্রোফাইল" : "My Profile"}>
        <DashboardSkeleton />
      </DashboardShell>
    );
  }

  if (!user) {
    return (
      <DashboardShell title={isBn ? "আমার প্রোফাইল" : "My Profile"}>
        <div className="saas-card mx-auto max-w-md p-10 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-[var(--color-warning)]" />
          <h2 className="mt-4 text-xl font-bold">Sign in required</h2>
          <Link href="/login" className="btn-primary mt-5">Sign in</Link>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title={isBn ? "আমার প্রোফাইল" : "My Profile"}
      subtitle={isBn ? "নাম, ফোন ও ছবি" : "Name, phone & photo"}
    >
      {!profile ? (
        <DashboardSkeleton />
      ) : (
        <div className="grid w-full gap-6 lg:grid-cols-12">
          {/* Avatar & Identity Card */}
          <section className="saas-card flex flex-col items-center justify-center p-8 text-center lg:col-span-4">
            <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--color-brand-primary)] bg-[var(--color-bg-elevated)] shadow-md">
              {profile.avatarUrl ? (
                <NextImage unoptimized width={144} height={144} src={profile.avatarUrl} alt="Profile photo" className="h-full w-full object-cover" />
              ) : (
                <span aria-label={profile.fullName} className="flex h-full w-full items-center justify-center bg-[var(--color-brand-primary)] text-4xl font-bold text-[var(--color-brand-primary-text)]">
                  {(profile.fullName?.[0] ?? profile.email?.[0] ?? "U").toUpperCase()}
                </span>
              )}
            </div>
            <h2 className="mt-4 text-xl font-bold">{profile.fullName}</h2>
            <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{profile.email}</p>
            <div className="mt-2 flex gap-2">
              <span className="status-badge status-success">{profile.role === "SUPER_ADMIN" ? "Super Admin" : profile.role}</span>
              <span className="status-badge border-[var(--color-border-strong)] text-[var(--color-text-secondary)]">
                {profile.verified ? "Verified" : "Pending"}
              </span>
            </div>

            {demoProtected && (
              <p role="note" className="mt-4 rounded-xl border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] px-3 py-2 text-xs text-[var(--color-warning)]">
                {isBn ? "ডেমো অ্যাকাউন্ট — এডিট বন্ধ।" : "Demo account — read only."}
              </p>
            )}
            <div className="mt-6 flex w-full flex-wrap justify-center gap-2">
              <label className={`btn-primary px-4 py-2 text-xs ${demoProtected ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`} aria-disabled={demoProtected}>
                <Camera className="h-4 w-4" />
                <span>{profile.avatarUrl ? (isBn ? "ছবি পরিবর্তন" : "Change Photo") : (isBn ? "ছবি আপলোড" : "Upload Photo")}</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" disabled={demoProtected} onChange={handleAvatarChange} className="hidden" />
              </label>
              <button
                type="button"
                disabled={!profile.avatarUrl || demoProtected}
                onClick={() => setConfirmRemoveOpen(true)}
                className="btn-secondary px-4 py-2 text-xs text-[var(--color-danger)] disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" />
                <span>{isBn ? "ছবি রিমুভ" : "Remove Photo"}</span>
              </button>
            </div>
            <p className="mt-3 text-[11px] text-[var(--color-text-muted)]">{isBn ? "PNG / JPG / WebP • স্বয়ংক্রিয়ভাবে ২০০ KB-তে সংকুচিত" : "PNG / JPG / WebP • resized to 200 KB"}</p>
          </section>

          {/* Details Form */}
          <form onSubmit={handleSave} className="saas-card space-y-5 p-8 lg:col-span-8">
            <h2 className="text-lg font-bold">{isBn ? "অ্যাকাউন্ট তথ্য" : "Account Details"}</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-xs font-semibold sm:col-span-2">
                {isBn ? "ইমেইল (ফিক্সড)" : "Email (fixed)"}
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--color-text-muted)]" />
                  <input readOnly disabled value={profile.email} className="input-field pl-10 opacity-70" />
                </div>
              </label>
              <label className="block text-xs font-semibold">
                {isBn ? "নাম / ছদ্মনাম" : "Display Name"}
                <input required disabled={demoProtected} value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field mt-1.5" />
              </label>
              <label className="block text-xs font-semibold">
                {isBn ? "ফোন নম্বর" : "Phone Number"}
                <input disabled={demoProtected} value={phoneMasked} onChange={(e) => setPhoneMasked(e.target.value)} className="input-field mt-1.5" />
              </label>
            </div>
            <div className="flex items-center justify-end border-t border-[var(--color-border)] pt-5">
              <button type="submit" disabled={saving || demoProtected} className="btn-primary disabled:opacity-50">
                {saving ? "…" : isBn ? "সংরক্ষণ করুন" : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
      <ConfirmDeleteModal
        open={confirmRemoveOpen}
        isBn={isBn}
        title={isBn ? "প্রোফাইল ছবি মুছুন" : "Remove profile photo"}
        itemLabel={profile?.email ?? ""}
        onCancel={() => setConfirmRemoveOpen(false)}
        onConfirm={handleRemoveAvatar}
      />
    </DashboardShell>
  );
}
