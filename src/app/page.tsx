import { AppHeader } from "@/components/layout/AppHeader";
import { SplitScreenLayout } from "@/components/layout/SplitScreenLayout";

export default function HomePage() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      <AppHeader />
      <SplitScreenLayout />
    </div>
  );
}
