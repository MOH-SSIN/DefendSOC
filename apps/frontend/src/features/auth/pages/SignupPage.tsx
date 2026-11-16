import { Link ,useNavigate } from 'react-router-dom';
import SignupForm from '../components/SignupForm';

function SignupPage()
{
    const navigate = useNavigate();

    const handleSignupSuccess = (email: string, message: string) => {
        navigate('/verify-email',
		{
            state:
			{
                email,
                message,
            },
        });
    };

    return (
        <main className="w-screen min-h-screen flex items-center justify-center bg-gray-950 px-4 py-8 text-white">
            <div className="flex w-full max-w-md flex-col gap-6">
                <div className="text-center">
                    <h1 className="text-3xl font-bold text-blue-500">
                        Create your account
                    </h1>
					<p className="mt-2 text-sm text-gray-400">
						Start your free workspace today
					</p>
                </div>

                <SignupForm onSignupSuccess={handleSignupSuccess} />

				<p className="text-center text-sm text-gray-400">
					Already have an account?{' '}
					<Link to="/login" className="font-medium text-blue-500 hover:underline">
						Sign in
					</Link>
				</p>
            </div>
        </main>
    );
}

export default SignupPage;