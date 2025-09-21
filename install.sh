#!/bin/bash

echo "========================================"
echo "    BankApp Installation Script"
echo "========================================"
echo

echo "Installing backend dependencies..."
npm install
if [ $? -ne 0 ]; then
    echo "Error installing backend dependencies!"
    exit 1
fi

echo
echo "Installing frontend dependencies..."
cd client
npm install
if [ $? -ne 0 ]; then
    echo "Error installing frontend dependencies!"
    exit 1
fi

cd ..

echo
echo "Creating environment file..."
if [ ! -f .env ]; then
    cp env.example .env
    echo "Environment file created from template."
    echo "Please edit .env file with your configuration."
else
    echo ".env file already exists."
fi

echo
echo "========================================"
echo "    Installation Complete!"
echo "========================================"
echo
echo "Next steps:"
echo "1. Make sure MongoDB is running"
echo "2. Edit .env file if needed"
echo "3. Run: npm run dev"
echo
echo "Admin account:"
echo "- Admin: admin@bankapp.com / Admin123!"
echo "- User: Register a new account for 100 EUR bonus!"
echo
