import { useState } from 'react';

interface SignupFormProps
{
    onSignupSuccess: (email: string, message: string) => void;
}

function SignupForm({ onSignupSuccess }: SignupFormProps)
{
    return (
        <div>
            <h2>Signup Form</h2>
        </div>
    );
}

export default SignupForm;