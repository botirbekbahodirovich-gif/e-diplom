import { useState } from "react";
import { Link } from "wouter";
import { format } from "date-fns";
import { Search, FileBadge, Award } from "lucide-react";
import { useListCertificates, getListCertificatesQueryKey } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";

export default function Diplomas() {
  const { data: certificates, isLoading } = useListCertificates({
    query: { queryKey: getListCertificatesQueryKey() }
  });
  const [searchTerm, setSearchTerm] = useState("");

  const filteredCertificates = certificates?.filter(cert => 
    cert.recipientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    cert.degree.toLowerCase().includes(searchTerm.toLowerCase()) ||
    cert.institution.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Barcha diplomlar</h1>
          <p className="text-muted-foreground mt-1 text-sm">Tizimga kiritilgan barcha diplomlar ro'yxati</p>
        </div>
        <div className="relative max-w-sm w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Bitiruvchi yoki muassasa bo'yicha qidirish..." 
            className="pl-9 bg-card border-border"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <Card className="border-border shadow-sm">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-6 py-4 font-medium">Bitiruvchi</th>
                  <th className="px-6 py-4 font-medium">Daraja</th>
                  <th className="px-6 py-4 font-medium">Muassasa</th>
                  <th className="px-6 py-4 font-medium">Berilgan sana</th>
                  <th className="px-6 py-4 font-medium">Holat</th>
                  <th className="px-6 py-4 font-medium text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  [...Array(5)].map((_, i) => (
                    <tr key={i}>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-[150px]" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-[120px]" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-[180px]" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-4 w-[100px]" /></td>
                      <td className="px-6 py-4"><Skeleton className="h-6 w-[80px]" /></td>
                      <td className="px-6 py-4 text-right"><Skeleton className="h-8 w-[80px] ml-auto" /></td>
                    </tr>
                  ))
                ) : filteredCertificates?.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                      Diplomlar topilmadi
                    </td>
                  </tr>
                ) : (
                  filteredCertificates?.map((cert) => (
                    <tr key={cert.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-6 py-4 font-medium text-foreground">{cert.recipientName}</td>
                      <td className="px-6 py-4 text-muted-foreground">{cert.degree} - {cert.fieldOfStudy}</td>
                      <td className="px-6 py-4 text-muted-foreground">{cert.institution}</td>
                      <td className="px-6 py-4 text-muted-foreground">{format(new Date(cert.issueDate), "dd.MM.yyyy")}</td>
                      <td className="px-6 py-4"><StatusBadge status={cert.status} /></td>
                      <td className="px-6 py-4 text-right">
                        <Link href={`/diplomas/${cert.id}`}>
                          <Button variant="ghost" size="sm" className="font-medium text-primary">
                            Ko'rish
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
