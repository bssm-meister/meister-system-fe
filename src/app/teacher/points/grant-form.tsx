"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useRevealAlerts } from "@/lib/hooks/use-reveal-alerts";
import { DoneNotice } from "../form-parts";
import type { StudentDirectory } from "../students/use-student-directory";
import { PointsGrantFields, usePointsGrant } from "./grant-fields";

/** 학생과 생활규정 항목을 골라 정해진 점수를 부여한다. */
export function GrantForm({ directory }: { directory: StudentDirectory }) {
  const [notice, setNotice] = useState<string | null>(null);
  const grant = usePointsGrant([], setNotice);
  const formRef = useRef<HTMLFormElement>(null);
  useRevealAlerts(formRef);

  return (
    <form
      ref={formRef}
      aria-labelledby="grant-form-title"
      aria-busy={grant.isSubmitting}
      onSubmit={(event) => {
        setNotice(null);
        void grant.submit(event);
      }}
      className="bg-surface-container-lowest rounded-md lg:rounded-lg border border-outline-variant/60 lg:border-0 p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md"
    >
      <h2 id="grant-form-title" className="font-headline text-headline-md text-on-surface">
        상벌점 부여
      </h2>
      {notice ? <DoneNotice message={notice} onClose={() => setNotice(null)} /> : null}
      <PointsGrantFields
        grant={grant}
        directory={directory}
        className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-gutter-lg"
      >
        <Button
          type="submit"
          disabled={grant.isSubmitting || grant.students.length === 0 || !grant.rule}
          className="w-full"
        >
          {grant.submitLabel}
        </Button>
      </PointsGrantFields>
    </form>
  );
}
