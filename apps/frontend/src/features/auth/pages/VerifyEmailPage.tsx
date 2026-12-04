import { Link, useLocation } from "react-router-dom"; // useNavigate

interface VerifyEmailLocationState
{
	email?: string;
	message?: string;
}

function VerifyEmailPage()
{
	const location = useLocation();
	// const navigate = useNavigate();

	const state = location.state as VerifyEmailLocationState | null;

	const email = state?.email;
	const message = state?.message;

	// User ouvre directement /verify-email
	if (!email)
	{
		return (
			<main className="w-screen min-h-screen flex items-center justify-center bg-gray-950 px-4 text-text">
				<div className="text-center">
					<h1 className="text-2xl font-bold">
						Verification unavailable
					</h1>

					<p className="mt-2 text-text-muted">
						Please create an account first.
					</p>

					<Link
						to="/signup" 
						className="mt-4 inline-block text-blue-500 hover:underline"
					>
						Go to Sign Up
					</Link>
				</div>
			</main>
		);
	}

  	// Preparer la navigation
	// const handleVerifySuccess = (successMessage: string) =>
	// 	{
	// 		navigate('/login',
	// 		{
	// 			state:
	// 			{
	// 				message: successMessage,
	// 			},
	// 			});
	// 	};

	return (
		<main className="w-screen min-h-screen flex items-center justify-center bg-gray-950 px-4 py-8 text-text">
			<div className="flex w-full max-w-md flex-col gap-6 text-center">
				
				<div>
					<h1 className="text-3xl font-bold text-blue-500">
						Verify your email
					</h1>

					<p className="mt-2 text-sm text-text-muted">
						{message || 'Please verify your email address.'}
					</p>
				</div>

				<div>
					<p className="text-sm text-text-muted">
						We sent a verification code to:
					</p>

					<p className="mt-2 font-semibold text-text">
						{email}
					</p>
				</div>

				{/* VerifyEmailForm sera ajouté à suivant */}

				<button
					className="text-sm text-text-faint cursor-not-allowed"
					disabled
				>
						Resend verification code
				</button>
			</div>

		</main>
	)
}

export default VerifyEmailPage;