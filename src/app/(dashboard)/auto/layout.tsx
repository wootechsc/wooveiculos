import { WooAutoShell } from "@/components/auto/auto-ui";

export default function WooAutoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WooAutoShell>{children}</WooAutoShell>;
}
