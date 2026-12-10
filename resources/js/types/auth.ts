export type User = {
    id: number;
    name: string;
    email: string;
    role: 'super-admin' | 'admin' | 'participant';
    status: 'active' | 'inactive' | 'pending' | 'rejected' | 'suspended';
    avatar?: string;
    email_verified_at: string | null;
    two_factor_enabled?: boolean;
    created_at: string;
    updated_at: string;
    role_permissions?: string[];
    direct_permissions?: string[];
    effective_permissions?: string[];
    registrations_count?: number;
    [key: string]: unknown;
};

export type Auth = {
    user: User;
    roles: string[];
    permissions: string[];
    direct_permissions?: string[];
    role_permissions?: string[];
};

export type Passkey = {
    id: number;
    name: string;
    authenticator: string | null;
    created_at_diff: string;
    last_used_at_diff: string | null;
};

export type TwoFactorSetupData = {
    svg: string;
    url: string;
};

export type TwoFactorSecretKey = {
    secretKey: string;
};

export type SharedData = {
    name: string;
    auth: Auth;
    sidebarOpen: boolean;
    flash?: {
        success?: string;
        error?: string;
        info?: string;
        warning?: string;
        status?: string;
        toast?: import('./ui').FlashToast;
    };
    status?: string;
    [key: string]: unknown;
};
