"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { Camera, Lock, ShieldAlert, Trash2, UserCircle2 } from "lucide-react";
import { useApp } from "@/shared/components/AppContext";
import { useToast } from "@/components/ToastProvider";
import { DashboardShell } from "@/components/DashboardShell";
import { DashboardSkeleton } from "@/components/Skeleton";
import { apiRequest, ApiClientError } from "@/shared/lib/api";

interface ProfileDto {
  id: string;
  fullName: string;
  email: string;
  phoneMasked: string;
  role: string;
  verified: boolean;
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

  const handleAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      pushToast("Please select a PNG, JPEG, or WebP image.", "error");
      return;
    }
    if (file.size > 240_000) {
      pushToast("Image must be under 240 KB.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const updated = await apiRequest<ProfileDto>("/api/v1/users/profile/avatar", {
          method: "POST",
          body: JSON.stringify({ dataUrl: String(reader.result) }),
        });
        setProfile(updated);
        await refreshUser();
        pushToast(isBn ? "প্রোফাইল ছবি আপলোড হয়েছে।" : "Profile photo updated.", "success");
      } catch (err) {
        pushToast(err instanceof ApiClientError ? err.message : "Upload failed", "error");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAvatar = async () => {
    try {
      const updated = await apiRequest<ProfileDto>("/api/v1/users/profile/avatar", { method: "DELETE" });
      setProfile(updated);
      await refreshUser();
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
      subtitle={isBn ? "নিজের নাম, ফোন ও ছবি পরিবর্তন করুন (ইমেইল ফিক্সড)" : "Manage your display name & photo (email is fixed)"}
    >
      {!profile ? (
        <DashboardSkeleton />
      ) : (
        <div className="grid max-w-4xl gap-6 md:grid-cols-12">
          {/* Avatar Card */}
          <section className="saas-card flex flex-col items-center p-6 text-center md:col-span-5">
            <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--color-brand-primary)] bg-[var(--color-bg-elevated)]">
              {profile.avatarUrl ? (
                <img src={profile.avatarUrl} alt="Profile photo" className="h-full w-full object-cover" />
              ) : (
                <UserCircle2 className="h-16 w-16 text-[var(--color-text-muted)]" />
              )}
            </div>
            <h2 className="mt-4 text-lg font-bold">{profile.fullName}</h2>
            <span className="status-badge status-success mt-1">{profile.role}</span>

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <label className="btn-primary cursor-pointer px-4 py-2 text-xs">
                <Camera className="h-4 w-4" />
                <span>{isBn ? "ছবি আপলোড" : "Upload Photo"}</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleAvatarChange} className="hidden" />
              </label>
              {profile.avatarUrl && (
                <button type="button" onClick={() => void handleRemoveAvatar()} className="btn-secondary px-3 py-2 text-xs text-[var(--color-danger)]">
                  <Trash2 className="h-4 w-4" />
                  <span>{isBn ? "রিমুভ" : "Remove"}</span>
                </button>
              )}
            </div>
            <p className="mt-3 text-[11px] text-[var(--color-text-muted)]">PNG, JPEG, or WebP • Max 240 KB</p>
          </section>

          {/* Details Form */}
          <form onSubmit={handleSave} className="saas-card space-y-4 p-6 md:col-span-7">
            <h2 className="text-base font-bold">{isBn ? "ব্যক্তিগত তথ্য" : "Account Details"}</h2>
            <label className="block text-xs font-semibold">
              {isBn ? "ফিক্সড ইমেইল (পরিবর্তনযোগ্য নয়)" : "Fixed Email (immutable)"}
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--color-text-muted)]" />
                <input readOnly disabled value={profile.email} className="input-field pl-9 opacity-65" />
              </div>
            </label>
            <label className="block text-xs font-semibold">
              {isBn ? "নাম / ছদ্মনাম" : "Display Name"}
              <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field mt-1" />
            </label>
            <label className="block text-xs font-semibold">
              {isBn ? "ফোন (মাস্কড ডেমো)" : "Phone (masked demo)"}
              <input value={phoneMasked} onChange={(e) => setPhoneMasked(e.target.value)} className="input-field mt-1" />
            </label>
            <div className="pt-2">
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? "…" : isBn ? "পরিবর্তন সংরক্ষণ করুন" : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}
