// route khassha JwtAuthGuard 9bel ThrottlerGuard, bach req.user ykoun mawjoud
export const byUser = (req: Record<string, any>): string => req.user.userId;
