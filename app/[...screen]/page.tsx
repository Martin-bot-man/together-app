import { Suspense } from "react";
import GatherApp from "../../components/gather-app";
async function Screen({ params }: { params: Promise<{ screen: string[] }> }) {
  const { screen } = await params;
  return <GatherApp screen={screen} />;
}
export default function Page({
  params,
}: {
  params: Promise<{ screen: string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="empty" role="status">
          Loading workspace…
        </div>
      }
    >
      <Screen params={params} />
    </Suspense>
  );
}
