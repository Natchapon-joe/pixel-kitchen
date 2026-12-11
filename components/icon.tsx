import type { SVGProps } from "react";

type IconName = "upload" | "image" | "chef" | "reset" | "info" | "close";

export function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: IconName }) {
  const paths: Record<IconName, React.ReactNode> = {
    upload: <><path d="M12 16V4m-4 4 4-4 4 4" /><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" /></>,
    image: <><rect x="3.5" y="4" width="17" height="16" rx="3" /><circle cx="9" cy="9" r="1.5" /><path d="m4 17 4-4 3.5 3.5 4.5-5 4 4" /></>,
    chef: <><path d="M6 16v-3a4.1 4.1 0 0 1 1.7-7.9 4.6 4.6 0 0 1 8.6 0A4.1 4.1 0 0 1 18 13v3m-12 0h12v4H6z" /><path d="M10 13v3m4-3v3" /></>,
    reset: <><path d="M4.2 11a8 8 0 1 1 1.9 6.3M4.2 5v6h6" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8h.01" /></>,
    close: <path d="m6 6 12 12M18 6 6 18" />,
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>
  );
}
