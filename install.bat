@echo off
echo ========================================
echo    BankApp Installation Script
echo ========================================
echo.

echo Installing backend dependencies...
npm install
if %errorlevel% neq 0 (
    echo Error installing backend dependencies!
    pause
    exit /b 1
)

echo.
echo Installing frontend dependencies...
cd client
npm install
if %errorlevel% neq 0 (
    echo Error installing frontend dependencies!
    pause
    exit /b 1
)

cd ..

echo.
echo Creating environment file...
if not exist .env (
    copy env.example .env
    echo Environment file created from template.
    echo Please edit .env file with your configuration.
) else (
    echo .env file already exists.
)

echo.
echo ========================================
echo    Installation Complete!
echo ========================================
echo.
echo Next steps:
echo 1. Make sure MongoDB is running
echo 2. Edit .env file if needed
echo 3. Run: npm run dev
echo.
echo Admin account:
echo - Admin: admin@bankapp.com / Admin123!
echo - User: Register a new account for 100 EUR bonus!
echo.
pause
