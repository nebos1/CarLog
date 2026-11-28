interface LoginWindow extends Window {
    CarLog?: {
        login(credentials: LoginCredentials): Promise<LoginResult>  
    };
}