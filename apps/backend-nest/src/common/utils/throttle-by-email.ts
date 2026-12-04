
export const byEmail = (req: Record<string, any>): string =>
    {
        const email = req.body?.email;
        return typeof email === 'string' ? email.trim().toLowerCase() : req.ip;
    };


