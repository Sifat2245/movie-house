import PersonView from "./components/PersonView";

export default async function PersonPage({ params }: PageProps<"/person/[id]">) {
  const { id } = await params;
  return <PersonView id={Number(id)} />;
}
