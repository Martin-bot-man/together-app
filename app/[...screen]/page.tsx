import {StudioLoading} from "../../components/memories/maker/loading";
import {redirect} from "next/navigation";
import { Suspense } from "react";
import Account from "../../components/account";

async function Screen({ params }: { params: Promise<{ screen: string[] }> }) {
  const { screen } = await params;
  if (screen.length === 1 && ["account", "register", "verify-email", "reset-password"].includes(screen[0]))
    return <Account key={screen[0]} route={screen[0]} />;
  redirect("/");
}
export default function Page({
  params,
}: {
  params: Promise<{ screen: string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <StudioLoading/>
      }
    >
      <Screen params={params} />
    </Suspense>
  );
}
