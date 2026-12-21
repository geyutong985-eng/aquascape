"use client";

import { useTranslation } from "@/lib/i18n/provider";
import { LanguageSwitcher } from "@/components/layouts/language-switcher";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BrandLogo } from "@/components/layouts";
import { createSupabaseClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createSupabaseClient();

    try {
      // Step 1: Check if user exists by trying to sign in
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      // If sign in succeeds, user already exists
      if (!signInError) {
        // Already logged in from the check, just redirect to home
        router.push("/");
        return;
      }

      // Sign in failed - check if it's "user doesn't exist" or "wrong password"
      const errorMsg = signInError.message.toLowerCase();

      if (errorMsg.includes("invalid")) {
        // "Invalid login credentials" - could mean:
        // 1. User exists but password is wrong
        // 2. User doesn't exist at all
        // We can't distinguish, but this is fine - proceed with signup
        // If user exists, Supabase will return an error (handled below)
      }

      // Step 2: Try to sign up
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name },
        },
      });

      // Handle signUp errors (like duplicate email)
      if (signUpError) {
        const signupErrorMsg = signUpError.message.toLowerCase();
        const errorCode = signUpError.code;

        if (errorCode === "user_already_exists" ||
            signupErrorMsg.includes("user already") ||
            signupErrorMsg.includes("already exists") ||
            signupErrorMsg.includes("already been taken") ||
            signupErrorMsg.includes("duplicate") ||
            signupErrorMsg.includes("already registered") ||
            signupErrorMsg.includes("email address is already")) {
          setError("该邮箱已注册，请直接登录。");
        } else {
          setError(signUpError.message);
        }
        setLoading(false);
        return;
      }

      // If no user returned, something went wrong
      if (!data?.user) {
        setError("无法创建账户，请重试。");
        setLoading(false);
        return;
      }

      // Success - check if email verification is needed
      if (!data.session) {
        router.push(`/register/success?email=${encodeURIComponent(email)}`);
      } else {
        router.push("/");
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "发生意外错误，请重试。";
      setError(errorMessage);
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4">
      <LanguageSwitcher className="absolute top-4 right-4" />
      <div className="w-full max-w-sm">
        <div className="mb-8">
          <BrandLogo centered />
        </div>

        <div className="bg-card rounded-xl border p-8">
          <h1 className="text-2xl font-medium text-foreground text-center mb-2">
            {t("创建账户")}
          </h1>
          <p className="text-muted-foreground text-center text-sm mb-8">
            {t("填写信息以创建你的账户")}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">{t("姓名")}</Label>
              <Input
                id="name"
                type="text"
                placeholder={t("你的名称")}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">{t("邮箱")}</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">{t("密码")}</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>

            {error && (
              <div className="text-sm">
                <p className="text-destructive">{t(error)}</p>
                {error === "该邮箱已注册，请直接登录。" && (
                  <Link href="/login" className="text-foreground hover:underline mt-2 block">
                    {t("前往登录")} →
                  </Link>
                )}
              </div>
            )}

            <Button className="w-full" disabled={loading}>
              {loading ? t("创建中...") : t("创建账户")}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm">
            <span className="text-muted-foreground">{t("已有账户？")} </span>
            <Link href="/login" className="text-foreground hover:underline">
              {t("登录")}
            </Link>
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link href="/" className="text-muted-foreground text-sm hover:text-foreground transition-colors">
            ← {t("返回首页")}
          </Link>
        </div>
      </div>
    </div>
  );
}
