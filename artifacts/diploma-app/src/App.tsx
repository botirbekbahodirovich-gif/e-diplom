import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppLayout } from "@/components/layout/AppLayout";
import NotFound from "@/pages/not-found";

import Dashboard from "@/pages/dashboard";
import Diplomas from "@/pages/diplomas";
import IssueDiploma from "@/pages/issue";
import VerifyDiploma from "@/pages/verify";
import DiplomaDetail from "@/pages/diploma-detail";
import PublicCertificate from "@/pages/public-certificate";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/public/:id" component={PublicCertificate} />
      <Route path="/public" component={PublicCertificate} />
      <Route>
        <AppLayout>
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/diplomas" component={Diplomas} />
            <Route path="/diplomas/:id" component={DiplomaDetail} />
            <Route path="/issue" component={IssueDiploma} />
            <Route path="/verify" component={VerifyDiploma} />
            <Route component={NotFound} />
          </Switch>
        </AppLayout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
