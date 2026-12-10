import { Link } from "react-router-dom";

export default function TermsOfServicePage()
{
    return (
        <div className="min-h-screen bg-page text-text">
            <div className="mx-auto max-w-[760px] px-6 py-12 leading-relaxed">

                <Link to="/" className="text-sm text-primary hover:underline">
                    &larr; Back to home
                </Link>

                <h1 className="mt-6 text-3xl font-bold">Terms of Service</h1>
                <p className="mt-2 text-sm text-text-muted">Last updated: December 2026</p>

                <div className="mt-8 space-y-6 text-[15px] text-text-muted">

                    <p>
                        By creating an account or using DefendSOC, you agree to these terms.
                        If you do not agree, please do not use the service.
                    </p>

                    <section>
                        <h2 className="mb-2 text-lg font-semibold text-text">Your account</h2>
                        <p>
                            You must give a valid email address and keep your password private.
                            You are responsible for what happens under your account, so we
                            recommend enabling two-factor authentication. Accounts that are not
                            verified by email are deleted automatically.
                        </p>
                    </section>

                    <section>
                        <h2 className="mb-2 text-lg font-semibold text-text">Workspaces and roles</h2>
                        <p>
                            A workspace has an Owner, SOC Admins and SOC Analysts. The Owner and the
                            admins decide who can join and what each member can do. Members must
                            respect the permissions they are given.
                        </p>
                    </section>

                    <section>
                        <h2 className="mb-2 text-lg font-semibold text-text">Acceptable use</h2>
                        <p>
                            Do not attack, overload or try to bypass the security of the platform,
                            do not access the data of other teams, and do not use the service for
                            anything illegal. Do not send spam, harassment or harmful content in
                            chats and invitations.
                        </p>
                    </section>

                    <section>
                        <h2 className="mb-2 text-lg font-semibold text-text">Your content</h2>
                        <p>
                            You keep the rights to the messages, documents and security data you
                            add to DefendSOC. You allow us to store them and show them to the
                            members of your workspace so the service can work.
                        </p>
                    </section>

                    <section>
                        <h2 className="mb-2 text-lg font-semibold text-text">Availability</h2>
                        <p>
                            We try to keep the service available, but we do not guarantee that it
                            will be free of interruptions or errors. The service is provided as it is.
                        </p>
                    </section>

                    <section>
                        <h2 className="mb-2 text-lg font-semibold text-text">Suspension and deletion</h2>
                        <p>
                            Workspace Owners and SOC Admins can remove members from their workspace. To delete
                                your account, contact the DefendSOC team.
                        </p>
                    </section>

                    <section>
                        <h2 className="mb-2 text-lg font-semibold text-text">Changes</h2>
                        <p>
                            We may update these terms. If you keep using the service after a
                            change, you accept the new version.
                        </p>
                    </section>

                </div>
            </div>
        </div>
    );
}
