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

export default function LoginPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createSupabaseClient();

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      // Supabase returns "Invalid login credentials" for both:
      // - user doesn't exist
      // - user exists but password is wrong
      // We show a friendly message but not which one
      if (signInError.message.toLowerCase().includes("invalid")) {
        setError("无效的邮箱或密码，请重试。");
      } else {
        setError(signInError.message);
      }
      setLoading(false);
    } else {
      router.push("/");
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4">
      <LanguageSwitcher className="absolute top-4 right-4" />
      <div className="w-full max-w-sm">
        <div className="mb-8">
          <BrandLogo centered />
        </div>

        {/* Card */}
        <div className="bg-card rounded-xl border p-8">
          <h1 className="text-2xl font-medium text-foreground text-center mb-2">
            {t("欢迎回来")}
          </h1>
          <p className="text-muted-foreground text-center text-sm mb-8">
            {t("输入你的信息以登录")}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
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
              />
            </div>

            {error && (
              <p className="text-sm text-destructive">{t(error)}</p>
            )}

            <Button className="w-full" disabled={loading}>
              {loading ? t("登录中...") : t("登录")}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm">
            <span className="text-muted-foreground">{t("还没有账户？")} </span>
            <Link href="/register" className="text-foreground hover:underline">
              {t("注册")}
            </Link>
          </div>
        </div>

        {/* Back to home */}
        <div className="mt-8 text-center">
          <Link href="/" className="text-muted-foreground text-sm hover:text-foreground transition-colors">
            ← {t("返回首页")}
          </Link>
        </div>
      </div>
    </div>
  );
}
