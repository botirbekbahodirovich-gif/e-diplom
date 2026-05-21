import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { GraduationCap, Building2, User, BookOpen, Calendar, Star, Loader2 } from "lucide-react";
import { useIssueCertificate, getListCertificatesQueryKey, getGetCertificateStatsQueryKey } from "@workspace/api-client-react";
import { issueFormSchema, type IssueFormValues } from "@/lib/schemas";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export default function IssueDiploma() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const issueCertificate = useIssueCertificate();

  const form = useForm<IssueFormValues>({
    resolver: zodResolver(issueFormSchema),
    defaultValues: {
      recipientName: "",
      recipientEmail: "",
      degree: "",
      fieldOfStudy: "",
      institution: "",
      issueDate: format(new Date(), "yyyy-MM-dd"),
      graduationYear: new Date().getFullYear(),
      gpa: "",
    },
  });

  function onSubmit(data: IssueFormValues) {
    issueCertificate.mutate({ data }, {
      onSuccess: (cert) => {
        toast({
          title: "Diplom muvaffaqiyatli berildi",
          description: "Blokcheynda tasdiqlash jarayoni boshlandi.",
        });
        queryClient.invalidateQueries({ queryKey: getListCertificatesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetCertificateStatsQueryKey() });
        setLocation(`/diplomas/${cert.id}`);
      },
      onError: (err) => {
        toast({
          variant: "destructive",
          title: "Xatolik yuz berdi",
          description: err.error || "Diplom berishda xatolik.",
        });
      }
    });
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-3xl mx-auto">
      <div>
        <h1 className="text-3xl font-serif font-bold text-foreground">Diplom berish</h1>
        <p className="text-muted-foreground mt-1 text-sm">Yangi elektron diplom yarating va uni blokcheynga yozing.</p>
      </div>

      <Card className="border-border shadow-sm">
        <CardHeader className="border-b border-border/50 bg-muted/20">
          <CardTitle className="text-xl">Diplom ma'lumotlari</CardTitle>
          <CardDescription>Barcha ma'lumotlarni aniq kiriting. Bu ma'lumotlar blokcheynda muhrlanadi va o'zgartirib bo'lmaydi.</CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="recipientName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bitiruvchi (Ism va familiya)</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="Alisher Navoiy" className="pl-9" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="recipientEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Elektron pochta</FormLabel>
                      <FormControl>
                        <Input placeholder="alisher@example.com" type="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="institution"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Muassasa nomi</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Building2 className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="O'zbekiston Milliy Universiteti" className="pl-9" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="degree"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Daraja</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <GraduationCap className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="Bakalavr" className="pl-9" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="fieldOfStudy"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ta'lim yo'nalishi</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <BookOpen className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Axborot texnologiyalari" className="pl-9" {...field} />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <FormField
                  control={form.control}
                  name="issueDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Berilgan sana</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                          <Input type="date" className="pl-9" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="graduationYear"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bitirgan yili</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="gpa"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>GPA (ixtiyoriy)</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Star className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                          <Input placeholder="4.5" className="pl-9" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="pt-4 flex justify-end">
                <Button type="submit" disabled={issueCertificate.isPending} className="px-8 font-medium">
                  {issueCertificate.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Yaratilmoqda...
                    </>
                  ) : (
                    "Diplom berish"
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
