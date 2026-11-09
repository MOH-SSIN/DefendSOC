import { Link, useNavigate } from "react-router-dom";

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-950 px-4 text-center text-white">
      <p className="text-8xl font-bold text-blue-500">
        404
      </p>

      <h1 className="mt-4 text-2xl font-semibold">
        Page Not Found
      </h1>

      <p className="mt-3 max-w-md text-gray-400">
        The page you are looking for doesn't exist
        or may have been moved.
      </p>

      <div className="mt-8 flex gap-4">
        <button
          onClick={() => navigate(-1)}
          className="rounded-lg border border-gray-700 px-6 py-3 hover:bg-gray-800"
        >
          Go Back
        </button>

        <Link
          to="/"
          className="rounded-lg bg-blue-600 px-6 py-3 hover:bg-blue-500"
        >
          Go to Landing Page
        </Link>
      </div>
    </div>
  );
}