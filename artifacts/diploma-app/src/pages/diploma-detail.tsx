import { useParams } from "wouter";
import { format } from "date-fns";
import { Download, FileDown, ArrowUpRight, ShieldCheck, User, Building2, BookOpen, GraduationCap, Calendar, Clock, AlertTriangle, QrCode, Hash, Layers } from "lucide-react";
import { useGetCertificate, useRevokeCertificate, useDownloadCertificate, getGetCertificateQueryKey, getListCertificatesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import * as React from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function DiplomaDetail() {
  const { id } = useParams<{ id: string }>();
  const numericId = parseInt(id || "0", 10);
  const { data: cert, isLoading, error } = useGetCertificate(numericId, {
    query: {
      enabled: !!numericId,
      queryKey: getGetCertificateQueryKey(numericId)
    }
  });

  const { refetch: downloadJson } = useDownloadCertificate(numericId, {
    query: { enabled: false }
  });

  const revokeCertificate = useRevokeCertificate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [pdfLoading, setPdfLoading] = React.useState(false);

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
  const basePath = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";
  const diplomaDetailUrl = `${baseUrl}${basePath}/public/${numericId}`;
  const verifyUrl = `${baseUrl}${basePath}/verify`;

  const handleDownload = async () => {
    try {
      const { data } = await downloadJson();
      if (!data) throw new Error("Faylni yuklab bo'lmadi");
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `diploma-${cert?.recipientName.replace(/\s+/g, '-').toLowerCase()}-${cert?.id}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch {
      toast({ variant: "destructive", title: "Yuklab olishda xatolik", description: "Faylni yuklashning imkoni bo'lmadi." });
    }
  };

  const handleDownloadPdf = async () => {
    if (!cert) return;
    setPdfLoading(true);
    try {
      const { generateDiplomaPdf } = await import("@/lib/generateDiplomaPdf");
      await generateDiplomaPdf(cert, diplomaDetailUrl);
    } catch {
      toast({ variant: "destructive", title: "PDF xatoligi", description: "PDF faylni yaratishda xatolik yuz berdi." });
    } finally {
      setPdfLoading(false);
    }
  };

  const handleRevoke = () => {
    revokeCertificate.mutate({ id: numericId }, {
      onSuccess: () => {
        toast({ title: "Diplom bekor qilindi", description: "Diplom muvaffaqiyatli bekor qilindi." });
        queryClient.invalidateQueries({ queryKey: getGetCertificateQueryKey(numericId) });
        queryClient.invalidateQueries({ queryKey: getListCertificatesQueryKey() });
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Xatolik", description: err.error || "Diplomni bekor qilishda xatolik yuz berdi." });
      }
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-1/3" />
        <Card><CardContent className="p-6 space-y-4"><Skeleton className="h-6 w-full" /><Skeleton className="h-6 w-3/4" /><Skeleton className="h-6 w-5/6" /></CardContent></Card>
      </div>
    );
  }

  if (error || !cert) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-semibold text-destructive">Diplom topilmadi</h2>
        <p className="text-muted-foreground mt-2">Kechirasiz, so'ralgan diplom mavjud emas yoki xatolik yuz berdi.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-serif font-bold text-foreground">{cert.recipientName}</h1>
            <StatusBadge status={cert.status} />
          </div>
          <p className="text-muted-foreground text-lg">{cert.degree} — {cert.fieldOfStudy}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <QrCode className="h-4 w-4" />
                QR kod
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader>
                <DialogTitle>Diplom QR kodi</DialogTitle>
              </DialogHeader>
              <div className="flex flex-col items-center gap-4 py-4">
                <div className="p-4 bg-white rounded-xl border border-border shadow-sm">
                  <QRCodeSVG value={diplomaDetailUrl} size={220} level="M" includeMargin={false} />
                </div>
                <div className="text-center space-y-1">
                  <p className="text-sm font-medium text-foreground">{cert.recipientName}</p>
                  <p className="text-xs text-muted-foreground">{cert.degree} — {cert.fieldOfStudy}</p>
                  <p className="text-xs text-muted-foreground">{cert.institution}</p>
                </div>
                <p className="text-xs text-center text-muted-foreground leading-relaxed">
                  Ushbu QR kodni skanerlash orqali diplom sahifasini ochish mumkin. Haqiqiyligini tekshirish uchun JSON faylni{" "}
                  <a href={verifyUrl} className="text-primary hover:underline">tekshirish sahifasiga</a> yuklang.
                </p>
              </div>
            </DialogContent>
          </Dialog>

          <Button variant="outline" size="sm" onClick={handleDownloadPdf} disabled={pdfLoading} className="gap-2">
            <FileDown className="h-4 w-4" />
            {pdfLoading ? "PDF tayyorlanmoqda..." : "PDF yuklash"}
          </Button>

          <Button variant="outline" size="sm" onClick={handleDownload} className="gap-2">
            <Download className="h-4 w-4" />
            JSON
          </Button>

          {cert.status !== 'revoked' && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" className="gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Bekor qilish
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Diplomni bekor qilmoqchimisiz?</AlertDialogTitle>
                  <AlertDialogDescription>Ushbu amalni ortga qaytarib bo'lmaydi. Diplom tizimda "Bekor qilingan" sifatida belgilanadi.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Yopish</AlertDialogCancel>
                  <AlertDialogAction onClick={handleRevoke} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Ha, bekor qilish</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2 border-border shadow-sm">
          <CardHeader className="border-b border-border/50 bg-muted/20">
            <CardTitle className="flex items-center gap-2 text-xl">
              <User className="h-5 w-5 text-primary" />
              Asosiy ma'lumotlar
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-7">
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Muassasa</dt>
                <dd className="mt-1 text-base text-foreground font-medium flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />{cert.institution}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Daraja</dt>
                <dd className="mt-1 text-base text-foreground font-medium flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-muted-foreground shrink-0" />{cert.degree}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Ta'lim yo'nalishi</dt>
                <dd className="mt-1 text-base text-foreground font-medium flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-muted-foreground shrink-0" />{cert.fieldOfStudy}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Berilgan sana</dt>
                <dd className="mt-1 text-base text-foreground font-medium flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />{format(new Date(cert.issueDate), "dd.MM.yyyy")}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">Bitirgan yili</dt>
                <dd className="mt-1 text-base text-foreground font-medium flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground shrink-0" />{cert.graduationYear || "Ko'rsatilmagan"}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">O'rtacha baho (GPA)</dt>
                <dd className="mt-1 text-base text-foreground font-medium">{cert.gpa || "Ko'rsatilmagan"}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="border-border shadow-sm">
            <CardHeader className="border-b border-border/50 bg-muted/20 pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <QrCode className="h-4 w-4 text-primary" />
                Tezkor tekshirish
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 flex flex-col items-center gap-2">
              <div className="p-3 bg-white rounded-lg border border-border">
                <QRCodeSVG value={diplomaDetailUrl} size={120} level="M" includeMargin={false} />
              </div>
              <p className="text-xs text-center text-muted-foreground">Skaner qiling va diplom sahifasini oching</p>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="border-primary/15 shadow-sm bg-primary/[0.03]">
        <CardHeader className="border-b border-primary/10 bg-primary/5">
          <CardTitle className="flex items-center gap-2 text-lg text-primary">
            <ShieldCheck className="h-5 w-5" />
            Blokcheyn tasdiqlash ma'lumotlari
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-5">
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                  <Hash className="h-3.5 w-3.5" />
                  SHA-256 Sertifikat xeshi
                </dt>
                <dd className="font-mono text-xs text-foreground break-all bg-muted/60 border border-border px-3 py-2.5 rounded-lg leading-relaxed">
                  {cert.certificateHash || <span className="text-muted-foreground italic">Hali shakllanmagan</span>}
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
                      className="text-primary hover:underline inline-flex items-center gap-1 break-all"
                    >
                      {cert.txHash}
                      <ArrowUpRight className="h-3 w-3 shrink-0" />
                    </a>
                  ) : (
                    <span className="text-muted-foreground italic">Tranzaksiya tasdiqlanmoqda...</span>
                  )}
                </dd>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                  <Layers className="h-3.5 w-3.5" />
                  Blok raqami
                </dt>
                <dd className="font-mono text-sm font-medium text-foreground bg-muted/60 border border-border px-3 py-2.5 rounded-lg">
                  {cert.blockNumber
                    ? <a href={`https://sepolia.etherscan.io/block/${cert.blockNumber}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">{cert.blockNumber.toLocaleString()} <ArrowUpRight className="h-3 w-3" /></a>
                    : <span className="text-muted-foreground italic text-xs">Kutilmoqda...</span>
                  }
                </dd>
              </div>

              <div>
                <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                  <Clock className="h-3.5 w-3.5" />
                  Blokcheynda muhrlangan vaqt
                </dt>
                <dd className="text-sm font-medium text-foreground bg-muted/60 border border-border px-3 py-2.5 rounded-lg">
                  {cert.anchoredAt
                    ? format(new Date(cert.anchoredAt), "dd.MM.yyyy HH:mm:ss")
                    : <span className="text-muted-foreground italic text-xs">Kutilmoqda...</span>
                  }
                </dd>
              </div>

              <div className="pt-2 border-t border-primary/10">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Diplom ma'lumotlarining SHA-256 xeshi Ethereum Sepolia tarmog'idagi tranzaksiya ma'lumotlariga yozilgan. Haqiqiylik mustaqil ravishda tekshirilishi mumkin.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
