import { SidebarTrigger } from "@/components/ui/sidebar";

interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumb?: string;
  actions?: React.ReactNode;
}

export function PageHeader({ title, description, breadcrumb, actions }: PageHeaderProps) {
  return (
    <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border bg-background px-6 py-4">
      <div className="flex items-start gap-3">
        <SidebarTrigger className="mt-0.5 text-muted-foreground hover:text-foreground" />
        <div>
          {breadcrumb && (
            <p className="mb-0.5 text-[12px] text-muted-foreground">
              {breadcrumb}
            </p>
          )}
          <h1 className="text-[22px] font-semibold tracking-tight text-foreground leading-tight">
            {title}
          </h1>
          {description && (
            <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      {actions && (
        <div className="flex shrink-0 items-center gap-2 pt-0.5">{actions}</div>
      )}
    </header>
  );
}
