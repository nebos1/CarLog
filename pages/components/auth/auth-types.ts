type AccountRole = "manager" | "worker";

interface BaseAccount {
    firstName: string;
    secondName?: string; // optional
    lastName: string;
    username: string;
    password: string;
    photo?: File; // optional
    phone: string;
    createdAt: Date;
}

interface ManagerAccount extends BaseAccount {
    role: "manager";
}

interface WorkerAccount extends BaseAccount {
    role: "worker";
    position?: string;
}

interface LoginCredentials {
    role: AccountRole;
    username: string;
    password: string;
}

// can be everyone
interface AuthenticatedUser {
    id: number;
    username: string;
    firstName: string;
    lastName: string;
    role: AccountRole;
}

type LoginResult = | {
    success: true;
    user: AuthenticatedUser;
}| {
    success: false;
    message: string;
};

interface SignupRequest {
    role: AccountRole;
    firstName: string;
    secondName?: string;
    lastName: string;
    username: string;
    password: string;
    phone: string;
    photo?: ArrayBuffer;
    position?: string;
    createdAt: Date;
}

interface SignupResult {
    success: boolean;
    message: string;
}

interface Window {
    CarLog: {
        signup: (request: SignupRequest) => Promise<SignupResult>;
        login: (credentials: LoginCredentials) => Promise<LoginResult>;
        getCurrentUser: () => Promise<AuthenticatedUser | null>;
        logout: () => Promise<boolean>;
    }
}
