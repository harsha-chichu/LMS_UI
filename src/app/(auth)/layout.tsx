import { HiveBackdrop } from "@/components/brand/HiveBackdrop";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <HiveBackdrop />
      {children}
    </>
  );
}
