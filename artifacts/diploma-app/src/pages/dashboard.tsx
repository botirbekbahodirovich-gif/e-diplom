import * as React from "react";
import { format } from "date-fns";
import { Link } from "wouter";
import { FileBadge, Award, ArrowUpRight, GraduationCap, Zap, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import {
  useGetCertificateStats,
  useBulkAnchorCertificates,
  getGetCertificateStatsQueryKey,
  getListCertificatesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export default function Dashboard() {
  const { data: stats, isLoading } = useGetCertificateStats({
    query: { queryKey: getGetCertificateStatsQueryKey() }
  });
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const bulkAnchor = useBulkAnchorCertificates();
  const [resultDialog, setResultDialog] = React.useState(false);
  const [anchorResults, setAnchorResults] = React.useState<{
    anchored: number; failed: number; skipped: number;
    results: { id: number; recipientName: string; success: boolean; txHash?: string | null; error?: string | null }[];
  } | null>(null);

  const handleBulkAnchor = () => {
    bulkAnchor.mutate(undefined, {
      onSuccess: (data) => {
        setAnchorResults(data);
        setResultDialog(true);
        queryClient.invalidateQueries({ queryKey: getGetCertificateStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListCertificatesQueryKey() });
      },
      onError: () => {
        toast({
          variant: "destructive",
          title: "Blokcheyn xatoligi",
          description: "Ommaviy tasdiqlash amalga oshmadi. ETHEREUM_PRIVATE_KEY o'rnatilganligini tekshiring.",
        });
      }
    });
  };

  const hasPending = (stats?.pending ?? 0) > 0;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Bosh sahifa</h1>
          <p className="text-muted-foreground mt-1 text-sm">Tizim holati va so'nggi ma'lumotlar</p>
        </div>
        <div className="flex items-center gap-3">
          {hasPending && (
            <Button
              variant="outline"
              onClick={handleBulkAnchor}
              disabled={bulkAnchor.isPending}
              className="gap-2 border-amber-300 text-amber-700 hover:bg-amber-50 hover:text-amber-800"
            >
              {bulkAnchor.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Tasdiqlanmoqda...
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4" />
                  Hammasini tasdiqlash ({stats?.pending})
                </>
              )}
            </Button>
          )}
          <Link href="/issue">
            <Button className="gap-2 font-medium">
              <GraduationCap className="h-4 w-4" />
              Diplom berish
            </Button>
          </Link>
        </div>
      </div>

      {isLoading || !stats ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-4 w-[100px]" />
                <Skeleton className="h-4 w-4 rounded-full" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-[60px]" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="hover-elevate no-default-hover-elevate border-border">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Jami diplomlar</CardTitle>
              <FileBadge className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">{stats.total}</div>
            </CardContent>
          </Card>
          <Card className="hover-elevate no-default-hover-elevate border-border">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Tasdiqlangan</CardTitle>
              <CheckCircleIcon className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-emerald-600">{stats.anchored}</div>
            </CardContent>
          </Card>
          <Card className="hover-elevate no-default-hover-elevate border-border">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Kutilmoqda</CardTitle>
              <ClockIcon className="h-4 w-4 text-amber-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-amber-600">{stats.pending}</div>
            </CardContent>
          </Card>
          <Card className="hover-elevate no-default-hover-elevate border-border">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Bekor qilingan</CardTitle>
              <XCircleIcon className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-destructive">{stats.revoked}</div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="border-border hover-elevate no-default-hover-elevate">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-xl font-serif">So'nggi diplomlar</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">Oxirgi berilgan 5 ta diplom</p>
          </div>
          <Link href="/diplomas" className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1">
            Barchasini ko'rish <ArrowUpRight className="h-4 w-4" />
          </Link>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {isLoading || !stats ? (
              [...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center justify-between space-x-4">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-[200px]" />
                    <Skeleton className="h-4 w-[150px]" />
                  </div>
                  <Skeleton className="h-6 w-[100px]" />
                </div>
              ))
            ) : stats.recentIssued.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">Diplomlar mavjud emas</div>
            ) : (
              stats.recentIssued.map((cert) => (
                <div key={cert.id} className="flex items-center justify-between space-x-4 py-2 border-b border-border/50 last:border-0 last:pb-0">
                  <div className="flex-1 min-w-0">
                    <Link href={`/diplomas/${cert.id}`} className="block hover:underline font-medium text-foreground truncate">
                      {cert.recipientName}
                    </Link>
                    <div className="flex items-center text-sm text-muted-foreground mt-1 gap-2">
                      <Award className="h-3 w-3" />
                      <span className="truncate">{cert.degree} — {cert.fieldOfStudy}</span>
                      <span>•</span>
                      <span>{format(new Date(cert.issueDate), "dd.MM.yyyy")}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <StatusBadge status={cert.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={resultDialog} onOpenChange={setResultDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ommaviy tasdiqlash natijalari</DialogTitle>
            <DialogDescription>
              Barcha kutilayotgan diplomlar Ethereum Sepolia tarmog'ida tasdiqlandi
            </DialogDescription>
          </DialogHeader>
          {anchorResults && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="text-center p-3 bg-emerald-50 rounded-lg border border-emerald-100">
                  <div className="text-2xl font-bold text-emerald-700">{anchorResults.anchored}</div>
                  <div className="text-xs text-emerald-600 mt-1">Tasdiqlandi</div>
                </div>
                <div className="text-center p-3 bg-destructive/5 rounded-lg border border-destructive/10">
                  <div className="text-2xl font-bold text-destructive">{anchorResults.failed}</div>
                  <div className="text-xs text-destructive/80 mt-1">Xatolik</div>
                </div>
                <div className="text-center p-3 bg-muted rounded-lg border border-border">
                  <div className="text-2xl font-bold text-muted-foreground">{anchorResults.skipped}</div>
                  <div className="text-xs text-muted-foreground mt-1">O'tkazib yuborildi</div>
                </div>
              </div>

              {anchorResults.results.length > 0 && (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {anchorResults.results.map((r) => (
                    <div key={r.id} className="flex items-start gap-3 p-2 rounded-md bg-muted/50">
                      {r.success ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">{r.recipientName}</p>
                        {r.txHash && (
                          <a
                            href={`https://sepolia.etherscan.io/tx/${r.txHash}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-primary hover:underline font-mono"
                          >
                            {r.txHash.substring(0, 18)}...
                          </a>
                        )}
                        {r.error && (
                          <p className="text-xs text-destructive">{r.error}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {anchorResults.skipped > 0 && anchorResults.results.length === 0 && (
                <p className="text-sm text-center text-muted-foreground py-2">
                  Tasdiqlash uchun kutilayotgan diplomlar topilmadi
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CheckCircleIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

function ClockIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function XCircleIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="15" y1="9" x2="9" y2="15" />
      <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  );
}
