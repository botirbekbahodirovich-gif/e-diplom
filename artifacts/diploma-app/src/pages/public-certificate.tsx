import { useParams, useLocation } from "wouter";
import { useState } from "react";
import { format } from "date-fns";
import {
  ShieldCheck,
  Building2,
  GraduationCap,
  BookOpen,
  Calendar,
  Hash,
  Layers,
  Clock,
  ArrowUpRight,
  Search,
  XCircle,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { useGetCertificate } from "@workspace/api-client-react";
import { getGetCertificateQueryKey } from "@workspace/api-client-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/StatusBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";

function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" />
            <span className="font-serif font-bold text-foreground">DiplomaChain</span>
          </div>
          <span className="text-xs text-muted-foreground">Ommaviy tekshirish portali</span>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-6 py-10">{children}</main>
      <footer className="border-t border-border mt-16">
        <div className="max-w-3xl mx-auto px-6 py-6 text-center text-xs text-muted-foreground">
          DiplomaChain · Ethereum Sepolia · Blockcerts v3 · Barcha ma'lumotlar blokcheynda mustaqil tekshirilishi mumkin
        </div>
      </footer>
    </div>
  );
}

function LookupForm() {
  const [, navigate] = useLocation();
  const [input, setInput] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    const num = parseInt(trimmed, 10);
    if (!isNaN(num) && num > 0) {
      navigate(`/public/${num}`);
    }
  };

  return (
    <PublicLayout>
      <div className="space-y-10">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/10 mb-2">
            <ShieldCheck className="h-7 w-7 text-primary" />
          </div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Diplom haqiqiyligini tekshirish</h1>
          <p className="text-muted-foreground max-w-md mx-auto leading-relaxed text-sm">
            Diplom ID raqamini kiriting. Ma'lumotlar Ethereum Sepolia blokcheynidagi tranzaksiya bilan solishtiriladi.
          </p>
        </div>

        <Card className="border-border shadow-sm">
          <CardContent className="p-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="block text-sm font-medium text-foreground">
                Diplom ID raqami
              </label>
              <div className="flex gap-3">
                <Input
                  type="number"
                  min={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Masalan: 42"
                  className="text-lg h-12"
                  autoFocus
                />
                <Button type="submit" size="lg" className="gap-2 px-6" disabled={!input.trim()}>
                  <Search className="h-4 w-4" />
                  Tekshirish
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                ID raqami odatda diplom egasidan yoki sertifikat hujjatidan olinadi.
              </p>
            </form>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          {[
            { icon: Hash, title: "SHA-256 xesh", desc: "Sertifikat mazmunining kriptografik izhi" },
            { icon: Layers, title: "Ethereum bloki", desc: "Tranzaksiya doimiy va o'zgartirib bo'lmaydi" },
            { icon: ShieldCheck, title: "Mustaqil tekshiruv", desc: "Etherscan orqali har kim tekshira oladi" },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="p-4 rounded-xl bg-muted/40 border border-border space-y-2">
              <Icon className="h-5 w-5 text-primary mx-auto" />
              <p className="text-sm font-semibold text-foreground">{title}</p>
              <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}

function CertificateView({ id }: { id: number }) {
  const [, navigate] = useLocation();
  const { data: cert, isLoading, error } = useGetCertificate(id, {
    query: {
      enabled: !!id,
      queryKey: getGetCertificateQueryKey(id),
    },
  });

  if (isLoading) {
    return (
      <PublicLayout>
        <div className="space-y-6">
          <Skeleton className="h-12 w-2/3 mx-auto" />
          <Skeleton className="h-6 w-1/3 mx-auto" />
          <div className="space-y-4 mt-8">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </PublicLayout>
    );
  }

  if (error || !cert) {
    return (
      <PublicLayout>
        <div className="text-center py-16 space-y-5">
          <XCircle className="h-14 w-14 text-destructive mx-auto" />
          <h2 className="text-2xl font-serif font-bold text-foreground">Diplom topilmadi</h2>
          <p className="text-muted-foreground text-sm max-w-sm mx-auto">
            ID <strong>{id}</strong> raqamli diplom tizimda mavjud emas yoki o'chirilgan bo'lishi mumkin.
          </p>
          <Button variant="outline" onClick={() => navigate("/public")}>
            Boshqa ID qidirish
          </Button>
        </div>
      </PublicLayout>
    );
  }

  const isAnchored = cert.status === "anchored";
  const isRevoked = cert.status === "revoked";

  return (
    <PublicLayout>
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="text-center space-y-3">
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold ${
            isRevoked
              ? "bg-destructive/10 text-destructive"
              : isAnchored
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              : "bg-amber-500/10 text-amber-700 dark:text-amber-400"
          }`}>
            {isRevoked ? (
              <><XCircle className="h-4 w-4" /> Diplom bekor qilingan</>
            ) : isAnchored ? (
              <><CheckCircle2 className="h-4 w-4" /> Blokcheynda tasdiqlangan</>
            ) : (
              <><AlertCircle className="h-4 w-4" /> Tasdiqlanish kutilmoqda</>
            )}
          </div>
          <h1 className="text-3xl font-serif font-bold text-foreground">{cert.recipientName}</h1>
          <p className="text-muted-foreground">{cert.degree} · {cert.fieldOfStudy}</p>
          <p className="text-sm text-muted-foreground">{cert.institution}</p>
        </div>

        {isRevoked && (
          <div className="p-4 bg-destructive/5 border border-destructive/20 rounded-xl text-sm text-destructive text-center">
            Ushbu diplom muassasa tomonidan bekor qilingan va yaroqsiz hisoblanadi.
          </div>
        )}

        <Card className="border-border shadow-sm">
          <CardContent className="p-6">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-6">
              <div>
                <dt className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Muassasa</dt>
                <dd className="text-sm font-medium text-foreground flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
                  {cert.institution}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Daraja</dt>
                <dd className="text-sm font-medium text-foreground flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-muted-foreground shrink-0" />
                  {cert.degree}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Ta'lim yo'nalishi</dt>
                <dd className="text-sm font-medium text-foreground flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-muted-foreground shrink-0" />
                  {cert.fieldOfStudy}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Berilgan sana</dt>
                <dd className="text-sm font-medium text-foreground flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                  {format(new Date(cert.issueDate), "dd.MM.yyyy")}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Bitirgan yili</dt>
                <dd className="text-sm font-medium text-foreground">{cert.graduationYear || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">GPA</dt>
                <dd className="text-sm font-medium text-foreground">{cert.gpa || "Ko'rsatilmagan"}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <div className="rounded-xl border border-primary/15 bg-primary/[0.02] overflow-hidden">
          <div className="px-5 py-3 bg-primary/5 border-b border-primary/10 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-primary">Blokcheyn ma'lumotlari</span>
          </div>
          <div className="p-5 space-y-5">
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                <Hash className="h-3.5 w-3.5" />
                SHA-256 Sertifikat xeshi
              </dt>
              <dd className="font-mono text-xs break-all bg-muted/60 border border-border px-3 py-2.5 rounded-lg leading-relaxed text-foreground">
                {cert.certificateHash || (
                  <span className="text-muted-foreground italic">Hali shakllanmagan</span>
                )}
              </dd>
            </div>

            <div>
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                <ArrowUpRight className="h-3.5 w-3.5" />
                Ethereum Tx Hash (Sepolia)
              </dt>
              <dd className="font-mono text-xs break-all bg-muted/60 border border-border px-3 py-2.5 rounded-lg leading-relaxed">
                {cert.txHash ? (
                  <a
                    href={`https://sepolia.etherscan.io/tx/${cert.txHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline inline-flex items-center gap-1"
                  >
                    {cert.txHash}
                    <ArrowUpRight className="h-3 w-3 shrink-0" />
                  </a>
                ) : (
                  <span className="text-muted-foreground italic">Tranzaksiya kutilmoqda</span>
                )}
              </dd>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                  <Layers className="h-3.5 w-3.5" />
                  Blok raqami
                </dt>
                <dd className="font-mono text-sm bg-muted/60 border border-border px-3 py-2.5 rounded-lg">
                  {cert.blockNumber ? (
                    <a
                      href={`https://sepolia.etherscan.io/block/${cert.blockNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline inline-flex items-center gap-1"
                    >
                      {cert.blockNumber.toLocaleString()}
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="text-muted-foreground italic text-xs">Kutilmoqda</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                  <Clock className="h-3.5 w-3.5" />
                  Muhrlangan vaqt
                </dt>
                <dd className="text-sm bg-muted/60 border border-border px-3 py-2.5 rounded-lg">
                  {cert.anchoredAt ? (
                    format(new Date(cert.anchoredAt), "dd.MM.yyyy HH:mm")
                  ) : (
                    <span className="text-muted-foreground italic text-xs">Kutilmoqda</span>
                  )}
                </dd>
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed border-t border-border/50 pt-4">
              Ushbu diplom ma'lumotlarining SHA-256 kriptografik xeshi Ethereum Sepolia tarmog'idagi tranzaksiyaga yozilgan.
              Haqiqiylikni mustaqil ravishda{" "}
              <a
                href="https://sepolia.etherscan.io"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                Etherscan
              </a>
              {" "}orqali tekshirish mumkin.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <Button variant="ghost" size="sm" onClick={() => navigate("/public")} className="text-muted-foreground">
            Boshqa diploma tekshirish
          </Button>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <StatusBadge status={cert.status} />
            <span>· ID: {cert.id}</span>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

export default function PublicCertificate() {
  const { id } = useParams<{ id?: string }>();
  const numericId = id ? parseInt(id, 10) : NaN;

  if (!id || isNaN(numericId) || numericId <= 0) {
    return <LookupForm />;
  }

  return <CertificateView id={numericId} />;
}
