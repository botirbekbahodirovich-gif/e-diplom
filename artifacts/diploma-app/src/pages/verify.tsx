import { useState, useRef } from "react";
import { UploadCloud, FileJson, CheckCircle2, XCircle, AlertCircle, Loader2 } from "lucide-react";
import { useVerifyCertificate } from "@workspace/api-client-react";
import type { VerificationResult, VerificationCheck } from "@workspace/api-client-react/src/generated/api.schemas";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function VerifyDiploma() {
  const { toast } = useToast();
  const verifyCertificate = useVerifyCertificate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<VerificationResult | null>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const processFile = (file: File) => {
    if (file.type !== "application/json" && !file.name.endsWith(".json")) {
      toast({
        variant: "destructive",
        title: "Fayl formati noto'g'ri",
        description: "Faqat JSON formatidagi diplom fayllarini yuklash mumkin.",
      });
      return;
    }

    setFile(file);
    setResult(null);

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        verifyCertificate.mutate({ data: { certificateJson: json } }, {
          onSuccess: (res) => {
            setResult(res);
          },
          onError: (err) => {
            toast({
              variant: "destructive",
              title: "Tekshirishda xatolik",
              description: err.error || "Faylni tekshirish jarayonida xatolik yuz berdi.",
            });
          }
        });
      } catch (err) {
        toast({
          variant: "destructive",
          title: "JSON o'qishda xatolik",
          description: "Fayl yaroqli JSON formatida emas.",
        });
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-serif font-bold text-foreground">Diplom tekshirish</h1>
        <p className="text-muted-foreground text-sm">Blokcheynda tasdiqlangan Blockcerts JSON faylini yuklang va uning haqiqiyligini tekshiring.</p>
      </div>

      <div 
        className={cn(
          "border-2 border-dashed rounded-xl p-12 text-center transition-all duration-200 flex flex-col items-center justify-center min-h-[300px]",
          isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/50",
          verifyCertificate.isPending ? "opacity-50 pointer-events-none" : ""
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
      >
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept=".json,application/json"
          onChange={handleFileChange}
        />
        
        {verifyCertificate.isPending ? (
          <div className="flex flex-col items-center text-primary">
            <Loader2 className="h-12 w-12 animate-spin mb-4" />
            <p className="text-lg font-medium">Blokcheyndan tekshirilmoqda...</p>
            <p className="text-sm text-muted-foreground mt-2">Bu bir necha soniya vaqt olishi mumkin</p>
          </div>
        ) : (
          <>
            <div className="p-4 bg-primary/10 rounded-full mb-4">
              <UploadCloud className="h-10 w-10 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Faylni shu yerga tashlang</h3>
            <p className="text-muted-foreground mb-6">yoki kompyuteringizdan tanlash uchun bosing</p>
            <Button type="button" variant="outline">Fayl tanlash (.json)</Button>
          </>
        )}
      </div>

      {result && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-8">
          <Card className={cn(
            "border-2",
            result.valid ? "border-emerald-500/50 bg-emerald-500/5" : "border-destructive/50 bg-destructive/5"
          )}>
            <CardHeader className="flex flex-row items-center gap-4 pb-2">
              {result.valid ? (
                <CheckCircle2 className="h-10 w-10 text-emerald-500" />
              ) : (
                <XCircle className="h-10 w-10 text-destructive" />
              )}
              <div>
                <CardTitle className="text-2xl">
                  {result.valid ? "Haqiqiy diplom" : "Soxta yoki yaroqsiz diplom"}
                </CardTitle>
                <CardDescription className="text-base mt-1 text-foreground/80">
                  {result.recipientName && result.institution 
                    ? `${result.recipientName} - ${result.institution}`
                    : "Diplom ma'lumotlarini to'liq o'qib bo'lmadi"}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {result.error && (
                <div className="p-4 bg-destructive/10 text-destructive rounded-md mb-4 text-sm font-medium border border-destructive/20">
                  Xatolik: {result.error}
                </div>
              )}

              <div className="mt-6">
                <h4 className="font-semibold mb-4 text-sm text-muted-foreground uppercase tracking-wider">Tekshiruv bosqichlari</h4>
                <div className="space-y-3">
                  {result.checks.map((check, i) => (
                    <VerificationCheckItem key={i} check={check} />
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

function VerificationCheckItem({ check }: { check: VerificationCheck }) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-lg bg-card border border-border shadow-sm">
      <div className="mt-0.5 shrink-0">
        {check.status === "pass" && <CheckCircle2 className="h-5 w-5 text-emerald-500" />}
        {check.status === "fail" && <XCircle className="h-5 w-5 text-destructive" />}
        {check.status === "warning" && <AlertCircle className="h-5 w-5 text-amber-500" />}
      </div>
      <div>
        <p className="font-medium text-foreground">{check.name}</p>
        <p className="text-sm text-muted-foreground">{check.message}</p>
      </div>
    </div>
  );
}
