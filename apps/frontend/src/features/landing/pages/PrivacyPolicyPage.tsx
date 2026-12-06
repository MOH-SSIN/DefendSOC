import { Link } from "react-router-dom";

export default function PrivacyPolicyPage()
{
    return (
        <div className="min-h-screen bg-page text-text">
            <div className="mx-auto max-w-[760px] px-6 py-12 leading-relaxed">

                <Link to="/" className="text-sm text-primary hover:underline">
                    &larr; Back to home
                </Link>

                <h1 className="mt-6 text-3xl font-bold">Privacy Policy</h1>
                <p className="mt-2 text-sm text-text-muted">Last updated: December 2026</p>

                <div className="mt-8 space-y-6 text-[15px] text-text-muted">

                    <p>
                        DefendSOC is a platform where security teams share workspaces to
                        monitor alerts, investigate incidents and collaborate. This page
                        explains which personal data we use and why.
                    </p>

                    <section>
                        <h2 className="mb-2 text-lg font-semibold text-text">Data we collect</h2>
                        <ul className="list-disc space-y-1 pl-5">
                            <li>Account data: username, email address, password and optional profile picture.</li>
                            <li>Google sign-in: your name, email and profile picture, received from Google.</li>
                            <li>Security data: email verification status, two-factor settings, backup codes and last login date.</li>
                            <li>Workspace data: workspaces, roles, invitations, friend requests, notifications and chat messages.</li>
                            <li>Alerts and logs that your team sends to its workspace. They are only visible to its members.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="mb-2 text-lg font-semibold text-text">How we use your data</h2>
                        <p>
                            To create and secure your account, to let you work with your team,
                            to send verification and password reset emails, and to protect the
                            platform from abuse. We do not sell your data and we do not use it
                            for advertising.
                        </p>
                    </section>

                    <section>
                        <h2 className="mb-2 text-lg font-semibold text-text">How we protect your data</h2>
                        <p>
                            Passwords are never stored in clear text, only a hash is saved.
                            The site uses HTTPS. Your session is kept in a secure cookie that
                            JavaScript cannot read, and signing out revokes it. Accounts that
                            are never verified by email are deleted automatically.
                        </p>
                    </section>

                    <section>
                        <h2 className="mb-2 text-lg font-semibold text-text">Cookies</h2>
                        <p>
                            We only use cookies needed for the service to work: your login
                            session, the two-factor step and the Google sign-in check. We do
                            not use tracking or advertising cookies.
                        </p>
                    </section>

                    <section>
                        <h2 className="mb-2 text-lg font-semibold text-text">Sharing</h2>
                        <p>
                            Your username, profile picture and messages are visible to the
                            members of the workspaces and chats you take part in. If you use
                            Google sign-in, Google handles your login under its own policy.
                        </p>
                    </section>

                    <section>
                        <h2 className="mb-2 text-lg font-semibold text-text">Your rights</h2>
                        <p>
                            You can update your profile, change your email or password and
                            manage two-factor authentication from the Account page. You can
                            also contact the DefendSOC team to access or delete your data.
                        </p>
                    </section>

                    <section>
                        <h2 className="mb-2 text-lg font-semibold text-text">Changes</h2>
                        <p>
                            We may update this policy. The date at the top shows the latest version.
                        </p>
                    </section>

                </div>
            </div>
        </div>
    );
}
