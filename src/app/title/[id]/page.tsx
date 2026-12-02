import TitleView from "./components/TitleView";

export default async function TitlePage({ params }: PageProps<"/title/[id]">) {
  const { id } = await params;
  return <TitleView id={id} />;
}
