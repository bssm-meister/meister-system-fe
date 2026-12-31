import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { Card, CardHeader } from "@/components/ui/card";
import type { Role } from "@/lib/roles";
import { HelpContact } from "./help-contact";
import { accountHelp, helpContacts, helpTopics } from "./help-topics";

/** 도움말. role을 넘기지 않으면 로그인하지 않은 사람에게 보일 내용만 나온다. */
export function HelpPage({ role }: { role?: Role }) {
  const sections = role ? helpTopics[role] : [accountHelp];

  return (
    <PageMain className="w-full max-w-[880px]">
      <PageTitle>도움말</PageTitle>
      {sections.map(({ title, items }) => (
        <Card key={title} aria-label={title} className="gap-gutter-md">
          <CardHeader title={title} />
          <dl className="flex flex-col gap-gutter-md">
            {items.map(({ term, text }) => (
              <div key={term} className="flex flex-col gap-gutter-xs">
                <dt className="font-title text-title-md text-on-surface">{term}</dt>
                <dd className="font-body text-body-lg text-on-surface-variant text-pretty">
                  {text}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      ))}
      {role ? (
        <HelpContact role={role} />
      ) : (
        <Card aria-label="물어볼 곳" className="gap-gutter-sm">
          <CardHeader title="물어볼 곳" />
          <p className="font-body text-body-lg text-on-surface text-pretty">{helpContacts.guest}</p>
        </Card>
      )}
    </PageMain>
  );
}
