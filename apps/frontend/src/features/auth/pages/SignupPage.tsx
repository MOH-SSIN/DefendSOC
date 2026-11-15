import { useNavigate } from 'react-router-dom';
import SignupForm from '../components/SignupForm';

function SignupPage() {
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
		<div>
		<h1>Create your account</h1>
		<p>Sign up to get started.</p>

		<SignupForm onSignupSuccess={handleSignupSuccess} />
		</div>
	);
}

export default SignupPage;