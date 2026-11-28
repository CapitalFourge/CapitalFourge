"use client";

import { gql, useMutation, useQuery } from "@apollo/client";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";
import { useT } from "@/lib/i18n/provider";

const ME_QUERY = gql`
  query GetMeForWelcome {
    me {
      id
      showWelcome
    }
  }
`;

const DISMISS_WELCOME = gql`
  mutation DismissWelcome {
    dismissWelcome {
      id
      showWelcome
    }
  }
`;

export function WelcomeDialog() {
  const t = useT();
  const { data, loading } = useQuery(ME_QUERY);
  const [dismissWelcome] = useMutation(DISMISS_WELCOME, {
    refetchQueries: [{ query: ME_QUERY }],
  });

  const handleClose = async () => {
    await dismissWelcome();
  };

  if (loading) return null;

  const isOpen = data?.me?.showWelcome ?? false;

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[var(--brand)]" />
             <DialogTitle className="text-xl text-white">{t.welcome.title}</DialogTitle>
          </div>
          <DialogDescription className="text-sm leading-7 text-slate-300 pt-2">
            {t.welcome.p1}
            <br /><br />
            {t.welcome.p2}
            <br /><br />
            {t.welcome.p3}
            <br /><br />
            {t.welcome.p4}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button
            onClick={handleClose}
            className="h-10 rounded-lg px-5 font-semibold"
          >
            {t.welcome.cta}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
