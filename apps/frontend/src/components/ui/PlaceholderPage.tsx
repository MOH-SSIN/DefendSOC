interface PlaceholderPageProps {
  title: string;
}

function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">
        {title}
      </h1>

      <p className="mt-2 text-gray-500">
        This page is under development.
      </p>
    </div>
  );
}

export default PlaceholderPage;
